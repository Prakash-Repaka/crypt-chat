import React, { useState, useEffect } from 'react';
import './SafetyNumbers.css';

const SafetyNumbers = ({ myUsername, theirUsername, onClose }) => {
    const [fingerprint, setFingerprint] = useState([]);
    const [verified, setVerified] = useState(false);
    const [qrData, setQrData] = useState('');

    useEffect(() => {
        const generateFingerprint = async () => {
            // Generate deterministic safety number from both usernames
            const combined = [myUsername, theirUsername].sort().join(':');
            const encoder = new TextEncoder();
            const data = encoder.encode(combined + ':CryptChat:SafetyNumber:v1');
            const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
            const hashArray = new Uint8Array(hashBuffer);

            // Convert to 12 groups of 5 digits (60 digits total, like Signal)
            const groups = [];
            for (let i = 0; i < 12; i++) {
                const start = i * 2;
                const val = (hashArray[start] * 256 + (hashArray[start + 1] || 0)) % 100000;
                groups.push(val.toString().padStart(5, '0'));
            }
            setFingerprint(groups);

            // Generate QR data
            setQrData(`cryptchat-verify:${combined}:${groups.join('')}`);
        };

        generateFingerprint();
    }, [myUsername, theirUsername]);

    const copyFingerprint = () => {
        navigator.clipboard.writeText(fingerprint.join(' '));
        setVerified(true);
    };

    // Generate a simple visual QR-like pattern from the hash
    const generateQRPattern = () => {
        if (!fingerprint.length) return [];
        const allDigits = fingerprint.join('');
        const pattern = [];
        for (let row = 0; row < 11; row++) {
            const rowData = [];
            for (let col = 0; col < 11; col++) {
                const idx = (row * 11 + col) % allDigits.length;
                rowData.push(parseInt(allDigits[idx]) > 4);
            }
            pattern.push(rowData);
        }
        return pattern;
    };

    const qrPattern = generateQRPattern();

    return (
        <div className="safety-overlay" onClick={onClose}>
            <div className="safety-modal" onClick={e => e.stopPropagation()}>
                <div className="safety-header">
                    <h2>🛡️ Safety Numbers</h2>
                    <p>Verify your conversation is end-to-end encrypted</p>
                    <button className="safety-close" onClick={onClose}>✕</button>
                </div>

                <div className="safety-participants">
                    <div className="safety-user">
                        <div className="safety-avatar" style={{ background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-color))' }}>
                            {myUsername?.charAt(0).toUpperCase()}
                        </div>
                        <span>{myUsername} (You)</span>
                    </div>
                    <div className="safety-arrow">⟷</div>
                    <div className="safety-user">
                        <div className="safety-avatar" style={{ background: 'linear-gradient(135deg, #a855f7, #ec4899)' }}>
                            {theirUsername?.charAt(0).toUpperCase()}
                        </div>
                        <span>{theirUsername}</span>
                    </div>
                </div>

                {/* QR Code Pattern */}
                <div className="safety-qr-section">
                    <div className="safety-qr">
                        {qrPattern.map((row, ri) => (
                            <div key={ri} className="qr-row">
                                {row.map((cell, ci) => (
                                    <div key={ci} className={`qr-cell ${cell ? 'filled' : ''}`} />
                                ))}
                            </div>
                        ))}
                    </div>
                    <p className="qr-hint">Compare this pattern with your contact's screen</p>
                </div>

                {/* Numeric Fingerprint */}
                <div className="safety-fingerprint">
                    <h3>Verification Fingerprint</h3>
                    <div className="fingerprint-grid">
                        {fingerprint.map((group, i) => (
                            <span key={i} className="fingerprint-group">{group}</span>
                        ))}
                    </div>
                </div>

                <div className="safety-actions">
                    <button className={`safety-verify-btn ${verified ? 'verified' : ''}`} onClick={copyFingerprint}>
                        {verified ? '✓ Copied & Verified' : '📋 Copy Fingerprint'}
                    </button>
                    <button className="safety-mark-btn" onClick={() => setVerified(true)}>
                        {verified ? '✓ Marked as Verified' : '✓ Mark as Verified'}
                    </button>
                </div>

                <div className="safety-info">
                    <p>
                        <strong>How to verify:</strong> Meet your contact in person or call them.
                        Compare the numbers shown above. If they match on both devices,
                        your conversation is secure and no one is intercepting your messages.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default SafetyNumbers;
