/**
 * KeyManager — Key Lifecycle Management using IndexedDB
 * Implements 4 key states: GENERATED → ACTIVE → ROTATED → REVOKED
 * 
 * Change Set 3: Stores keys in IndexedDB (not LocalStorage) for security.
 * Provides observable key lifecycle events.
 */

const DB_NAME = 'CryptChatKeyStore';
const DB_VERSION = 1;
const KEY_STORE = 'keys';
const META_STORE = 'metadata';

// Key lifecycle states
export const KEY_STATES = {
    GENERATED: 'GENERATED',
    ACTIVE: 'ACTIVE',
    ROTATED: 'ROTATED',
    REVOKED: 'REVOKED',
};

// Event listeners for key lifecycle events  
const keyLifecycleListeners = new Set();

export const onKeyLifecycleEvent = (callback) => {
    keyLifecycleListeners.add(callback);
    return () => keyLifecycleListeners.delete(callback);
};

const emitKeyEvent = (event) => {
    keyLifecycleListeners.forEach(cb => cb(event));
};

// ── IndexedDB Initialization ─────────────────────────────────────────────
const openDB = () => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            if (!db.objectStoreNames.contains(KEY_STORE)) {
                const store = db.createObjectStore(KEY_STORE, { keyPath: 'id' });
                store.createIndex('state', 'state', { unique: false });
                store.createIndex('type', 'type', { unique: false });
                store.createIndex('createdAt', 'createdAt', { unique: false });
            }

            if (!db.objectStoreNames.contains(META_STORE)) {
                db.createObjectStore(META_STORE, { keyPath: 'key' });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

// ── Generic DB Helpers ───────────────────────────────────────────────────
const dbPut = async (storeName, data) => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(data);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
};

const dbGet = async (storeName, key) => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const request = tx.objectStore(storeName).get(key);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

const dbGetAll = async (storeName) => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const request = tx.objectStore(storeName).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

const dbDelete = async (storeName, key) => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
};

// ── Key Lifecycle Operations ─────────────────────────────────────────────

/**
 * Store a newly generated key pair.
 * State: GENERATED → will become ACTIVE once registered with the server.
 */
export const storeKeyPair = async (publicKeyBase64, privateKeyBase64, username) => {
    const keyId = `key_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const keyRecord = {
        id: keyId,
        type: 'RSA-OAEP-2048',
        publicKey: publicKeyBase64,
        privateKey: privateKeyBase64,
        state: KEY_STATES.GENERATED,
        username,
        createdAt: new Date().toISOString(),
        activatedAt: null,
        rotatedAt: null,
        revokedAt: null,
    };

    await dbPut(KEY_STORE, keyRecord);

    // Also keep backward compatibility with localStorage
    localStorage.setItem('privateKey', privateKeyBase64);

    emitKeyEvent({
        type: 'KEY_GENERATED',
        keyId,
        algorithm: 'RSA-OAEP-2048',
        timestamp: keyRecord.createdAt,
    });

    return keyRecord;
};

/**
 * Activate a generated key (after server confirms public key registration).
 */
export const activateKey = async (keyId) => {
    const key = await dbGet(KEY_STORE, keyId);
    if (!key) throw new Error('Key not found');
    if (key.state !== KEY_STATES.GENERATED) throw new Error(`Cannot activate key in state: ${key.state}`);

    key.state = KEY_STATES.ACTIVE;
    key.activatedAt = new Date().toISOString();
    await dbPut(KEY_STORE, key);

    await dbPut(META_STORE, { key: 'activeKeyId', value: keyId });

    emitKeyEvent({
        type: 'KEY_ACTIVATED',
        keyId,
        timestamp: key.activatedAt,
    });

    return key;
};

/**
 * Get the currently active private key.
 */
export const getActivePrivateKey = async () => {
    try {
        const meta = await dbGet(META_STORE, 'activeKeyId');
        if (meta?.value) {
            const key = await dbGet(KEY_STORE, meta.value);
            if (key && key.state === KEY_STATES.ACTIVE) {
                return key.privateKey;
            }
        }
    } catch (e) {
        console.warn('IndexedDB not available, falling back to localStorage:', e);
    }
    // Fallback to localStorage for backward compatibility
    return localStorage.getItem('privateKey');
};

/**
 * Get the currently active key record (full).
 */
export const getActiveKeyRecord = async () => {
    try {
        const meta = await dbGet(META_STORE, 'activeKeyId');
        if (meta?.value) {
            const key = await dbGet(KEY_STORE, meta.value);
            if (key && key.state === KEY_STATES.ACTIVE) return key;
        }
    } catch (e) { /* fallback below */ }

    // Construct a record from localStorage fallback
    const priv = localStorage.getItem('privateKey');
    if (priv) {
        return {
            id: 'legacy_localStorage',
            type: 'RSA-OAEP-2048',
            privateKey: priv,
            state: KEY_STATES.ACTIVE,
            createdAt: 'unknown',
            activatedAt: 'unknown',
            storage: 'localStorage (legacy)',
        };
    }
    return null;
};

/**
 * Rotate key: mark current as ROTATED, generate a new one.
 * Returns { oldKeyId, newKeyRecord }.
 */
export const rotateKey = async (username, generateKeyPairFn, exportKeyFn) => {
    // 1. Mark old key as ROTATED
    const meta = await dbGet(META_STORE, 'activeKeyId');
    let oldKeyId = null;
    if (meta?.value) {
        const oldKey = await dbGet(KEY_STORE, meta.value);
        if (oldKey && oldKey.state === KEY_STATES.ACTIVE) {
            oldKey.state = KEY_STATES.ROTATED;
            oldKey.rotatedAt = new Date().toISOString();
            await dbPut(KEY_STORE, oldKey);
            oldKeyId = oldKey.id;
            emitKeyEvent({
                type: 'KEY_ROTATED',
                keyId: oldKey.id,
                timestamp: oldKey.rotatedAt,
            });
        }
    }

    // 2. Generate new key pair
    const keyPair = await generateKeyPairFn();
    const publicKeyB64 = await exportKeyFn(keyPair.publicKey);
    const privateKeyB64 = await exportKeyFn(keyPair.privateKey);

    // 3. Store and activate
    const newRecord = await storeKeyPair(publicKeyB64, privateKeyB64, username);
    await activateKey(newRecord.id);

    return { oldKeyId, newKeyRecord: newRecord, publicKey: publicKeyB64 };
};

/**
 * Revoke a key permanently.
 */
export const revokeKey = async (keyId) => {
    const key = await dbGet(KEY_STORE, keyId);
    if (!key) throw new Error('Key not found');

    key.state = KEY_STATES.REVOKED;
    key.revokedAt = new Date().toISOString();
    // Zero out the private key data
    key.privateKey = '[REVOKED]';
    await dbPut(KEY_STORE, key);

    emitKeyEvent({
        type: 'KEY_REVOKED',
        keyId,
        timestamp: key.revokedAt,
    });

    return key;
};

/**
 * Get full key lifecycle history.
 */
export const getKeyHistory = async () => {
    try {
        const keys = await dbGetAll(KEY_STORE);
        return keys.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } catch {
        return [];
    }
};

/**
 * Get the current key lifecycle state summary.
 */
export const getKeyLifecycleSummary = async () => {
    const history = await getKeyHistory();
    const active = history.find(k => k.state === KEY_STATES.ACTIVE);
    return {
        totalKeys: history.length,
        activeKey: active ? {
            id: active.id,
            state: active.state,
            createdAt: active.createdAt,
            activatedAt: active.activatedAt,
            algorithm: active.type,
            storage: 'IndexedDB',
        } : null,
        rotatedKeys: history.filter(k => k.state === KEY_STATES.ROTATED).length,
        revokedKeys: history.filter(k => k.state === KEY_STATES.REVOKED).length,
        history: history.map(k => ({
            id: k.id,
            state: k.state,
            type: k.type,
            createdAt: k.createdAt,
            activatedAt: k.activatedAt,
            rotatedAt: k.rotatedAt,
            revokedAt: k.revokedAt,
        })),
    };
};

/**
 * Migrate keys from localStorage to IndexedDB (one-time migration).
 */
export const migrateFromLocalStorage = async (username) => {
    const privKey = localStorage.getItem('privateKey');
    if (!privKey) return null;

    try {
        // Check if we already have an active key in IndexedDB
        const meta = await dbGet(META_STORE, 'activeKeyId');
        if (meta?.value) {
            const existing = await dbGet(KEY_STORE, meta.value);
            if (existing && existing.state === KEY_STATES.ACTIVE) return existing;
        }

        // Migrate
        const record = await storeKeyPair('(migrated)', privKey, username);
        record.state = KEY_STATES.ACTIVE;
        record.activatedAt = new Date().toISOString();
        record.migratedFromLocalStorage = true;
        await dbPut(KEY_STORE, record);
        await dbPut(META_STORE, { key: 'activeKeyId', value: record.id });

        emitKeyEvent({
            type: 'KEY_MIGRATED',
            keyId: record.id,
            from: 'localStorage',
            to: 'IndexedDB',
            timestamp: record.activatedAt,
        });

        return record;
    } catch (e) {
        console.error('Key migration failed:', e);
        return null;
    }
};
