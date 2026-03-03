import React, { useState, useEffect, useRef, useCallback } from 'react';
import './VideoCall.css';

const VideoCall = ({ socket, username, targetUsername, callType = 'video', isIncoming = false, offer = null, onClose }) => {
    const [callStatus, setCallStatus] = useState(isIncoming ? 'ringing' : 'calling');
    const [isMuted, setIsMuted] = useState(false);
    const [isCameraOff, setIsCameraOff] = useState(callType === 'audio');
    const [callDuration, setCallDuration] = useState(0);
    const [isConnected, setIsConnected] = useState(false);

    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);
    const peerConnectionRef = useRef(null);
    const localStreamRef = useRef(null);
    const timerRef = useRef(null);

    const iceServers = {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
        ]
    };

    const cleanup = useCallback(() => {
        if (timerRef.current) clearInterval(timerRef.current);
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => track.stop());
        }
        if (peerConnectionRef.current) {
            peerConnectionRef.current.close();
        }
    }, []);

    const startCall = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: callType === 'video',
                audio: true,
            });
            localStreamRef.current = stream;
            if (localVideoRef.current) localVideoRef.current.srcObject = stream;

            const pc = new RTCPeerConnection(iceServers);
            peerConnectionRef.current = pc;

            stream.getTracks().forEach(track => pc.addTrack(track, stream));

            pc.ontrack = (event) => {
                if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
                setIsConnected(true);
                setCallStatus('connected');
                // Start timer
                timerRef.current = setInterval(() => setCallDuration(d => d + 1), 1000);
            };

            pc.onicecandidate = (event) => {
                if (event.candidate && socket) {
                    socket.emit('iceCandidate', { targetUsername, candidate: event.candidate });
                }
            };

            pc.oniceconnectionstatechange = () => {
                if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
                    handleEndCall();
                }
            };

            if (!isIncoming) {
                const offerDesc = await pc.createOffer();
                await pc.setLocalDescription(offerDesc);
                socket.emit('callUser', { targetUsername, offer: offerDesc, callerUsername: username, callType });
                setCallStatus('calling');
            } else if (offer) {
                await pc.setRemoteDescription(new RTCSessionDescription(offer));
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                socket.emit('answerCall', { targetUsername, answer });
                setCallStatus('connected');
            }
        } catch (err) {
            console.error('Call setup error:', err);
            setCallStatus('failed');
            setTimeout(onClose, 2000);
        }
    }, [callType, isIncoming, offer, socket, targetUsername, username, onClose]);

    useEffect(() => {
        if (!socket) return;

        socket.on('callAnswered', async ({ answer }) => {
            if (peerConnectionRef.current) {
                await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
            }
        });

        socket.on('iceCandidate', async ({ candidate }) => {
            if (peerConnectionRef.current && candidate) {
                try {
                    await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
                } catch (e) { console.error('ICE error:', e); }
            }
        });

        socket.on('callEnded', () => {
            cleanup();
            onClose();
        });

        socket.on('callRejected', () => {
            setCallStatus('rejected');
            cleanup();
            setTimeout(onClose, 2000);
        });

        return () => {
            socket.off('callAnswered');
            socket.off('iceCandidate');
            socket.off('callEnded');
            socket.off('callRejected');
        };
    }, [socket, cleanup, onClose]);

    useEffect(() => {
        if (isIncoming && offer) {
            // Wait for user to accept
        } else if (!isIncoming) {
            startCall();
        }
        return cleanup;
    }, []); // eslint-disable-line

    const handleAccept = () => {
        setCallStatus('connecting');
        startCall();
    };

    const handleReject = () => {
        socket.emit('rejectCall', { targetUsername });
        cleanup();
        onClose();
    };

    const handleEndCall = () => {
        socket.emit('endCall', { targetUsername });
        cleanup();
        onClose();
    };

    const toggleMute = () => {
        if (localStreamRef.current) {
            localStreamRef.current.getAudioTracks().forEach(track => {
                track.enabled = !track.enabled;
            });
            setIsMuted(!isMuted);
        }
    };

    const toggleCamera = () => {
        if (localStreamRef.current) {
            localStreamRef.current.getVideoTracks().forEach(track => {
                track.enabled = !track.enabled;
            });
            setIsCameraOff(!isCameraOff);
        }
    };

    const formatDuration = (seconds) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    return (
        <div className="video-call-overlay">
            <div className={`video-call-container ${callType}`}>
                {/* Status bar */}
                <div className="call-status-bar">
                    <div className="call-user-info">
                        <span className="call-icon">{callType === 'video' ? '📹' : '📞'}</span>
                        <span className="call-target">{targetUsername}</span>
                    </div>
                    <div className="call-status-text">
                        {callStatus === 'ringing' && '📱 Incoming call...'}
                        {callStatus === 'calling' && '📡 Calling...'}
                        {callStatus === 'connecting' && '🔗 Connecting...'}
                        {callStatus === 'connected' && `🔒 Encrypted • ${formatDuration(callDuration)}`}
                        {callStatus === 'failed' && '❌ Call failed'}
                        {callStatus === 'rejected' && '📵 Call rejected'}
                    </div>
                </div>

                {/* Video display */}
                <div className="call-video-area">
                    {callType === 'video' ? (
                        <>
                            <video ref={remoteVideoRef} autoPlay playsInline className="remote-video" />
                            <video ref={localVideoRef} autoPlay playsInline muted className="local-video" />
                            {!isConnected && (
                                <div className="call-avatar-placeholder">
                                    <div className="call-avatar-circle">
                                        {targetUsername?.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="call-pulse-ring" />
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="audio-call-display">
                            <div className="call-avatar-circle large">
                                {targetUsername?.charAt(0).toUpperCase()}
                            </div>
                            {callStatus === 'calling' && <div className="call-pulse-ring" />}
                            {callStatus === 'connected' && (
                                <div className="audio-wave">
                                    {[...Array(5)].map((_, i) => (
                                        <div key={i} className="wave-bar" style={{ animationDelay: `${i * 0.15}s` }} />
                                    ))}
                                </div>
                            )}
                            <audio ref={remoteVideoRef} autoPlay />
                            <audio ref={localVideoRef} autoPlay muted style={{ display: 'none' }} />
                        </div>
                    )}
                </div>

                {/* Controls */}
                <div className="call-controls">
                    {callStatus === 'ringing' ? (
                        <>
                            <button className="call-btn accept" onClick={handleAccept} title="Accept">
                                <span>📞</span>
                                <label>Accept</label>
                            </button>
                            <button className="call-btn reject" onClick={handleReject} title="Reject">
                                <span>📵</span>
                                <label>Reject</label>
                            </button>
                        </>
                    ) : (
                        <>
                            <button className={`call-btn ${isMuted ? 'active' : ''}`} onClick={toggleMute} title={isMuted ? 'Unmute' : 'Mute'}>
                                <span>{isMuted ? '🔇' : '🎤'}</span>
                                <label>{isMuted ? 'Unmute' : 'Mute'}</label>
                            </button>
                            {callType === 'video' && (
                                <button className={`call-btn ${isCameraOff ? 'active' : ''}`} onClick={toggleCamera} title={isCameraOff ? 'Camera On' : 'Camera Off'}>
                                    <span>{isCameraOff ? '📷' : '📹'}</span>
                                    <label>{isCameraOff ? 'Cam On' : 'Cam Off'}</label>
                                </button>
                            )}
                            <button className="call-btn end" onClick={handleEndCall} title="End Call">
                                <span>📵</span>
                                <label>End</label>
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VideoCall;
