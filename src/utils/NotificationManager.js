// ── Notification Manager ─────────────────────────────────────────────────
// Handles desktop notifications, sound alerts, and notification permissions

class NotificationManager {
    constructor() {
        this.permission = 'default';
        this.soundEnabled = true;
        this.desktopEnabled = true;
        this.messagePreview = true;
        this.audioContext = null;
        this.init();
    }

    async init() {
        // Request notification permission
        if ('Notification' in window) {
            this.permission = Notification.permission;
            if (this.permission === 'default') {
                try {
                    this.permission = await Notification.requestPermission();
                } catch (e) { /* ignore */ }
            }
        }

        // Load preferences from localStorage
        const prefs = JSON.parse(localStorage.getItem('notificationPrefs') || '{}');
        this.soundEnabled = prefs.soundAlerts !== false;
        this.desktopEnabled = prefs.desktopNotifications !== false;
        this.messagePreview = prefs.messagePreview !== false;
    }

    updatePrefs(prefs) {
        if (prefs.soundAlerts !== undefined) this.soundEnabled = prefs.soundAlerts;
        if (prefs.desktopNotifications !== undefined) this.desktopEnabled = prefs.desktopNotifications;
        if (prefs.messagePreview !== undefined) this.messagePreview = prefs.messagePreview;
        localStorage.setItem('notificationPrefs', JSON.stringify({
            soundAlerts: this.soundEnabled,
            desktopNotifications: this.desktopEnabled,
            messagePreview: this.messagePreview,
        }));
    }

    // Play notification sound using Web Audio API
    playSound(type = 'message') {
        if (!this.soundEnabled) return;
        try {
            if (!this.audioContext) {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }
            const ctx = this.audioContext;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);

            switch (type) {
                case 'message':
                    osc.frequency.setValueAtTime(800, ctx.currentTime);
                    osc.frequency.setValueAtTime(1000, ctx.currentTime + 0.1);
                    gain.gain.setValueAtTime(0.1, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.3);
                    break;
                case 'call':
                    osc.frequency.setValueAtTime(440, ctx.currentTime);
                    osc.frequency.setValueAtTime(660, ctx.currentTime + 0.3);
                    osc.frequency.setValueAtTime(440, ctx.currentTime + 0.6);
                    osc.frequency.setValueAtTime(660, ctx.currentTime + 0.9);
                    gain.gain.setValueAtTime(0.15, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.2);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 1.2);
                    break;
                case 'notification':
                    osc.frequency.setValueAtTime(587, ctx.currentTime);
                    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
                    gain.gain.setValueAtTime(0.08, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.4);
                    break;
                default:
                    osc.frequency.setValueAtTime(600, ctx.currentTime);
                    gain.gain.setValueAtTime(0.05, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.2);
            }
        } catch (e) {
            console.warn('Sound playback failed:', e);
        }
    }

    // Show desktop notification
    showDesktopNotification(title, body, options = {}) {
        if (!this.desktopEnabled || this.permission !== 'granted') return;
        if (document.hasFocus()) return; // Don't show if app is focused

        try {
            const notification = new Notification(title, {
                body: this.messagePreview ? body : 'New encrypted message',
                icon: '/favicon.ico',
                badge: '/logo192.png',
                tag: options.tag || 'cryptchat-notification',
                silent: true, // We handle our own sounds
                ...options,
            });

            notification.onclick = () => {
                window.focus();
                notification.close();
                if (options.onClick) options.onClick();
            };

            // Auto-close after 5 seconds
            setTimeout(() => notification.close(), 5000);
        } catch (e) {
            console.warn('Desktop notification failed:', e);
        }
    }

    // Combined: play sound + show notification
    notify(title, body, type = 'message', options = {}) {
        this.playSound(type);
        this.showDesktopNotification(title, body, options);
    }
}

// Singleton instance
const notificationManager = new NotificationManager();
export default notificationManager;
