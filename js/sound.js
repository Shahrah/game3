/* ============================================
   Sound Effects Engine (Web Audio API)
   No external files needed - all synthesized
   ============================================ */

class SoundEngine {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.volume = 0.5;
        this._initialized = false;
    }

    /** Lazily initialize AudioContext on first user gesture */
    _init() {
        if (this._initialized) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this._initialized = true;
        } catch (e) {
            this.enabled = false;
        }
    }

    /** Resume context if suspended (browser autoplay policy) */
    _resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    /** Create a gain node with the master volume */
    _gain(v = 1) {
        const gain = this.ctx.createGain();
        gain.gain.value = this.volume * v;
        gain.connect(this.ctx.destination);
        return gain;
    }

    /** Play an oscillator note */
    _playTone(freq, type, start, duration, vol = 1, fadeOut = true) {
        const osc = this.ctx.createOscillator();
        const gain = this._gain(vol);

        osc.type = type;
        osc.frequency.value = freq;
        osc.connect(gain);

        const t = this.ctx.currentTime + start;
        osc.start(t);

        if (fadeOut) {
            gain.gain.setValueAtTime(this.volume * vol, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
        }

        osc.stop(t + duration + 0.05);
    }

    /** Play noise burst (for percussive sounds) */
    _playNoise(start, duration, vol = 0.3) {
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.5;
        }

        const source = this.ctx.createBufferSource();
        source.buffer = buffer;

        const gain = this._gain(vol);
        const t = this.ctx.currentTime + start;

        gain.gain.setValueAtTime(this.volume * vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

        source.connect(gain);
        source.start(t);
        source.stop(t + duration + 0.01);
    }

    // =============================================
    // PUBLIC SOUND METHODS
    // =============================================

    /** Correct answer - bright ascending chime */
    correct() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(523.25, 'sine', 0, 0.15, 0.6);      // C5
            this._playTone(659.25, 'sine', 0.1, 0.15, 0.6);     // E5
            this._playTone(783.99, 'sine', 0.2, 0.25, 0.7);     // G5
            this._playTone(1046.50, 'sine', 0.3, 0.35, 0.5);    // C6
        } catch (e) {}
    }

    /** Wrong answer - descending buzz */
    wrong() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(311.13, 'square', 0, 0.15, 0.25);     // Eb4
            this._playTone(233.08, 'square', 0.12, 0.2, 0.2);    // Bb3
            this._playNoise(0, 0.15, 0.15);
        } catch (e) {}
    }

    /** Button click - soft tap */
    click() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(800, 'sine', 0, 0.06, 0.25);
            this._playTone(1200, 'sine', 0.02, 0.04, 0.15);
        } catch (e) {}
    }

    /** Button hover - very subtle tick */
    hover() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(1400, 'sine', 0, 0.03, 0.08);
        } catch (e) {}
    }

    /** Select answer - confirmation click */
    select() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(600, 'sine', 0, 0.08, 0.3);
            this._playTone(900, 'sine', 0.05, 0.06, 0.2);
        } catch (e) {}
    }

    /** Skip question - whoosh */
    skip() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            const osc = this.ctx.createOscillator();
            const gain = this._gain(0.2);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(600, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.2);
            osc.connect(gain);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.3);
        } catch (e) {}
    }

    /** Show hint - gentle reveal */
    hint() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(440, 'sine', 0, 0.12, 0.3);
            this._playTone(554.37, 'sine', 0.08, 0.12, 0.25);
            this._playTone(659.25, 'sine', 0.16, 0.15, 0.2);
        } catch (e) {}
    }

    /** Timer warning tick - urgent beep */
    timerTick() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(880, 'square', 0, 0.05, 0.15);
        } catch (e) {}
    }

    /** Timer critical - double beep */
    timerCritical() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(1000, 'square', 0, 0.06, 0.2);
            this._playTone(1000, 'square', 0.1, 0.06, 0.2);
        } catch (e) {}
    }

    /** Time up - alarm buzz */
    timeUp() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(350, 'sawtooth', 0, 0.12, 0.2);
            this._playTone(300, 'sawtooth', 0.15, 0.12, 0.2);
            this._playTone(250, 'sawtooth', 0.3, 0.2, 0.15);
        } catch (e) {}
    }

    /** Streak bonus - sparkle */
    streak() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(880, 'sine', 0, 0.08, 0.3);
            this._playTone(1108.73, 'sine', 0.06, 0.08, 0.3);
            this._playTone(1318.51, 'sine', 0.12, 0.08, 0.3);
            this._playTone(1760, 'sine', 0.18, 0.15, 0.25);
        } catch (e) {}
    }

    /** Level up - triumphant fanfare */
    levelUp() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(523.25, 'sine', 0, 0.2, 0.5);       // C5
            this._playTone(659.25, 'sine', 0.15, 0.2, 0.5);    // E5
            this._playTone(783.99, 'sine', 0.3, 0.2, 0.5);     // G5
            this._playTone(1046.50, 'sine', 0.45, 0.4, 0.6);   // C6
            this._playTone(1318.51, 'sine', 0.55, 0.5, 0.5);   // E6
            // Harmony
            this._playTone(783.99, 'triangle', 0.45, 0.55, 0.2);
            this._playTone(1046.50, 'triangle', 0.55, 0.55, 0.2);
        } catch (e) {}
    }

    /** Achievement unlocked - magical chime */
    achievement() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(587.33, 'sine', 0, 0.1, 0.4);       // D5
            this._playTone(739.99, 'sine', 0.08, 0.1, 0.4);    // F#5
            this._playTone(880, 'sine', 0.16, 0.1, 0.4);       // A5
            this._playTone(1174.66, 'sine', 0.24, 0.3, 0.5);   // D6
            // Shimmer
            this._playTone(1760, 'sine', 0.35, 0.3, 0.15);
            this._playTone(2093, 'sine', 0.4, 0.25, 0.1);
        } catch (e) {}
    }

    /** Game complete (good) - victory melody */
    victory() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            // Victory melody
            this._playTone(523.25, 'sine', 0, 0.18, 0.5);
            this._playTone(523.25, 'sine', 0.15, 0.1, 0.4);
            this._playTone(523.25, 'sine', 0.25, 0.1, 0.4);
            this._playTone(523.25, 'sine', 0.35, 0.3, 0.5);
            this._playTone(415.30, 'sine', 0.55, 0.25, 0.45);
            this._playTone(466.16, 'sine', 0.75, 0.25, 0.45);
            this._playTone(523.25, 'sine', 0.95, 0.15, 0.45);
            this._playTone(466.16, 'sine', 1.05, 0.1, 0.35);
            this._playTone(523.25, 'sine', 1.15, 0.5, 0.5);
            // Bass notes
            this._playTone(130.81, 'triangle', 0, 0.4, 0.15);
            this._playTone(174.61, 'triangle', 0.95, 0.6, 0.15);
        } catch (e) {}
    }

    /** Game complete (bad) - gentle consolation */
    consolation() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(392, 'sine', 0, 0.3, 0.3);
            this._playTone(349.23, 'sine', 0.25, 0.3, 0.25);
            this._playTone(329.63, 'sine', 0.5, 0.5, 0.2);
        } catch (e) {}
    }

    /** Screen transition - soft swoosh */
    transition() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            const osc = this.ctx.createOscillator();
            const gain = this._gain(0.12);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(300, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.12);
            osc.connect(gain);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.18);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.2);
        } catch (e) {}
    }

    /** Star earned - twinkle */
    star() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(1318.51, 'sine', 0, 0.08, 0.3);
            this._playTone(1567.98, 'sine', 0.06, 0.08, 0.25);
            this._playTone(2093, 'sine', 0.12, 0.15, 0.2);
        } catch (e) {}
    }

    /** XP gain - coin collect */
    xpGain() {
        if (!this.enabled) return;
        this._init();
        this._resume();
        try {
            this._playTone(1200, 'square', 0, 0.04, 0.15);
            this._playTone(1600, 'square', 0.04, 0.06, 0.12);
        } catch (e) {}
    }

    /** Toggle sound on/off */
    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }

    /** Set volume (0 to 1) */
    setVolume(v) {
        this.volume = Math.max(0, Math.min(1, v));
    }
}

// Global instance
const Sound = new SoundEngine();
