# CryptChat: Full Project Documentation & Application Walkthrough
## Team 05 (CSC-DS) — Complete Step-by-Step Guide

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Technology Stack](#2-technology-stack)
3. [System Architecture Diagram](#3-system-architecture-diagram)
4. [Installation & Setup](#4-installation--setup)
5. [Application Walkthrough (Step-by-Step)](#5-application-walkthrough)
6. [Security Features Deep Dive](#6-security-features-deep-dive)
7. [API Endpoints Reference](#7-api-endpoints-reference)
8. [Database Schema](#8-database-schema)
9. [Testing & Verification](#9-testing--verification)
10. [Conclusion](#10-conclusion)

---

## 1. Project Overview

**CryptChat** is a high-security, real-time messaging platform built using the MERN Stack (MongoDB, Express.js, React, Node.js) with end-to-end encryption. The system implements a **Server-Blind Relay Architecture** where the server never sees plaintext — all encryption/decryption happens client-side using the WebCrypto API.

### Team Information

| Roll Number | Name | Role |
| :--- | :--- | :--- |
| **23B21A4655** | **Repaka Somasekhara Venkata Durga S Prakash** | **Team Lead & Lead Developer** |
| 23B21A4684 | Kadali Satya Sruthi | Documentation Specialist |
| 24B25A4606 | Jalligampala Venkataraju | Backend & Database Developer |
| 23B21A4618 | Lithikasraya C | UI/UX Designer |
| 23B21A4634 | Gandham Leela Venkata Satyanarayana | Security Researcher |

---

## 2. Technology Stack

### Frontend
| Technology | Purpose |
|:---|:---|
| **React 19** | UI Framework |
| **React Router v6** | Client-side routing |
| **Socket.io-client** | Real-time WebSocket communication |
| **WebCrypto API** | Native AES-256-GCM, RSA-OAEP, ECDH P-256 |
| **CryptoJS** | Legacy backward compatibility |
| **Emoji Picker React** | Emoji support |
| **React Markdown** | Markdown rendering in messages |
| **IndexedDB** | Secure private key storage |

### Backend
| Technology | Purpose |
|:---|:---|
| **Node.js + Express** | REST API server |
| **MongoDB + Mongoose** | Database |
| **Socket.io** | Real-time bidirectional events |
| **JWT (jsonwebtoken)** | Authentication tokens |
| **bcryptjs** | Password hashing |
| **speakeasy + qrcode** | TOTP-based MFA |
| **express-rate-limit** | API rate limiting |

---

## 3. System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                         │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────────┐  │
│  │  React UI    │  │  WebCrypto   │  │   IndexedDB           │  │
│  │  Components  │──│  Engine      │──│   (Private Keys)      │  │
│  │              │  │  AES-256-GCM │  │   4-State Lifecycle   │  │
│  │  • Auth      │  │  RSA-OAEP    │  │   GENERATED→ACTIVE→   │  │
│  │  • Chat      │  │  ECDH P-256  │  │   ROTATED→REVOKED     │  │
│  │  • Rooms     │  │              │  │                       │  │
│  │  • Admin     │  │              │  │                       │  │
│  └──────┬───────┘  └──────┬───────┘  └───────────────────────┘  │
│         │                 │                                     │
│    ┌────┴─────────────────┴────┐                                │
│    │  Plaintext Guard Layer    │ ← Blocks unencrypted payloads  │
│    └────────────┬──────────────┘                                │
└─────────────────┼───────────────────────────────────────────────┘
                  │ HTTPS + Socket.io (Only Ciphertext)
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                   SERVER (Node.js + Express)                    │
│                   "Server-Blind Relay"                          │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────────┐  │
│  │  REST API    │  │  Socket.io   │  │   JWT Auth            │  │
│  │  /api/auth   │  │  Real-time   │  │   Rate Limiting       │  │
│  │  /api/msgs   │  │  Events      │  │   Activity Logging    │  │
│  │  /api/rooms  │  │              │  │                       │  │
│  │  /api/admin  │  │              │  │                       │  │
│  └──────┬───────┘  └──────────────┘  └───────────────────────┘  │
│         │                                                       │
│    ┌────┴──────────────────────────┐                            │
│    │  MongoDB (Encrypted Blobs)    │                            │
│    │  • Users (public keys only)   │                            │
│    │  • Messages (ciphertext only) │                            │
│    │  • Rooms, Activity Logs       │                            │
│    └───────────────────────────────┘                            │
└─────────────────────────────────────────────────────────────────┘
```

---

## 4. Installation & Setup

### Prerequisites
- **Node.js** v18+
- **MongoDB** v6+ (running locally or cloud URI)
- **npm** v9+

### Step 1: Clone the Repository
```bash
git clone https://github.com/Prakash-Repaka/CryptChat.git
cd crypto-chat
```

### Step 2: Install Frontend Dependencies
```bash
npm install
```

### Step 3: Install Backend Dependencies
```bash
cd backend
npm install
```

### Step 4: Configure Environment Variables

**Backend** (`backend/.env`):
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/crypto-chat
JWT_SECRET=my_secure_jwt_secret_key_123
```

### Step 5: Start MongoDB
```bash
mongod --dbpath ./data --port 27017
```

### Step 6: Start the Backend Server
```bash
cd backend
npm start
# Output: ✅ MongoDB connected successfully
# Output: Server running on port 5000
```

### Step 7: Start the Frontend
```bash
# From the root crypto-chat directory
npm start
# Opens http://localhost:3000
```

---

## 5. Application Walkthrough (Step-by-Step)

### Screen 1: Login / Sign Up Page
**Route:** `/` (Root)

```
┌──────────────────────────────────────────────────────────────┐
│                     CryptChat                                │
│              ┌─────────────────────────┐                     │
│              │          🔐             │                     │
│              │      CryptChat          │                     │
│              │  End-to-end encrypted   │                     │
│              │      messaging          │                     │
│              │                         │                     │
│              │  ● Server connected ✓   │                     │
│              │                         │                     │
│              │  ┌─────────┬──────────┐ │                     │
│              │  │ Sign In │ Sign Up  │ │                     │
│              │  └─────────┴──────────┘ │                     │
│              │                         │                     │
│              │  Username or Email      │                     │
│              │  ┌───────────────────┐  │                     │
│              │  │ alice             │  │                     │
│              │  └───────────────────┘  │                     │
│              │                         │                     │
│              │  Password               │                     │
│              │  ┌───────────────┐ 👁️  │                     │
│              │  │ ••••••••      │      │                     │
│              │  └───────────────┘      │                     │
│              │                         │                     │
│              │  ┌───────────────────┐  │                     │
│              │  │  🔓 Sign In       │  │                     │
│              │  └───────────────────┘  │                     │
│              │                         │                     │
│              │  🔒 Your key never      │                     │
│              │  leaves your device.    │                     │
│              └─────────────────────────┘                     │
└──────────────────────────────────────────────────────────────┘
```

**What happens here:**
- Users see a dark-themed, cyber-security styled login box with the CryptChat brand
- **Backend health check** indicator shows `Server connected ✓` (green) or `Server offline` (red)
- Two tabs: **Sign In** and **Sign Up**
- **Sign Up** requires: First Name, Last Name, Email, Phone, Username, Password
- On **Sign Up**, the browser generates an **RSA-2048 key pair** using WebCrypto API — the public key is sent to the server, the private key stays in `localStorage` (later migrated to IndexedDB)
- Security note at the bottom: "A unique encryption key pair is generated locally on registration"

---

### Screen 2: Sign Up Form (Expanded)
**Route:** `/` — Sign Up tab active

```
┌──────────────────────────────────────────────────────────────┐
│              │  ┌─────────┬──────────┐ │                     │
│              │  │ Sign In │ Sign Up ●│ │                     │
│              │  └─────────┴──────────┘ │                     │
│              │                         │                     │
│              │  First Name  Last Name  │                     │
│              │  ┌────────┐ ┌────────┐  │                     │
│              │  │ Alice  │ │ Smith  │  │                     │
│              │  └────────┘ └────────┘  │                     │
│              │                         │                     │
│              │  Email Address          │                     │
│              │  ┌───────────────────┐  │                     │
│              │  │ alice@example.com │  │                     │
│              │  └───────────────────┘  │                     │
│              │                         │                     │
│              │  Phone Number           │                     │
│              │  ┌───────────────────┐  │                     │
│              │  │ +1 555 000 0000  │  │                     │
│              │  └───────────────────┘  │                     │
│              │                         │                     │
│              │  Username               │                     │
│              │  ┌───────────────────┐  │                     │
│              │  │ alice             │  │                     │
│              │  └───────────────────┘  │                     │
│              │                         │                     │
│              │  Password               │                     │
│              │  ┌───────────────────┐  │                     │
│              │  │ ••••••••          │  │                     │
│              │  └───────────────────┘  │                     │
│              │                         │                     │
│              │  ┌───────────────────┐  │                     │
│              │  │ 🚀 Create Account │  │                     │
│              │  └───────────────────┘  │                     │
│              │                         │                     │
│              │  🔒 A unique encryption │                     │
│              │  key pair is generated  │                     │
│              │  locally on registration│                     │
└──────────────────────────────────────────────────────────────┘
```

**Crypto operations on Sign Up:**
1. `generateKeyPair()` → RSA-2048 key pair via `window.crypto.subtle.generateKey()`
2. Public key exported and sent to server with registration data
3. Private key stored locally in browser — **never sent to server**
4. Password hashed with bcrypt on server-side before storage

---

### Screen 3: MFA Setup (Optional)
**Route:** `/settings` → Manage MFA

```
┌──────────────────────────────────────────────────────────────┐
│              ┌─────────────────────────┐                     │
│              │  🔐 Multi-Factor Auth   │                     │
│              │                         │                     │
│              │  Scan this QR code with │                     │
│              │  your authenticator app:│                     │
│              │                         │                     │
│              │     ┌─────────────┐     │                     │
│              │     │ ██ ██ ██ ██ │     │                     │
│              │     │ ██    ██    │     │                     │
│              │     │ ██ ██ ██ ██ │     │                     │
│              │     └─────────────┘     │                     │
│              │                         │                     │
│              │  Or enter secret:       │                     │
│              │  JBSWY3DPEHPK3PXP      │                     │
│              │                         │                     │
│              │  Enter 6-digit code     │                     │
│              │  ┌───────────────────┐  │                     │
│              │  │ 123456            │  │                     │
│              │  └───────────────────┘  │                     │
│              │                         │                     │
│              │  ┌───────────────────┐  │                     │
│              │  │  Verify & Enable  │  │                     │
│              │  └───────────────────┘  │                     │
│              └─────────────────────────┘                     │
└──────────────────────────────────────────────────────────────┘
```

**How MFA works:**
1. Server generates a TOTP secret using `speakeasy`
2. QR code generated using `qrcode` library and displayed
3. User scans with Google Authenticator / Authy
4. User enters 6-digit code to verify and enable
5. On future logins, MFA code is required after username/password

---

### Screen 4: Room Lobby
**Route:** `/lobby`

```
┌──────────────────────────────────────────────────────────────┐
│ 🔐 CryptoChat          Welcome, alice  Settings  Logout     │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│              ┌────────────────────────────────┐              │
│              │  🔐 Secure Room Lobby           │              │
│              │  Create a new encrypted room    │              │
│              │  or join one via ID or link.     │              │
│              │                                 │              │
│              │  🚀 Start a New Room            │              │
│              │  ┌───────────────────────────┐  │              │
│              │  │ Room name (optional)      │  │              │
│              │  └───────────────────────────┘  │              │
│              │  ┌───────────────────────────┐  │              │
│              │  │    Create New Room         │  │              │
│              │  └───────────────────────────┘  │              │
│              │                                 │              │
│              │  ─────────── OR ───────────     │              │
│              │                                 │              │
│              │  🔑 Join by Room ID             │              │
│              │  ┌───────────────────────────┐  │              │
│              │  │ Enter Room ID (e.g. AB12) │  │              │
│              │  └───────────────────────────┘  │              │
│              │  ┌───────────────────────────┐  │              │
│              │  │      Join Room             │  │              │
│              │  └───────────────────────────┘  │              │
│              │                                 │              │
│              │  💡 Share a room link           │              │
│              │  Anyone with the link can join  │              │
│              │  after logging in. The room key │              │
│              │  is derived from the Room ID.   │              │
│              └────────────────────────────────┘              │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**What happens here:**
- **Create Room:** Generates a random 6-char ID (e.g., `AB12CD`), registers it in MongoDB, navigates to `/chat/room/AB12CD`
- **Join Room:** Enter an existing room ID to join
- **Copy Invite Link:** Generates a shareable link like `http://localhost:3000/join/AB12CD`
- Room key is **derived from the Room ID** using SHA-256 — only participants who know the ID can decrypt

---

### Screen 5: Direct Message Chat Interface
**Route:** `/chat` (with a contact selected)

```
┌──────────────────────────────────────────────────────────────┐
│ 🔐 CryptoChat          Welcome, alice  Settings  Logout     │
├────────────┬─────────────────────────────────────────────────┤
│  Sidebar   │  Chat Header                                   │
│            │  ┌─────────────────────────────────────────┐    │
│ 🔍 Search  │  │ B  bob                          🛡️ ⚠️ 🔍 │   │
│ ┌────────┐ │  │    Client-Side Encryption Active        │   │
│ │        │ │  │    PFS Secured (ECDH)                   │   │
│ └────────┘ │  └─────────────────────────────────────────┘    │
│            │                                                 │
│  Recent    │  ┌─────────────────────────────────────────┐    │
│            │  │                                         │    │
│  B  bob    │  │      B  bob                    2m ago   │    │
│  J  john   │  │      ┌──────────────────────┐          │    │
│            │  │      │ Hello alice!          │  Audit   │    │
│            │  │      │                       │          │    │
│            │  │      └──────────────────────┘          │    │
│            │  │                                         │    │
│            │  │                    alice  A    1m ago   │    │
│            │  │           ┌──────────────────────┐     │    │
│            │  │    Audit  │ Hey bob! This is     │     │    │
│            │  │           │ encrypted! 🔒         │     │    │
│            │  │           └──────────────────────┘     │    │
│            │  │                                  ✓✓    │    │
│            │  └─────────────────────────────────────────┘    │
│            │                                                 │
│            │  🔐 Client-Side Encryption Active (AES-256-GCM) │
│            │  ┌─────────────────────────────────────────┐    │
│            │  │ 😊 📎 🎙️ │ Type a secure message...│ ➤ │    │
│            │  └─────────────────────────────────────────┘    │
│            │                                                 │
│            │  ▼ Crypto-HUD Terminal Log                      │
│            │  [14:30:01] Generating random 256-bit AES key   │
│            │  [14:30:01] Encrypting with AES-256-GCM (AEAD)  │
│            │  [14:30:01] Importing RSA-OAEP public key...    │
│            │  [14:30:02] Wrapping AES session key with RSA   │
│            │  [14:30:02] End-to-end send latency: 42.3ms     │
└────────────┴─────────────────────────────────────────────────┘
```

**Key UI Elements:**
- **Sidebar:** Search users, recent conversations with avatars
- **Chat Header:** Selected user, encryption badge, action buttons (🛡️ Crypto Panel, ⚠️ Breach Sim, 🔍 Search, 📖 History, 👤 Profile)
- **Messages:** Chat bubbles with sender avatars, timestamps, read receipts (✓ sent, ✓✓ read)
- **Audit button:** Per-message encryption audit showing raw ciphertext
- **Input Area:** Emoji picker, file attachment, voice message, self-destruct timer
- **Crypto-HUD:** Real-time terminal log of every crypto operation

**Message Send Flow:**
1. Fetch recipient's RSA public key from server
2. Generate random AES-256 session key via WebCrypto
3. Encrypt message with AES-256-GCM → produces IV + Ciphertext + Auth Tag
4. Wrap AES key with recipient's RSA-OAEP public key
5. **Plaintext Guard** validates payload contains only encrypted data
6. Send encrypted envelope to server via HTTP POST
7. Server relays via Socket.io — **never sees plaintext**

---

### Screen 6: Message Encryption Audit (Per-Message)

When clicking **"Audit"** on any message:

```
┌─────────────────────────────────────────────────────────────┐
│  🔐 Client-Side Encryption Verification                     │
│                                                              │
│  Algorithm:        AES-256-GCM (AEAD)                        │
│                                                              │
│  Encrypted Payload:                                          │
│  U2FsdGVkX1+abc123def456ghi789jkl012mno345pqr678stu901vwx…  │
│                                                              │
│  RSA-Wrapped Session Key:                                    │
│  MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA5f2B…         │
│                                                              │
│  IV (Base64):      rF3kP9mQ2xB7nZ4w                         │
│  Auth Tag (Base64): Y8hN3kR5pM7vJ2xQ9wF1aB==                │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  🔍 Full Verification  →  Opens Crypto Panel         │    │
│  └──────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

---

### Screen 7: Client-Side Encryption Verification Panel
**Opened via:** 🛡️ button in chat header or "Full Verification" in audit

```
┌─────────────────────────────────────────────────────────────┐
│  ● CLIENT-SIDE ENCRYPTION VERIFICATION                   ✕  │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┬──────────────┬──────────────┐             │
│  │ 🔐 Crypto    │ 📊 Perform- │ 🔑 Key       │             │
│  │    Proof ●   │    ance      │    Lifecycle  │             │
│  └──────────────┴──────────────┴──────────────┘             │
│                                                              │
│  Cryptographic Parameters                                    │
│  These are the actual, verifiable parameters used.           │
│  Same message twice → different ciphertext (random IV).      │
│                                                              │
│  ALGORITHM                                                   │
│  ┌────────────────────────────────────────┐                  │
│  │ AES-256-GCM                            │ (green)          │
│  └────────────────────────────────────────┘                  │
│                                                              │
│  INITIALIZATION VECTOR (BASE64) — 12 BYTES                   │
│  ┌────────────────────────────────────────┐                  │
│  │ rF3kP9mQ2xB7nZ4w                      │ (cyan mono)      │
│  └────────────────────────────────────────┘                  │
│                                                              │
│  CIPHERTEXT (BASE64)                                         │
│  ┌────────────────────────────────────────┐                  │
│  │ U2FsdGVkX1+abc123def456ghi789jkl012... │ (scrollable)     │
│  └────────────────────────────────────────┘                  │
│                                                              │
│  AUTHENTICATION TAG (BASE64) — 16 BYTES                      │
│  ┌────────────────────────────────────────┐                  │
│  │ Y8hN3kR5pM7vJ2xQ9wF1aB==              │                  │
│  └────────────────────────────────────────┘                  │
│                                                              │
│  KEY ORIGIN                                                  │
│  ┌────────────────────────────────────────┐                  │
│  │ Derived via ECDH / RSA-Wrapped AES Key │                  │
│  └────────────────────────────────────────┘                  │
│                                                              │
│  🧪 Provable Properties                                      │
│  ✓ Semantic Security: Same plaintext → different ciphertext  │
│  ✓ AEAD: Auth Tag ensures integrity + authenticity           │
│  ✓ Modified IV → decryption failure (tamper detection)       │
│  ✓ Key never transmitted — RSA-wrapped session key only      │
└─────────────────────────────────────────────────────────────┘
```

---

### Screen 8: Performance Metrics Tab

```
┌─────────────────────────────────────────────────────────────┐
│  ┌──────────────┬──────────────┬──────────────┐             │
│  │ 🔐 Crypto    │ 📊 Perform- │ 🔑 Key       │             │
│  │    Proof     │    ance ●    │    Lifecycle  │             │
│  └──────────────┴──────────────┴──────────────┘             │
│                                                              │
│  Crypto Overhead Benchmarks                                  │
│  Real-time measurements using performance.now()              │
│                                                              │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐             │
│  │  0.32ms    │  │  0.28ms    │  │    12      │             │
│  │ Avg Encrypt│  │ Avg Decrypt│  │ Total Ops  │             │
│  └────────────┘  └────────────┘  └────────────┘             │
│                                                              │
│  Operation Log                                  [Clear]      │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ AES-256-GCM Encrypt        0.31ms   48B in   72B out│    │
│  │ RSA-OAEP Key Wrap           2.1ms                    │    │
│  │ AES-256-GCM Decrypt        0.28ms   72B in   48B out│    │
│  │ ECDH P-256 Key Gen          8.4ms                    │    │
│  │ AES-256-GCM Encrypt        0.35ms   32B in   56B out│    │
│  └──────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

---

### Screen 9: Key Lifecycle Tab

```
┌─────────────────────────────────────────────────────────────┐
│  ┌──────────────┬──────────────┬──────────────┐             │
│  │ 🔐 Crypto    │ 📊 Perform- │ 🔑 Key       │             │
│  │    Proof     │    ance      │    Lifecycle ●│             │
│  └──────────────┴──────────────┴──────────────┘             │
│                                                              │
│  Key Lifecycle States                                        │
│  Keys: GENERATED → ACTIVE → ROTATED → REVOKED               │
│  Stored in IndexedDB, not localStorage.                      │
│                                                              │
│  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐                     │
│  │  2   │  │  1   │  │  1   │  │  0   │                     │
│  │Total │  │Active│  │Rotatd│  │Revokd│                     │
│  │ Keys │  │(grn) │  │(ylw) │  │(red) │                     │
│  └──────┘  └──────┘  └──────┘  └──────┘                     │
│                                                              │
│  🔑 Active Key                                               │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ Key ID:    a1b2c3d4-e5f6-7890-abcd-ef1234567890     │    │
│  │ Algorithm: RSA-OAEP                                  │    │
│  │ Storage:   IndexedDB                                 │    │
│  │ State:     [ACTIVE]                                  │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  State Machine                                               │
│  ┌───────────┐   ┌────────┐   ┌─────────┐   ┌─────────┐    │
│  │ GENERATED │ → │ ACTIVE │ → │ ROTATED │ → │ REVOKED │    │
│  │  (blue)   │   │ (green)│   │ (yellow)│   │  (red)  │    │
│  └───────────┘   └────────┘   └─────────┘   └─────────┘    │
└─────────────────────────────────────────────────────────────┘
```

---

### Screen 10: Server Breach Simulation
**Opened via:** ⚠️ button in chat header

```
┌─────────────────────────────────────────────────────────────┐
│  ⚠️ SERVER COMPROMISE SIMULATION                         ✕  │
│     Breach Simulation Mode — Server-Blind Relay Proof        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  🔴 SCENARIO: Attacker has gained full access to MongoDB.    │
│  This proves even with complete server access, messages      │
│  remain unreadable without the recipient's private key.      │
│                                                              │
│  Steps:                                                      │
│  [1] Dump all messages from MongoDB                          │
│  [2] Display raw encrypted payloads                          │
│  [3] Attempt decryption without private key                  │
│  [4] Verify decryption failure → Zero-Knowledge proven       │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │         🔓 Simulate Server Breach                    │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  After clicking "Simulate Server Breach":                    │
│                                                              │
│  ● BREACH ACTIVE — Showing raw database dump (10 records)    │
│                                                              │
│  db.messages.find().limit(10)         MongoDB Shell Output   │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ _id: ObjectId("65a1b2c3d4e5f6...")                   │    │
│  │ sender: "alice"                                      │    │
│  │ receiver: "bob"                                      │    │
│  │ encryptedMessage: "U2FsdGVkX1+abc123def456ghi7..."   │    │
│  │ encryptedKey: "MIIBIjANBgkqhkiG9w0BAQEFAAOCA..."    │    │
│  │ timestamp: 2026-02-23T09:15:30.000Z                  │    │
│  │ plaintext_visible: false — ❌ UNREADABLE              │    │
│  │                                   [🔓 Attempt Decrypt]│    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  🔓 Decryption Attempt Result                                │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ Status:  ❌ DECRYPTION FAILED                        │    │
│  │ Error:   DOMException: The operation failed —        │    │
│  │          no private key available to server attacker  │    │
│  │ Reason:  RSA-OAEP private key stored exclusively     │    │
│  │          in sender/receiver's browser (IndexedDB)     │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  ✓ Server-Blind Relay Architecture VERIFIED.                 │
│                                                              │
│  📋 Evidence Summary                                         │
│  ✓ All message bodies are AES-256-GCM ciphertext             │
│  ✓ Session keys are RSA-wrapped (unreadable)                 │
│  ✓ No plaintext usernames in message bodies                  │
│  ✓ File attachments are encrypted binary blobs               │
│  ✓ Private keys never touch the server                       │
└─────────────────────────────────────────────────────────────┘
```

---

### Screen 11: Room Chat Interface
**Route:** `/chat/room/AB12CD`

```
┌──────────────────────────────────────────────────────────────┐
│ 🔐 CryptoChat          Welcome, alice  Settings  Logout     │
├──────────────────────────────────────────────────────────────┤
│  ← Lobby    Room: AB12CD                                     │
│             Client-Side Encryption Active                    │
│                                📌 👥(3) 🛡️ ⚠️ 🔍 📖 🔗 👤   │
├──────────────────────────────────────────────────────────────┤
│  👥 Room Members (3)                                         │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ A  alice 👑 (You)                                    │    │
│  │ B  bob                                    [👞] [🚫]  │    │
│  │ J  john                                   [👞] [🚫]  │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  Messages area with group encrypted chat...                  │
│                                                              │
│  🔐 Client-Side Encryption Active (AES-256-GCM)              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ 😊 📎 🎙️ │ Message Room: AB12CD...          │ ➤     │    │
│  └──────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```

**Room Features:**
- **Room owner (👑)** can kick (👞) or ban (🚫) users
- Messages encrypted with room-derived key: `SHA-256(roomId)`
- Participants list updates in real-time via Socket.io
- Pin messages, search, share room link

---

### Screen 12: Admin Dashboard
**Route:** `/admin` (Admin users only)

```
┌──────────────────────────────────────────────────────────────┐
│ 🔐 CryptoChat     Welcome, admin  Settings  Back to Chat    │
├──────────────────────────────────────────────────────────────┤
│  Administrator Control Center              [Refresh Data]    │
│                                                              │
│  ┌────────┐  ┌──────────┐  ┌────────┐  ┌──────────────┐     │
│  │   5    │  │   128    │  │   3    │  │     42       │     │
│  │ Users  │  │ Messages │  │ Rooms  │  │ System Events│     │
│  └────────┘  └──────────┘  └────────┘  └──────────────┘     │
│                                                              │
│  📢 System Announcement                                      │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ Type a message to blast to all logged-in users...    │    │
│  └──────────────────────────────────────────────────────┘    │
│  [Broadcast to All Users]                                    │
│                                                              │
│  👥 User Management           │  🏠 Active Rooms             │
│  ┌─────────────────────────┐  │  ┌───────────────────────┐   │
│  │ User    Status  Action  │  │  │ Room ID    Action     │   │
│  │ @alice  Active  [Ban]   │  │  │ AB12CD  [Join Audit]  │   │
│  │ @bob    Active  [Ban]   │  │  │ XY98ZW  [Join Audit]  │   │
│  │ @admin  Admin   —       │  │  │                       │   │
│  └─────────────────────────┘  │  └───────────────────────┘   │
│                                                              │
│  🛠️ Network Interceptor (Live Traffic Security Audit)        │
│  ● LIVE INTERCEPT ACTIVE                                     │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ [14:30:01] USER_ONLINE   alice  User alice online    │    │
│  │ [14:30:05] MESSAGE_SENT  alice  [BLOB: a3b8... |     │    │
│  │                                  RSA-4096-PSS]       │    │
│  │ [14:30:12] ROOM_JOINED   bob    Joined room AB12CD   │    │
│  │ [14:30:15] USER_OFFLINE  john   User john offline    │    │
│  └──────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```

**Admin Features:**
- CRT scanline effects and neon glow cyber-security theme
- Real-time statistics (users, messages, rooms, events)
- User management: Ban/Unban/Delete users
- System announcements broadcast
- Live network interceptor audit log
- Session management and revocation

---

### Screen 13: Settings Page
**Route:** `/settings`

```
┌──────────────────────────────────────────────────────────────┐
│ 🔐 CryptoChat          Welcome, alice  Settings  Logout     │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ⚙️ Settings                                                 │
│                                                              │
│  Security                                                    │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  Multi-Factor Authentication              [Manage]   │    │
│  │  Add an extra layer of security                      │    │
│  ├──────────────────────────────────────────────────────┤    │
│  │  Change Password                                     │    │
│  │  ┌──────────────────────┐                            │    │
│  │  │ Current password     │                            │    │
│  │  │ New password         │                            │    │
│  │  │ Confirm new password │                            │    │
│  │  └──────────────────────┘                            │    │
│  │                            [Change Password]         │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  Account Information                                         │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  Username: alice                                     │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  Active Sessions                        [Load Sessions]      │
│                                                              │
│  Application                                                 │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  Desktop App                         [Install App]   │    │
│  │  Install CryptChat for native app experience (PWA)   │    │
│  └──────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```

---

## 6. Security Features Deep Dive

### 6.1 Encryption Protocol (5 Layers)

| Layer | Technology | Purpose |
|:---|:---|:---|
| **1. Identity** | RSA-2048 | Key pair on signup; private key in IndexedDB |
| **2. Message** | AES-256-GCM | AEAD encryption with random IV + Auth Tag |
| **3. File** | AES-GCM | Authenticated encryption for file attachments |
| **4. Resilience** | ECDH P-256 | Perfect Forward Secrecy per session |
| **5. Guard** | Plaintext Guard | Runtime validation blocks unencrypted data |

### 6.2 Message Encryption Flow

```
Plaintext "Hello" 
    → Generate random 256-bit AES key
    → AES-256-GCM Encrypt (random 96-bit IV)
    → Output: { iv, ciphertext, authTag }
    → Fetch recipient's RSA public key
    → RSA-OAEP wrap the AES key
    → Plaintext Guard validates encrypted-only payload
    → HTTP POST to server (ciphertext only)
    → Socket.io relay to recipient
    → Recipient unwraps AES key with RSA private key
    → AES-256-GCM Decrypt → "Hello"
```

### 6.3 Threat Model

| Attacker | Mitigated By |
|:---|:---|
| **Malicious Server Operator** | Server-Blind Relay — only stores ciphertext |
| **Passive Network Attacker** | TLS 1.3 + Client-side E2EE |

### 6.4 Non-Goals
- Compromised user device (malware)
- Browser zero-days
- Social engineering
- Quantum computing attacks

---

## 7. API Endpoints Reference

### Authentication (`/api/auth`)
| Method | Endpoint | Description |
|:---|:---|:---|
| POST | `/signup` | Register with username, password, public key |
| POST | `/login` | Authenticate and receive JWT |
| POST | `/setup-mfa` | Generate TOTP secret + QR code |
| POST | `/verify-mfa` | Verify and enable MFA |
| POST | `/disable-mfa` | Disable MFA with password |

### Messages (`/api/messages`)
| Method | Endpoint | Description |
|:---|:---|:---|
| GET | `/` | Fetch messages (paginated) |
| POST | `/` | Send encrypted message |
| PUT | `/:id` | Edit message |
| DELETE | `/:id` | Delete message |
| POST | `/:id/react` | Add emoji reaction |
| POST | `/:id/pin` | Toggle pin status |
| POST | `/:id/read` | Mark as read |
| GET | `/pinned` | Get pinned messages |
| GET | `/breach-audit` | Raw DB dump for breach sim |

### Users (`/api/users`)
| Method | Endpoint | Description |
|:---|:---|:---|
| GET | `/search?q=` | Search users by username |
| GET | `/:username/key` | Get user's public key |
| POST | `/me/change-password` | Change password |

### Rooms (`/api/rooms`)
| Method | Endpoint | Description |
|:---|:---|:---|
| POST | `/` | Create a room |
| GET | `/:roomId` | Get room details |
| POST | `/:roomId/kick` | Kick user (owner only) |
| POST | `/:roomId/ban` | Ban user (owner only) |

### Admin (`/api/admin`)
| Method | Endpoint | Description |
|:---|:---|:---|
| GET | `/stats` | Dashboard statistics |
| GET | `/users` | List all users |
| GET | `/activities` | Activity logs |
| GET | `/rooms` | Active rooms |
| POST | `/users/:id/ban` | Ban a user |
| DELETE | `/users/:id` | Delete a user |
| POST | `/announcements` | Broadcast announcement |

---

## 8. Database Schema

### User Model
```javascript
{
  username:      String (unique, required),
  email:         String (unique, required),
  password:      String (bcrypt hashed),
  firstName:     String,
  lastName:      String,
  contactNumber: String,
  publicKey:     String (RSA-2048 public key),
  isAdmin:       Boolean (default: false),
  isBanned:      Boolean (default: false),
  mfaSecret:     String,
  mfaEnabled:    Boolean (default: false),
  profilePic:    String,
  statusMessage: String,
  createdAt:     Date
}
```

### Message Model
```javascript
{
  sender:            ObjectId → User,
  receiver:          ObjectId → User,
  roomId:            String,
  encryptedMessage:  String (AES-256-GCM ciphertext),
  encryptedKey:      String (RSA-wrapped AES key),
  encryptedFileData: String (encrypted binary),
  fileName:          String,
  fileType:          String,
  reactions:         Map<emoji, [usernames]>,
  readBy:            [String],
  pinned:            Boolean,
  pinnedBy:          String,
  isEdited:          Boolean,
  isDeleted:         Boolean,
  expiresAt:         Date (self-destruct),
  replyTo:           ObjectId → Message,
  createdAt:         Date
}
```

### Room Model
```javascript
{
  roomId:        String (unique, uppercase),
  name:          String,
  ownerUsername:  String,
  bannedUsers:   [String],
  createdAt:     Date
}
```

---

## 9. Testing & Verification

### Test 1: Semantic Security Proof
**Goal:** Same plaintext → different ciphertext each time

1. Send message "Hello" to a user
2. Send "Hello" again
3. Click **Audit** on both messages
4. **Result:** The ciphertext and IV are completely different
5. **Proof:** AES-256-GCM uses a random 96-bit IV per message

### Test 2: Tamper Detection
**Goal:** Modifying ciphertext causes decryption failure

1. If you modify even 1 bit of the ciphertext or auth tag
2. **Result:** `DOMException: The operation failed`
3. **Proof:** GCM mode authenticates ciphertext — any change is detected

### Test 3: Server Breach Simulation
**Goal:** Full DB access reveals nothing useful

1. Click ⚠️ Breach Simulation button
2. Click "Simulate Server Breach"
3. Raw MongoDB records displayed
4. Click "Attempt Decrypt" on any record
5. **Result:** Decryption fails — no private key on server
6. **Proof:** Server-Blind Relay architecture is genuine

### Test 4: Key Loss = Message Loss (By Design)
**Goal:** Clearing browser data makes messages unrecoverable

1. Clear browser data (IndexedDB + localStorage)
2. Log back in
3. **Result:** All past messages show "🔒 Private key missing"
4. **Proof:** If messages were recoverable, it would mean the server could decrypt them

---

## 10. Conclusion

CryptChat demonstrates that **high-security does not have to sacrifice usability**. The project provides:

| Feature | Evidence |
|:---|:---|
| **Real AEAD parameters** | IV, Auth Tag, Ciphertext visible per message |
| **Plaintext guard** | Runtime validation blocks unencrypted data |
| **Server breach proof** | Simulation proves zero-knowledge claims |
| **Formal threat model** | Explicit attacker definitions and non-goals |
| **Performance metrics** | Real benchmarks with `performance.now()` |
| **Key lifecycle** | 4-state management in IndexedDB |
| **Failure mode docs** | Honest engineering depth |

Unlike typical projects that **claim** encryption, CryptChat **proves** it with verifiable, auditable cryptographic evidence at every layer.

---

*Document generated on: February 23, 2026*
*Project: CryptChat — Team 05 (CSC-DS)*
*Repository: https://github.com/Prakash-Repaka/CryptChat*
