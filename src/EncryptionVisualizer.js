import React, { useState, useEffect, useCallback } from 'react';
import './EncryptionVisualizer.css';

const STEPS = [
    { id: 'plaintext', label: '📝 Plaintext', detail: 'Your original message', color: '#ef4444', icon: '📝' },
    { id: 'aeskey', label: '🔑 AES Key Gen', detail: 'Generate random 256-bit key', color: '#f59e0b', icon: '🔑' },
    { id: 'encrypt', label: '🔐 AES-256-GCM', detail: 'Encrypt with AES + Auth Tag', color: '#4faaff', icon: '🔐' },
    { id: 'wrap', label: '📦 RSA-OAEP Wrap', detail: 'Wrap AES key with RSA pub', color: '#a855f7', icon: '📦' },
    { id: 'transmit', label: '📡 Transmit', detail: 'Send ciphertext to server', color: '#22c55e', icon: '📡' },
    { id: 'decrypt', label: '🔓 Recipient Decrypt', detail: 'RSA unwrap → AES decrypt', color: '#00ff9f', icon: '🔓' },
];

const EncryptionVisualizer = ({ onClose }) => {
    const [currentStep, setCurrentStep] = useState(-1);
    const [isPlaying, setIsPlaying] = useState(false);
    const [sampleText, setSampleText] = useState('Hello, secure world! 🌍');
    const [sampleCiphertext, setSampleCiphertext] = useState('');
    const [sampleIV, setSampleIV] = useState('');
    const [sampleKey, setSampleKey] = useState('');

    const generateSampleData = useCallback(() => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
        const randStr = (len) => Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
        setSampleCiphertext(randStr(64));
        setSampleIV(randStr(16));
        setSampleKey(randStr(44));
    }, []);

    useEffect(() => { generateSampleData(); }, [generateSampleData]);

    const playAnimation = useCallback(() => {
        setIsPlaying(true);
        setCurrentStep(-1);
        generateSampleData();
        let step = 0;
        const interval = setInterval(() => {
            setCurrentStep(step);
            step++;
            if (step >= STEPS.length) {
                clearInterval(interval);
                setTimeout(() => setIsPlaying(false), 1000);
            }
        }, 1200);
        return () => clearInterval(interval);
    }, [generateSampleData]);

    return (
        <div className="viz-overlay" onClick={onClose}>
            <div className="viz-modal" onClick={e => e.stopPropagation()}>
                <div className="viz-header">
                    <div>
                        <h2>🔐 Encryption Flow Visualizer</h2>
                        <p>Watch how your message gets encrypted step-by-step</p>
                    </div>
                    <button className="viz-close" onClick={onClose}>✕</button>
                </div>

                {/* Input */}
                <div className="viz-input-section">
                    <label>Sample Message:</label>
                    <input type="text" value={sampleText} onChange={e => setSampleText(e.target.value)} className="viz-input" />
                    <button className="viz-play-btn" onClick={playAnimation} disabled={isPlaying}>
                        {isPlaying ? '⏳ Running…' : '▶ Visualize Encryption'}
                    </button>
                </div>

                {/* Pipeline */}
                <div className="viz-pipeline">
                    {STEPS.map((step, i) => (
                        <React.Fragment key={step.id}>
                            <div className={`viz-step ${currentStep >= i ? 'active' : ''} ${currentStep === i ? 'current' : ''}`}
                                style={{ '--step-color': step.color }}>
                                <div className="viz-step-icon">{step.icon}</div>
                                <div className="viz-step-label">{step.label}</div>
                                <div className="viz-step-detail">{step.detail}</div>
                            </div>
                            {i < STEPS.length - 1 && (
                                <div className={`viz-arrow ${currentStep > i ? 'active' : ''}`}>
                                    <div className="viz-arrow-line" />
                                    <div className="viz-arrow-head">→</div>
                                </div>
                            )}
                        </React.Fragment>
                    ))}
                </div>

                {/* Data Display */}
                <div className="viz-data-section">
                    <div className={`viz-data-card ${currentStep >= 0 ? 'active' : ''}`}>
                        <span className="viz-data-label">Plaintext</span>
                        <code className="viz-data-value plaintext">{sampleText}</code>
                    </div>
                    <div className={`viz-data-card ${currentStep >= 1 ? 'active' : ''}`}>
                        <span className="viz-data-label">AES-256 Key (Base64)</span>
                        <code className="viz-data-value key">{currentStep >= 1 ? sampleKey : '••••••••'}</code>
                    </div>
                    <div className={`viz-data-card ${currentStep >= 2 ? 'active' : ''}`}>
                        <span className="viz-data-label">Initialization Vector</span>
                        <code className="viz-data-value iv">{currentStep >= 2 ? sampleIV : '••••••••'}</code>
                    </div>
                    <div className={`viz-data-card ${currentStep >= 2 ? 'active' : ''}`}>
                        <span className="viz-data-label">Ciphertext (AES-GCM Output)</span>
                        <code className="viz-data-value cipher">{currentStep >= 2 ? sampleCiphertext : '••••••••'}</code>
                    </div>
                    <div className={`viz-data-card ${currentStep >= 3 ? 'active' : ''}`}>
                        <span className="viz-data-label">RSA-Wrapped Key</span>
                        <code className="viz-data-value wrapped">{currentStep >= 3 ? `RSA{${sampleKey.slice(0, 20)}...}` : '••••••••'}</code>
                    </div>
                    <div className={`viz-data-card ${currentStep >= 4 ? 'active' : ''}`}>
                        <span className="viz-data-label">Server Sees</span>
                        <code className="viz-data-value server">{currentStep >= 4 ? `${sampleCiphertext.slice(0, 30)}... (NO PLAINTEXT)` : '••••••••'}</code>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EncryptionVisualizer;
