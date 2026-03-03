import React, { useState } from 'react';
import axios from 'axios';
import { API_BASE } from './config';
import './ChatExport.css';

const ChatExport = ({ token, username, onClose, roomId, receiverUsername }) => {
    const [exporting, setExporting] = useState(false);
    const [format, setFormat] = useState('json');
    const [includeFiles, setIncludeFiles] = useState(false);
    const [encryptExport, setEncryptExport] = useState(true);
    const [progress, setProgress] = useState(0);
    const [done, setDone] = useState(false);

    const exportChat = async () => {
        setExporting(true);
        setProgress(10);
        try {
            // Fetch all messages
            const params = roomId ? `roomId=${roomId}&page=1&limit=9999` : `page=1&limit=9999`;
            const res = await axios.get(`${API_BASE}/messages?${params}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setProgress(40);

            let messages = res.data.messages ?? res.data;
            if (Array.isArray(res.data)) messages = res.data;

            // Filter for DM if needed
            if (!roomId && receiverUsername) {
                messages = messages.filter(m =>
                    (m.sender?.username === receiverUsername && m.receiver?.username === username) ||
                    (m.sender?.username === username && m.receiver?.username === receiverUsername)
                );
            }

            setProgress(60);

            // Build export data
            const exportData = {
                exportedBy: username,
                exportedAt: new Date().toISOString(),
                chatType: roomId ? 'room' : 'direct',
                roomId: roomId || null,
                otherUser: receiverUsername || null,
                messageCount: messages.length,
                encryption: 'AES-256-GCM + RSA-OAEP',
                note: 'Messages are stored encrypted. Decrypted content is only available on your device.',
                messages: messages.map(m => ({
                    id: m._id,
                    sender: m.sender?.username || 'Unknown',
                    timestamp: m.timestamp,
                    encryptedMessage: includeFiles ? m.encryptedMessage : (m.encryptedMessage?.substring(0, 50) + '...'),
                    hasFile: !!m.fileName,
                    fileName: m.fileName || null,
                    fileType: m.fileType || null,
                    isEdited: m.isEdited || false,
                    isDeleted: m.isDeleted || false,
                    reactions: m.reactions || {},
                    readBy: m.readBy || [],
                }))
            };

            setProgress(80);

            let fileContent, fileName, mimeType;

            if (format === 'json') {
                fileContent = JSON.stringify(exportData, null, 2);
                fileName = `cryptchat_export_${Date.now()}.json`;
                mimeType = 'application/json';
            } else {
                // CSV format
                const headers = 'Sender,Timestamp,Encrypted Message (Truncated),Has File,File Name\n';
                const rows = exportData.messages.map(m =>
                    `"${m.sender}","${m.timestamp}","${(m.encryptedMessage || '').substring(0, 40)}...","${m.hasFile}","${m.fileName || ''}"`
                ).join('\n');
                fileContent = headers + rows;
                fileName = `cryptchat_export_${Date.now()}.csv`;
                mimeType = 'text/csv';
            }

            if (encryptExport) {
                // Encrypt the export file using AES-GCM with a derived key
                const encoder = new TextEncoder();
                const keyMaterial = await window.crypto.subtle.importKey(
                    'raw', encoder.encode(username + ':CryptChat:ExportKey:' + Date.now()),
                    { name: 'PBKDF2' }, false, ['deriveBits', 'deriveKey']
                );
                const salt = window.crypto.getRandomValues(new Uint8Array(16));
                const key = await window.crypto.subtle.deriveKey(
                    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
                    keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt']
                );
                const iv = window.crypto.getRandomValues(new Uint8Array(12));
                const encrypted = await window.crypto.subtle.encrypt(
                    { name: 'AES-GCM', iv }, key, encoder.encode(fileContent)
                );

                // Build encrypted package
                const encryptedPackage = {
                    format: 'CryptChat Encrypted Export v1',
                    algorithm: 'AES-256-GCM',
                    kdf: 'PBKDF2-SHA256 (100K iterations)',
                    salt: btoa(String.fromCharCode(...salt)),
                    iv: btoa(String.fromCharCode(...iv)),
                    data: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
                    exportedAt: new Date().toISOString(),
                    note: 'This file is encrypted. Use CryptChat import to decrypt.'
                };

                fileContent = JSON.stringify(encryptedPackage, null, 2);
                fileName = `cryptchat_export_${Date.now()}.cryptchat`;
                mimeType = 'application/json';
            }

            setProgress(100);

            // Download file
            const blob = new Blob([fileContent], { type: mimeType });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            setDone(true);
        } catch (err) {
            alert('Export failed: ' + err.message);
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="export-overlay" onClick={onClose}>
            <div className="export-modal" onClick={e => e.stopPropagation()}>
                <div className="export-header">
                    <h2>📦 Export Chat</h2>
                    <p>Download an encrypted backup of your conversation</p>
                    <button className="export-close" onClick={onClose}>✕</button>
                </div>

                {done ? (
                    <div className="export-done">
                        <div className="export-done-icon">✅</div>
                        <h3>Export Complete!</h3>
                        <p>Your encrypted chat backup has been downloaded.</p>
                        <button className="export-btn primary" onClick={onClose}>Close</button>
                    </div>
                ) : (
                    <>
                        <div className="export-options">
                            <div className="export-option">
                                <label className="export-label">Format</label>
                                <div className="export-toggle-group">
                                    <button className={`export-toggle ${format === 'json' ? 'active' : ''}`}
                                        onClick={() => setFormat('json')}>JSON</button>
                                    <button className={`export-toggle ${format === 'csv' ? 'active' : ''}`}
                                        onClick={() => setFormat('csv')}>CSV</button>
                                </div>
                            </div>

                            <div className="export-option">
                                <div className="export-option-row">
                                    <div>
                                        <label className="export-label">Encrypt Export File</label>
                                        <span className="export-hint">Uses AES-256-GCM + PBKDF2</span>
                                    </div>
                                    <label className="toggle-switch">
                                        <input type="checkbox" checked={encryptExport} onChange={e => setEncryptExport(e.target.checked)} />
                                        <span className="toggle-slider" />
                                    </label>
                                </div>
                            </div>

                            <div className="export-option">
                                <div className="export-option-row">
                                    <div>
                                        <label className="export-label">Include Full Ciphertext</label>
                                        <span className="export-hint">Include complete encrypted payloads</span>
                                    </div>
                                    <label className="toggle-switch">
                                        <input type="checkbox" checked={includeFiles} onChange={e => setIncludeFiles(e.target.checked)} />
                                        <span className="toggle-slider" />
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className="export-info-box">
                            <span className="export-info-icon">🔒</span>
                            <div>
                                <strong>Privacy Note</strong>
                                <p>Exported messages remain encrypted. Plaintext is never included in exports. Only metadata and ciphertext are exported.</p>
                            </div>
                        </div>

                        {exporting && (
                            <div className="export-progress">
                                <div className="export-progress-bar">
                                    <div className="export-progress-fill" style={{ width: `${progress}%` }} />
                                </div>
                                <span className="export-progress-text">{progress}%</span>
                            </div>
                        )}

                        <button className="export-btn primary" onClick={exportChat} disabled={exporting}>
                            {exporting ? '⏳ Exporting…' : '📥 Download Encrypted Export'}
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default ChatExport;
