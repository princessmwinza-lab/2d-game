/**
 * Web Audio API synthesizer for retro-arcade sound effects.
 * Avoids heavy .mp3 downloads and works entirely client-side.
 */

class GameAudio {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private musicInterval: any = null;
  private isMusicPlaying: boolean = false;
  private musicTempo: number = 130; // BPM
  private musicStep: number = 0;

  constructor() {
    this.isMuted = localStorage.getItem('game_muted') === 'true';
  }

  initCtx() {
    if (!this.ctx) {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AudioContextClass();
      } catch (e) {
        console.error('Web Audio API is not supported in this browser', e);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch((err) => console.log('AudioContext resume failed:', err));
    }
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
    localStorage.setItem('game_muted', String(muted));
    if (muted) {
      this.stopMusic();
    } else if (this.isMusicPlaying) {
      this.startMusic();
    }
  }

  toggleMute() {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  getMuted() {
    return this.isMuted;
  }

  private createNoiseBuffer() {
    if (!this.ctx) return null;
    const bufferSize = this.ctx.sampleRate * 0.4; // 0.4 seconds of noise
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  playLaser() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const time = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(700, time);
      osc.frequency.exponentialRampToValueAtTime(80, time + 0.12);

      gain.gain.setValueAtTime(0.08, time);
      gain.gain.linearRampToValueAtTime(0.001, time + 0.12);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.12);
    } catch (e) {
      // Ignore audio error
    }
  }

  playEnemyLaser() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const time = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(350, time);
      osc.frequency.exponentialRampToValueAtTime(120, time + 0.18);

      gain.gain.setValueAtTime(0.04, time);
      gain.gain.linearRampToValueAtTime(0.001, time + 0.18);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.18);
    } catch (e) {
      // Ignore
    }
  }

  playExplosion(isBoss: boolean = false) {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const time = this.ctx.currentTime;
      const noiseBuffer = this.createNoiseBuffer();

      // Noise source
      if (noiseBuffer) {
        const noiseSource = this.ctx.createBufferSource();
        noiseSource.buffer = noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isBoss ? 400 : 800, time);
        filter.frequency.exponentialRampToValueAtTime(30, time + (isBoss ? 0.6 : 0.25));

        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(isBoss ? 0.35 : 0.18, time);
        gainNode.gain.exponentialRampToValueAtTime(0.001, time + (isBoss ? 0.6 : 0.25));

        noiseSource.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        noiseSource.start(time);
        noiseSource.stop(time + (isBoss ? 0.6 : 0.25));
      }

      // Add bass rumble
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();

      bassOsc.type = 'sawtooth';
      bassOsc.frequency.setValueAtTime(isBoss ? 150 : 200, time);
      bassOsc.frequency.linearRampToValueAtTime(10, time + (isBoss ? 0.8 : 0.3));

      bassGain.gain.setValueAtTime(isBoss ? 0.25 : 0.12, time);
      bassGain.gain.exponentialRampToValueAtTime(0.001, time + (isBoss ? 0.8 : 0.3));

      bassOsc.connect(bassGain);
      bassGain.connect(this.ctx.destination);

      bassOsc.start(time);
      bassOsc.stop(time + (isBoss ? 0.8 : 0.3));
    } catch (e) {
      // Ignore
    }
  }

  playHit() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const time = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, time);
      osc.frequency.setValueAtTime(40, time + 0.08);

      gain.gain.setValueAtTime(0.12, time);
      gain.gain.linearRampToValueAtTime(0.001, time + 0.1);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.1);
    } catch (e) {
      // Ignore
    }
  }

  playPowerup() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const time = this.ctx.currentTime;
      const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
      
      notes.forEach((freq, index) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, time + index * 0.08);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, time + index * 0.08 + 0.15);

        gain.gain.setValueAtTime(0.0, time + index * 0.08);
        gain.gain.linearRampToValueAtTime(0.05, time + index * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, time + index * 0.08 + 0.15);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(time + index * 0.08);
        osc.stop(time + index * 0.08 + 0.15);
      });
    } catch (e) {
      // Ignore
    }
  }

  playHeal() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const time = this.ctx.currentTime;
      const notes = [349.23, 523.25, 698.46]; // F4, C5, F5
      
      notes.forEach((freq, index) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, time + index * 0.1);

        gain.gain.setValueAtTime(0.0, time + index * 0.1);
        gain.gain.linearRampToValueAtTime(0.08, time + index * 0.1 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, time + index * 0.1 + 0.2);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(time + index * 0.1);
        osc.stop(time + index * 0.1 + 0.2);
      });
    } catch (e) {
      // Ignore
    }
  }

  playGameOver() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const time = this.ctx.currentTime;
      const notes = [392.00, 349.23, 311.13, 246.94]; // G4, F4, Eb4, B3
      
      notes.forEach((freq, index) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, time + index * 0.25);
        osc.frequency.linearRampToValueAtTime(freq - 30, time + index * 0.25 + 0.24);

        gain.gain.setValueAtTime(0.0, time + index * 0.25);
        gain.gain.linearRampToValueAtTime(0.08, time + index * 0.25 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, time + index * 0.25 + 0.24);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(time + index * 0.25);
        osc.stop(time + index * 0.25 + 0.24);
      });
    } catch (e) {
      // Ignore
    }
  }

  playLevelUp() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const time = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      
      notes.forEach((freq, index) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, time + index * 0.07);

        gain.gain.setValueAtTime(0.0, time + index * 0.07);
        gain.gain.linearRampToValueAtTime(0.12, time + index * 0.07 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, time + index * 0.07 + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(time + index * 0.07);
        osc.stop(time + index * 0.07 + 0.25);
      });
    } catch (e) {
      // Ignore
    }
  }

  // A ultra-lightweight retro synthesizer sequence that loops during play
  startMusic() {
    this.isMusicPlaying = true;
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    this.stopMusic();

    const noteLength = 60 / this.musicTempo / 2; // eighth notes
    this.musicStep = 0;

    const playStep = () => {
      if (!this.ctx || this.isMuted) return;

      const time = this.ctx.currentTime;
      
      // Simple bass pattern: synthwave-style driving eighth-notes
      // Sequence over 16 steps
      const pattern = [
        110.00, 110.00, 110.00, 110.00, // A2
        130.81, 130.81, 130.81, 130.81, // C3
        98.00, 98.00, 98.00, 98.00,     // G2
        146.83, 146.83, 146.83, 146.83, // D3
      ];

      const currentFreq = pattern[this.musicStep % pattern.length];

      try {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gainNode = this.ctx.createGain();

        // Let's vary the accent on beat 0 and 8
        const isAccent = this.musicStep % 4 === 0;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(currentFreq, time);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isAccent ? 350 : 200, time);
        filter.Q.setValueAtTime(2, time);

        gainNode.gain.setValueAtTime(0.0, time);
        gainNode.gain.linearRampToValueAtTime(isAccent ? 0.045 : 0.025, time + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.001, time + noteLength * 0.95);

        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start(time);
        osc.stop(time + noteLength * 0.95);
      } catch (e) {
        // Ignore
      }

      this.musicStep = (this.musicStep + 1) % 16;
    };

    const intervalTime = (60 / this.musicTempo / 2) * 1000;
    this.musicInterval = setInterval(playStep, intervalTime);
  }

  stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const gameAudio = new GameAudio();
