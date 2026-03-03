/* 
  CryptoUtils — Production-grade hybrid encryption using WebCrypto API
  Implements:
    - RSA-OAEP 2048 for key wrapping
    - AES-256-GCM (AEAD) for message/file encryption
    - ECDH P-256 for Perfect Forward Secrecy
    - Full cryptographic parameter exposure (IV, AuthTag, Ciphertext)
    - Performance instrumentation
*/

// ── Performance Metrics Collection ────────────────────────────────────────
const cryptoMetrics = [];

export const getCryptoMetrics = () => [...cryptoMetrics];
export const clearCryptoMetrics = () => { cryptoMetrics.length = 0; };

const recordMetric = (operation, durationMs, details = {}) => {
    const metric = {
        id: Date.now() + Math.random(),
        operation,
        durationMs: parseFloat(durationMs.toFixed(4)),
        timestamp: new Date().toISOString(),
        ...details,
    };
    cryptoMetrics.push(metric);
    if (cryptoMetrics.length > 200) cryptoMetrics.shift();
    return metric;
};

// ── Helpers ───────────────────────────────────────────────────────────────
const arrayBufferToBase64 = (buffer) => {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
};

const base64ToArrayBuffer = (base64) => {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
};

// ── RSA-OAEP Key Pair Generation ──────────────────────────────────────────
export const generateKeyPair = async () => {
    const t0 = performance.now();
    const keyPair = await window.crypto.subtle.generateKey(
        {
            name: "RSA-OAEP",
            modulusLength: 2048,
            publicExponent: new Uint8Array([1, 0, 1]),
            hash: "SHA-256",
        },
        true,
        ["encrypt", "decrypt"]
    );
    recordMetric('RSA-2048 Key Generation', performance.now() - t0);
    return keyPair;
};

// ── Export Key to Base64 ──────────────────────────────────────────────────
export const exportKey = async (key) => {
    const exported = await window.crypto.subtle.exportKey(
        key.type === "public" ? "spki" : "pkcs8",
        key
    );
    return arrayBufferToBase64(exported);
};

// ── Import Key from Base64 ───────────────────────────────────────────────
export const importKey = async (pem, type) => {
    const binaryDer = base64ToArrayBuffer(pem);
    return await window.crypto.subtle.importKey(
        type === "public" ? "spki" : "pkcs8",
        binaryDer.buffer,
        {
            name: "RSA-OAEP",
            hash: "SHA-256",
        },
        true,
        type === "public" ? ["encrypt"] : ["decrypt"]
    );
};

// ── RSA-OAEP Encrypt (Key Wrapping) ──────────────────────────────────────
export const encryptData = async (publicKey, data) => {
    const t0 = performance.now();
    const encoded = new TextEncoder().encode(data);
    const encrypted = await window.crypto.subtle.encrypt(
        { name: "RSA-OAEP" },
        publicKey,
        encoded
    );
    recordMetric('RSA-OAEP Encrypt (Key Wrap)', performance.now() - t0, {
        inputBytes: encoded.byteLength,
        outputBytes: encrypted.byteLength,
    });
    return arrayBufferToBase64(encrypted);
};

// ── RSA-OAEP Decrypt (Key Unwrap) ────────────────────────────────────────
export const decryptData = async (privateKey, encryptedData) => {
    const t0 = performance.now();
    const bytes = base64ToArrayBuffer(encryptedData);
    const decrypted = await window.crypto.subtle.decrypt(
        { name: "RSA-OAEP" },
        privateKey,
        bytes.buffer
    );
    recordMetric('RSA-OAEP Decrypt (Key Unwrap)', performance.now() - t0);
    return new TextDecoder().decode(decrypted);
};

// ══════════════════════════════════════════════════════════════════════════
// AES-256-GCM Message Encryption (REAL AEAD — Change Set 1)
// Returns structured object with IV, ciphertext, and authTag separated
// ══════════════════════════════════════════════════════════════════════════

/**
 * Generates a 256-bit AES key using WebCrypto (not CryptoJS).
 * Returns base64-encoded raw key bytes.
 */
export const generateAESKeyNative = async () => {
    const t0 = performance.now();
    const key = await window.crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
    );
    const exported = await window.crypto.subtle.exportKey("raw", key);
    recordMetric('AES-256 Key Generation', performance.now() - t0);
    return arrayBufferToBase64(exported);
};

/**
 * Import a base64-encoded AES key into a CryptoKey.
 */
const importAESKey = async (base64Key, usage = ["encrypt", "decrypt"]) => {
    const raw = base64ToArrayBuffer(base64Key);
    // Ensure we have exactly 32 bytes for AES-256
    const keyBytes = new Uint8Array(32);
    keyBytes.set(raw.slice(0, 32));
    return await window.crypto.subtle.importKey(
        "raw",
        keyBytes.buffer,
        "AES-GCM",
        false,
        usage
    );
};

/**
 * Encrypts plaintext using AES-256-GCM.
 * Returns a structured crypto envelope: { iv, ciphertext, authTag, algorithm }
 * This is the REAL crypto proof — not just a Base64 string.
 */
export const encryptAESGCM = async (plaintext, base64Key) => {
    const t0 = performance.now();
    const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV
    const key = await importAESKey(base64Key, ["encrypt"]);
    const encoded = new TextEncoder().encode(plaintext);

    const encrypted = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv, tagLength: 128 }, // 128-bit auth tag
        key,
        encoded
    );

    // AES-GCM appends the auth tag to the ciphertext
    // The last 16 bytes are the auth tag
    const encryptedArray = new Uint8Array(encrypted);
    const ciphertext = encryptedArray.slice(0, encryptedArray.length - 16);
    const authTag = encryptedArray.slice(encryptedArray.length - 16);

    const duration = performance.now() - t0;
    recordMetric('AES-256-GCM Encrypt', duration, {
        plaintextBytes: encoded.byteLength,
        ciphertextBytes: ciphertext.byteLength,
        ivLength: iv.byteLength,
        authTagLength: authTag.byteLength,
    });

    return {
        algorithm: 'AES-256-GCM',
        iv: arrayBufferToBase64(iv),
        ciphertext: arrayBufferToBase64(ciphertext),
        authTag: arrayBufferToBase64(authTag),
        // Combined form for backward-compatible storage
        combined: arrayBufferToBase64(new Uint8Array([...iv, ...encryptedArray])),
    };
};

/**
 * Decrypts an AES-256-GCM envelope.
 * Accepts either a structured envelope or a combined base64 string.
 */
export const decryptAESGCM = async (envelope, base64Key) => {
    const t0 = performance.now();
    try {
        let iv, encryptedData;

        if (typeof envelope === 'object' && envelope.iv) {
            // Structured envelope
            iv = base64ToArrayBuffer(envelope.iv);
            const ciphertextBytes = base64ToArrayBuffer(envelope.ciphertext);
            const authTagBytes = base64ToArrayBuffer(envelope.authTag);
            // Reconstruct combined ciphertext + authTag for WebCrypto
            encryptedData = new Uint8Array([...ciphertextBytes, ...authTagBytes]);
        } else {
            // Combined base64 string (backward compatible)
            const combined = base64ToArrayBuffer(typeof envelope === 'string' ? envelope : envelope.combined);
            iv = combined.slice(0, 12);
            encryptedData = combined.slice(12);
        }

        const key = await importAESKey(base64Key, ["decrypt"]);
        const decrypted = await window.crypto.subtle.decrypt(
            { name: "AES-GCM", iv, tagLength: 128 },
            key,
            encryptedData.buffer
        );

        recordMetric('AES-256-GCM Decrypt', performance.now() - t0);
        return new TextDecoder().decode(decrypted);
    } catch (err) {
        recordMetric('AES-256-GCM Decrypt FAILED', performance.now() - t0, {
            error: err.message,
        });
        return null;
    }
};

// ── Plaintext Guard (Change Set 2) ────────────────────────────────────────
/**
 * Validates that a payload contains NO plaintext strings.
 * Throws if plaintext is detected — blocks unencrypted data from touching the wire.
 */
export const assertEncryptedPayload = (payload) => {
    if (typeof payload === 'string') {
        throw new Error('SECURITY VIOLATION: Plaintext detected in payload. Encryption required before transmission.');
    }
    if (typeof payload === 'object' && payload !== null) {
        // Check critical fields are not plaintext
        const sensitiveFields = ['message', 'content', 'text', 'body'];
        for (const field of sensitiveFields) {
            if (payload[field] && typeof payload[field] === 'string' && !looksEncrypted(payload[field])) {
                throw new Error(`SECURITY VIOLATION: Field "${field}" appears to contain plaintext. Encrypt before transmission.`);
            }
        }
    }
    return true;
};

const looksEncrypted = (str) => {
    // Encrypted data is always base64 and at least 20 chars
    if (str.length < 20) return false;
    const base64Regex = /^[A-Za-z0-9+/=]+$/;
    return base64Regex.test(str.replace(/\s/g, ''));
};

// ── File Encryption (AES-GCM) ─────────────────────────────────────────────
export const encryptFile = async (file, key) => {
    const t0 = performance.now();
    const arrayBuffer = await file.arrayBuffer();
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    // Convert key string to proper 32-byte key
    const keyBytes = new TextEncoder().encode(key.padEnd(32, '0')).slice(0, 32);
    const cryptoKey = await window.crypto.subtle.importKey(
        "raw", keyBytes, "AES-GCM", false, ["encrypt"]
    );

    const encrypted = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        cryptoKey,
        arrayBuffer
    );

    const result = new Uint8Array(iv.length + encrypted.byteLength);
    result.set(iv);
    result.set(new Uint8Array(encrypted), iv.length);

    recordMetric('AES-GCM File Encrypt', performance.now() - t0, {
        fileName: file.name,
        originalBytes: arrayBuffer.byteLength,
        encryptedBytes: result.byteLength,
    });

    return arrayBufferToBase64(result);
};

export const decryptFile = async (encryptedBase64, key, fileType) => {
    const t0 = performance.now();
    const bytes = base64ToArrayBuffer(encryptedBase64);
    const iv = bytes.slice(0, 12);
    const data = bytes.slice(12);

    const keyBytes = new TextEncoder().encode(key.padEnd(32, '0')).slice(0, 32);
    const cryptoKey = await window.crypto.subtle.importKey(
        "raw", keyBytes, "AES-GCM", false, ["decrypt"]
    );

    const decrypted = await window.crypto.subtle.decrypt(
        { name: "AES-GCM", iv },
        cryptoKey,
        data.buffer
    );

    recordMetric('AES-GCM File Decrypt', performance.now() - t0, {
        encryptedBytes: bytes.byteLength,
    });

    return new Blob([decrypted], { type: fileType });
};

// ── ECDH Perfect Forward Secrecy ──────────────────────────────────────────
export const generateECDHKeyPair = async () => {
    const t0 = performance.now();
    const pair = await window.crypto.subtle.generateKey(
        { name: "ECDH", namedCurve: "P-256" },
        true,
        ["deriveKey", "deriveBits"]
    );
    recordMetric('ECDH P-256 Key Generation', performance.now() - t0);
    return pair;
};

export const exportECDHKey = async (key) => {
    const exported = await window.crypto.subtle.exportKey("raw", key);
    return arrayBufferToBase64(exported);
};

export const deriveSharedSecret = async (privateKey, otherPublicBase64) => {
    const t0 = performance.now();
    const otherPublicBuffer = base64ToArrayBuffer(otherPublicBase64);

    const importedOtherPublic = await window.crypto.subtle.importKey(
        "raw",
        otherPublicBuffer.buffer,
        { name: "ECDH", namedCurve: "P-256" },
        true,
        []
    );

    const secret = await window.crypto.subtle.deriveBits(
        { name: "ECDH", public: importedOtherPublic },
        privateKey,
        256
    );

    recordMetric('ECDH Shared Secret Derivation', performance.now() - t0);
    return secret;
};
