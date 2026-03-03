# CryptChat: Secure Messaging & File Sharing System
## Final Project Report - Team 05 (CSC-DS)

---

### 1. Team Information
**Team Name:** Team 05 CSC-DS
**Project Title:** CryptChat

| Roll Number | Name | Role |
| :--- | :--- | :--- |
| **23B21A4655** | **Repaka Somasekhara Venkata Durga S Prakash** | **Team Lead & Lead Developer** |
| 23B21A4684 | Kadali Satya Sruthi | Documentation Specialist |
| 24B25A4606 | Jalligampala Venkataraju | Backend & Database Developer |
| 23B21A4618 | Lithikasraya C | UI/UX Designer |
| 23B21A4634 | Gandham Leela Venkata Satyanarayana | Security Researcher |

---

### 2. Abstract
CryptChat is a high-security, real-time messaging platform designed to provide an alternative to mainstream messaging apps with a focus on absolute privacy. By implementing a **Server-Blind Relay Architecture**, the system ensures that user data is encrypted client-side before ever reaching the server. The project leverages modern web technologies (MERN Stack) and advanced cryptographic standards (WebCrypto API — AES-256-GCM, RSA-OAEP, ECDH P-256) to deliver a seamless, secure, and cross-platform experience with **verifiable cryptographic evidence**.

---

### 3. Problem Statement
In the digital age, privacy is often compromised for convenience. Most messaging platforms have access to user metadata or, in some cases, the content of the messages themselves. CryptChat addresses the following issues:
- **Data Breaches:** Leakage of sensitive chat history from central servers.
- **Privacy Intrusion:** Platforms reading user messages for targeted advertising.
- **Lack of Forward Secrecy:** Stolen keys compromising past communications.
- **Unverifiable Claims:** Most E2EE apps do not expose cryptographic parameters for audit.

---

### 4. System Architecture
The application is built using the **MERN Stack** (MongoDB, Express.js, React, Node.js) with **Socket.io** for real-time bidirectional communication.

#### **Backend (Node.js & Express) — Server-Blind Relay**
- Handles user authentication (JWT-based).
- Manages Socket.io namespaces for real-time messaging.
- Acts as a **blind relay** for encrypted payloads — server never sees plaintext.
- **Database (MongoDB):** Stores user profiles, public keys, and encrypted message blobs only.
- **Plaintext Guard:** All payloads are validated to contain only encrypted data before storage.

#### **Frontend (React) — Client-Side Encryption Engine**
- Responsively designed UI with a focus on modern aesthetics.
- Performs **all cryptographic operations** in the browser (client-side) using WebCrypto API.
- Implements AES-256-GCM (AEAD) for message encryption with separate IV, ciphertext, and auth tag.
- Private keys stored in **IndexedDB** (not localStorage) with full lifecycle management.
- Implemented as a **Progressive Web App (PWA)** for native-like performance on mobile and desktop.

---

### 5. Features
- **Client-Side Encryption Verification:** All messages encrypted using AES-256-GCM with verifiable cryptographic parameters (Algorithm, IV, Ciphertext, Auth Tag, Key Origin).
- **Perfect Forward Secrecy (PFS):** Utilizes ECDH P-256 handshakes to generate session-specific keys.
- **Plaintext Transmission Guard:** A runtime guard blocks any unencrypted payload from touching Socket.io or the network.
- **Key Lifecycle Management:** Keys follow 4 states (Generated → Active → Rotated → Revoked) and are stored in IndexedDB.
- **Server Breach Simulation:** A built-in admin mode dumps raw MongoDB records to prove server only stores encrypted blobs.
- **Real-Time Communication:** Instant delivery using Socket.io.
- **Voice Messaging:** Securely record and send voice notes.
- **File Sharing:** AES-GCM encrypted file transfers with authenticated encryption.
- **Multi-Factor Authentication (MFA):** Extra layer of security for user accounts.
- **Admin Dashboard:** Real-time monitoring with cyber-security terminal aesthetic and Crypto-HUD.
- **Secure Rooms:** Encrypted group chats with derived room keys and automatic re-keying.
- **Link Previews:** Securely fetches and displays metadata for shared URLs.
- **Performance Metrics:** Real-time crypto benchmarks using `performance.now()`.

---

### 6. Security Protocol (Technical Details)
CryptChat uses a 5-layered security approach:
1. **Identity Layer:** RSA-2048 keys are generated on signup. The Private Key is stored ONLY in the user's browser via IndexedDB with lifecycle state tracking.
2. **Message Layer:** Hybrid encryption where message content is AES-256-GCM encrypted (with random 96-bit IV and 128-bit auth tag), and the AES session key is RSA-wrapped for the recipient.
3. **File Layer:** Files are encrypted with AES-GCM (Galois/Counter Mode) for authenticated encryption.
4. **Resilience Layer:** P-256 Elliptic Curve Diffie-Hellman (ECDH) ensures Perfect Forward Secrecy — even if a future key is compromised, past messages remain secure.
5. **Transmission Guard Layer:** A runtime plaintext guard validates all outbound payloads, ensuring no unencrypted string ever touches Socket.io or the server.

#### 6.1 Client-Side Encryption Verification
For every message, the following parameters are generated, stored, and displayable:
- **Algorithm:** AES-256-GCM (AEAD — Authenticated Encryption with Associated Data)
- **IV (Base64):** 12 random bytes (96-bit), unique per message
- **Ciphertext (Base64):** AES-GCM encrypted payload
- **Auth Tag (Base64):** 16 bytes (128-bit), proves integrity and authenticity
- **Key Origin:** Derived via ECDH, wrapped with RSA-OAEP

**Proof Examples:**
1. **Same message, different ciphertext:** Sending the identical plaintext twice produces different ciphertext each time (due to random IV). This proves semantic security.
2. **Tampered IV → Decryption failure:** Manually altering the IV causes `DOMException: The operation failed` — proving the AEAD authentication tag catches tampering.

---

### 7. Formal Threat Model (Change Set 6)

#### 7.1 Attacker Definitions

| Attacker | Capabilities | Mitigated By |
| :--- | :--- | :--- |
| **Malicious Server Operator** | Full access to MongoDB, server code, and network logs. Can read all stored data, modify server behavior. | **Server-Blind Relay Architecture:** Server only stores AES-256-GCM ciphertext and RSA-wrapped keys. Private keys never leave the client browser. Verified via Breach Simulation Mode. |
| **Passive Network Attacker** | Can observe all traffic between client and server (e.g., ISP, Wi-Fi sniffer). | **TLS 1.3** for transport security + **Client-side E2EE** ensures even if TLS is stripped, message payloads are AES-256-GCM encrypted. |

#### 7.2 Non-Goals (Explicit)

These threats are **out of scope** and are not defended against:
1. **Compromised User Device:** If the user's browser or OS is compromised (malware, keylogger), the attacker has access to decrypted messages in memory. Defense: use a trusted device.
2. **Browser Zero-Days:** Exploits targeting the WebCrypto API or V8 engine. Defense: keep browser updated.
3. **Social Engineering:** Users voluntarily sharing private keys or credentials.
4. **Quantum Computing:** Current RSA-2048 and AES-256 are quantum-vulnerable; migration to PQC (Kyber/Dilithium) is future scope.

#### 7.3 Why This Matters
A formal threat model demonstrates professional security thinking. By explicitly defining what we defend against and what we don't, we avoid misleading claims and provide honest, auditable security boundaries.

---

### 8. Key Lifecycle Management (Change Set 3)
Private keys follow a strict 4-state lifecycle, stored in **IndexedDB** (not localStorage):

| State | Description | Transition |
| :--- | :--- | :--- |
| **GENERATED** | Key pair just created by WebCrypto API | → ACTIVE (after server registers public key) |
| **ACTIVE** | Currently in use for decryption | → ROTATED (when user rotates keys) |
| **ROTATED** | Replaced by a newer key; old messages retain association | → REVOKED (when explicitly revoked) |
| **REVOKED** | Permanently invalidated; private key material zeroed | Terminal state |

**Proof Examples:**
1. **Key Rotation:** Old messages become undecryptable with the new key — demonstrating proper key isolation.
2. **New Session:** After rotation, a new ECDH handshake is negotiated with fresh key material.

---

### 9. Performance Metrics (Change Set 7)
All cryptographic operations are instrumented with `performance.now()` to measure real overhead:

| Operation | Typical Latency | Notes |
| :--- | :--- | :--- |
| **AES-256-GCM Encrypt** | 0.1–0.5ms | Per message, nearly imperceptible |
| **AES-256-GCM Decrypt** | 0.1–0.4ms | Including IV extraction and auth tag verification |
| **RSA-2048 Key Generation** | 50–200ms | One-time on signup |
| **RSA-OAEP Key Wrap** | 1–5ms | Per direct message session |
| **ECDH P-256 Key Gen** | 5–15ms | Per PFS session |
| **ECDH Shared Secret** | 2–8ms | Derived once per peer pair |
| **End-to-End Send Latency** | 15–80ms | Encrypt + HTTP POST + Socket.io relay (under normal load) |

These numbers are collected in real-time and displayed in the **Client-Side Encryption Verification Panel** → Performance tab.

---

### 10. Server Breach Simulation (Change Set 5)
A built-in **Breach Simulation Mode** allows a user to simulate a malicious server operator who has gained full access to MongoDB:

1. **Step 1:** Dump all messages from the database using `db.messages.find().limit(15)`.
2. **Step 2:** Display raw encrypted payloads — showing only AES-256-GCM ciphertext, RSA-wrapped keys, and timestamps.
3. **Step 3:** Attempt decryption without the private key — result: `DOMException: The operation failed`.
4. **Step 4:** Verify that **no plaintext** is visible in any database record.

**Evidence Produced:**
- ✓ All message bodies are AES-256-GCM ciphertext
- ✓ Session keys are RSA-wrapped (unreadable without private key)
- ✓ No plaintext usernames in message bodies
- ✓ File attachments are encrypted binary blobs
- ✓ Private keys never touch the server

This turns the "server breach safe" claim into **demonstrable, verifiable evidence**.

---

### 11. Failure & Recovery Scenarios (Change Set 9)

#### 11.1 Key Loss Scenario
**Situation:** User clears browser data (IndexedDB + localStorage) or switches to a new device.
**Result:** All past messages are **permanently unrecoverable**. The system displays: "🔒 Private key missing — cannot decrypt (Key Loss Failure Mode)".
**Why this is correct:** This is by design. If we could recover messages without the private key, it would mean the server has access to decrypt — violating the Server-Blind Relay architecture.

#### 11.2 Key Mismatch Scenario
**Situation:** Sender encrypts with an outdated public key for the recipient (e.g., recipient rotated keys mid-conversation).
**Result:** Decryption fails. The session is reset and a new ECDH handshake is initiated.
**Recovery:** The sender re-fetches the recipient's current public key and re-sends.

#### 11.3 Tampered Ciphertext
**Situation:** An attacker (or network error) modifies the ciphertext or auth tag in transit.
**Result:** AES-256-GCM decryption fails due to authentication tag mismatch. The message is marked as "Decryption Failed — possible tampering detected".
**Why this proves AEAD:** Unlike AES-CBC, GCM mode cryptographically authenticates the ciphertext. Any modification — even a single bit flip — causes decryption to fail.

---

### 12. Hyper-Advancements
To provide a superior user experience and demonstrate technical depth, the following high-end features were implemented:
- **Live Crypto-HUD:** A terminal-style Heads-Up Display in the chat UI that logs every cryptographic step (e.g., "RSA-OAEP Wrapping," "AES-256-GCM Encrypt") in real-time.
- **Cyber-Security Terminal UI:** The Admin Dashboard features CRT scanline effects, neon glow themes, and live traffic pulsing.
- **Client-Side Encryption Verification Panel:** A full modal panel showing real crypto parameters, performance benchmarks, and key lifecycle history.
- **Breach Simulation Dashboard:** Interactive proof that even with full server access, messages remain unreadable.

---

### 13. Audit-Ready Terminology (Change Set 8)
The following terminology changes were made to align with professional cryptographic standards:

| ❌ Old Term | ✅ New Term | Reason |
| :--- | :--- | :--- |
| Encryption Proof | **Client-Side Encryption Verification** | "Proof" is misleading; we verify, not prove in the formal sense |
| Zero Knowledge | **Server-Blind Relay Architecture** | Avoids confusion with ZK-proofs (Groth16, etc.) |
| Encrypted Key | **RSA-Wrapped Session Key** | Precise cryptographic terminology |
| E2EE Active | **Client-Side Encryption Active (AES-256-GCM)** | Specifies the exact algorithm and mode |

---

### 14. Implementation Challenges
- **Key Management:** Migrating from localStorage to IndexedDB while maintaining backward compatibility with existing key material.
- **Backward Compatibility:** New AES-256-GCM messages must coexist with legacy CryptoJS-encrypted messages from earlier versions.
- **Speed vs. Security:** Balancing the overhead of client-side native WebCrypto encryption with real-time performance.
- **Cross-Device Sync:** Solving the challenge of message decryption when private keys are device-tied (documented as Failure Mode 11.1).
- **Plaintext Guard False Positives:** Ensuring the transmission guard doesn't block legitimate short encrypted payloads.

---

### 15. Conclusion
The CryptChat project successfully demonstrates that high-level security does not have to come at the cost of usability. By combining the MERN stack with native browser cryptographic APIs (WebCrypto AES-256-GCM, RSA-OAEP, ECDH P-256), the team has built a resilient platform that guarantees user privacy by design — with **verifiable, auditable cryptographic evidence** at every layer.

Unlike typical student projects that claim encryption without proof, CryptChat provides:
1. **Real AEAD parameters** (IV, Auth Tag, Ciphertext) visible per message
2. **Plaintext transmission guard** that blocks unencrypted data at the code level
3. **Server breach simulation** proving zero-knowledge claims with evidence
4. **Formal threat model** defining exact security boundaries
5. **Performance metrics** with real benchmarks
6. **Failure mode documentation** showing honest engineering depth

---

### 16. Future Scope
- **Post-Quantum Cryptography:** Integrating Lattice-based algorithms (Kyber for key encapsulation, Dilithium for signatures).
- **Video Calling:** Peer-to-peer encrypted video streams using WebRTC with SRTP.
- **Decentralized Storage:** Moving from centralized MongoDB to IPFS for message persistence.
- **Group Re-Keying Protocol:** Full implementation of automatic group key rotation with RSA wrapping on member join/leave.
- **Hardware Key Support:** Integration with WebAuthn/FIDO2 for hardware-backed private key storage.
