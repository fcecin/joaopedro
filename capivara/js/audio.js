(function (CV) {
  'use strict';

  const NOTE_FREQ = {
    C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.50, G2: 98.00, Ab2: 103.83, A2: 110.00, Bb2: 116.54, B2: 123.47,
    C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.00, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51, G6: 1567.98
  };

  const TRACKS = {
    forest: {
      tempo: 128,
      leadWave: 'triangle',
      bassWave: 'sine',
      leadVol: 0.08,
      bassVol: 0.09,
      lead: [
        'G4', null, 'B4', 'D5', 'C5', null, 'B4', 'A4',
        'G4', null, 'D4', 'G4', 'A4', 'B4', 'G4', null,
        'E5', null, 'D5', 'C5', 'B4', null, 'A4', 'G4',
        'A4', 'B4', 'C5', 'B4', 'A4', null, 'D4', null
      ],
      bass: [
        'G2', null, 'G3', null, 'G2', null, 'G3', null,
        'G2', null, 'D3', null, 'E2', null, 'G2', null,
        'C2', null, 'C3', null, 'G2', null, 'E2', null,
        'D2', null, 'D3', null, 'D2', null, 'D2', null
      ]
    },
    chess: {
      tempo: 138,
      leadWave: 'square',
      bassWave: 'triangle',
      leadVol: 0.05,
      bassVol: 0.075,
      lead: [
        'A4', 'C5', 'E5', null, 'Eb5', 'E5', 'C5', 'A4',
        'G4', 'B4', 'D5', null, 'C5', 'B4', 'A4', null,
        'F4', 'A4', 'C5', 'E5', 'D5', 'C5', 'B4', 'A4',
        'Ab4', 'B4', 'E5', null, 'E5', 'D5', 'B4', null
      ],
      bass: [
        'A2', null, 'E3', null, 'A2', null, 'E3', null,
        'G2', null, 'D3', null, 'G2', null, 'D3', null,
        'F2', null, 'C3', null, 'D2', null, 'A2', null,
        'E2', null, 'B2', null, 'E2', null, 'E2', null
      ]
    },
    boss1: {
      tempo: 158,
      leadWave: 'sawtooth',
      bassWave: 'square',
      leadVol: 0.062,
      bassVol: 0.072,
      lead: [
        'D4', 'D4', 'F4', 'G4', 'Ab4', 'G4', 'F4', 'D4',
        'C4', 'C4', 'Eb4', 'F4', 'G4', null, 'F4', 'Eb4',
        'D4', 'F4', 'A4', 'Bb4', 'A4', 'G4', 'F4', 'E4',
        'F4', 'G4', 'A4', 'D5', 'Cs5', null, 'A4', null
      ],
      bass: [
        'D2', 'D2', 'D3', 'D2', 'D2', 'D2', 'F2', 'G2',
        'C2', 'C2', 'C3', 'C2', 'C2', 'C2', 'Eb2', 'F2',
        'Bb2', 'Bb2', 'Bb2', 'Bb2', 'G2', 'G2', 'G2', 'G2',
        'A2', 'A2', 'A2', 'A2', 'A2', 'A2', 'A2', 'A2'
      ]
    },
    boss2: {
      tempo: 196,
      leadWave: 'sawtooth',
      bassWave: 'sawtooth',
      leadVol: 0.068,
      bassVol: 0.075,
      lead: [
        'A4', 'Bb4', 'A4', 'G4', 'F4', 'G4', 'A4', 'D5',
        'C5', 'Bb4', 'A4', 'G4', 'A4', 'G4', 'F4', 'E4',
        'D5', 'C5', 'Bb4', 'A4', 'G4', 'F4', 'E4', 'D4',
        'Cs5', 'E5', 'G5', 'F5', 'E5', 'D5', 'Cs5', 'A4'
      ],
      bass: [
        'D2', 'D3', 'D2', 'D3', 'D2', 'D3', 'F2', 'G2',
        'C2', 'C3', 'C2', 'C3', 'Bb2', 'Bb2', 'G2', 'A2',
        'Bb2', 'Bb2', 'G2', 'G2', 'F2', 'F2', 'E2', 'E2',
        'A2', 'A3', 'A2', 'A3', 'A2', 'A2', 'A3', 'A2'
      ]
    },
    boss3: {
      tempo: 212,
      leadWave: 'square',
      bassWave: 'sawtooth',
      leadVol: 0.068,
      bassVol: 0.08,
      lead: [
        'E5', 'G5', 'Fs5', 'E5', 'B5', 'A5', 'G5', 'Fs5',
        'E5', 'D5', 'C5', 'B4', 'C5', 'D5', 'E5', 'G5',
        'A5', 'G5', 'Fs5', 'E5', 'D5', 'C5', 'B4', 'A4',
        'B4', 'Eb5', 'Fs5', 'B5', 'A5', 'G5', 'Fs5', 'Eb5'
      ],
      bass: [
        'E2', 'E3', 'E2', 'E3', 'G2', 'A2', 'B2', 'G2',
        'C2', 'C3', 'C2', 'C3', 'D2', 'D3', 'E2', 'G2',
        'A2', 'A3', 'G2', 'G3', 'F2', 'F3', 'E2', 'E3',
        'B2', 'B3', 'B2', 'B3', 'B2', 'B2', 'B3', 'B2'
      ]
    },
    victory: {
      tempo: 142,
      leadWave: 'triangle',
      bassWave: 'sine',
      leadVol: 0.09,
      bassVol: 0.08,
      lead: [
        'G4', 'B4', 'D5', null, 'G5', null, 'D5', 'B4',
        'C5', 'E5', 'G5', null, 'E5', null, 'D5', null,
        'B4', 'D5', 'G5', null, 'A5', null, 'G5', 'Fs5',
        'G5', null, 'D5', 'B4', 'G5', null, null, null
      ],
      bass: [
        'G2', null, 'D3', null, 'G2', null, 'D3', null,
        'C2', null, 'G2', null, 'C2', null, 'D2', null,
        'G2', null, 'D3', null, 'D2', null, 'D2', null,
        'G2', null, 'D3', null, 'G2', null, null, null
      ]
    }
  };

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.currentTrack = null;
      this.stepIndex = 0;
      this.nextStepTime = 0;
      this.timerId = null;
      this.noiseBuffer = null;
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.72;
        this.master.connect(this.ctx.destination);
        this._buildNoiseBuffer();
        if (!this.timerId) {
          this.timerId = setInterval(() => this._tickMusic(), 45);
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    _buildNoiseBuffer() {
      if (!this.ctx) return;
      const len = this.ctx.sampleRate * 0.6;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
      }
      return this.muted;
    }

    setTrack(name) {
      if (this.currentTrack === name) return;
      this.currentTrack = name;
      this.stepIndex = 0;
      if (this.ctx) this.nextStepTime = this.ctx.currentTime + 0.05;
    }

    _tickMusic() {
      if (!this.ctx || this.ctx.state !== 'running' || !this.currentTrack || this.muted) return;
      const track = TRACKS[this.currentTrack];
      if (!track) return;

      const stepDur = (60 / track.tempo) / 2;
      if (this.nextStepTime < this.ctx.currentTime - 0.2) {
        this.nextStepTime = this.ctx.currentTime + 0.03;
      }

      while (this.nextStepTime < this.ctx.currentTime + 0.14) {
        const idx = this.stepIndex % track.lead.length;
        const t = this.nextStepTime;
        const ln = track.lead[idx];
        const bn = track.bass[idx];

        if (ln && NOTE_FREQ[ln]) this._tone(NOTE_FREQ[ln], track.leadWave, t, stepDur * 0.84, track.leadVol);
        if (bn && NOTE_FREQ[bn]) this._tone(NOTE_FREQ[bn], track.bassWave, t, stepDur * 0.9, track.bassVol);
        if (this.currentTrack.startsWith('boss')) {
          if (idx % 4 === 0) this._drum(t, 130, 38, 0.09, 0.09);
          else if (idx % 2 === 1) this._noise(t, 0.032, 0.024, 5200);
        }

        this.nextStepTime += stepDur;
        this.stepIndex++;
      }
    }

    _tone(freq, wave, startTime, dur, vol) {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, startTime);
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(vol, startTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.02);
    }

    _drum(startTime, f0, f1, dur, vol) {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), startTime + dur);
      g.gain.setValueAtTime(vol, startTime);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.02);
    }

    _noise(startTime, dur, vol, freq) {
      if (!this.ctx || !this.master || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq || 2000, startTime);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, startTime);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(startTime);
      src.stop(startTime + dur + 0.02);
    }

    _sweep(f0, f1, dur, wave, vol, delay) {
      if (!this.ctx || !this.master || this.muted) return;
      const t = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = wave || 'square';
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    sfx(type) {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      const t = this.ctx.currentTime;
      switch (type) {
        case 'jump':
          this._sweep(240, 540, 0.12, 'triangle', 0.14);
          break;
        case 'wallGrab':
          this._noise(t, 0.05, 0.08, 1600);
          break;
        case 'wallJump':
          this._sweep(320, 740, 0.13, 'triangle', 0.15);
          break;
        case 'dodge':
          this._sweep(680, 210, 0.14, 'sine', 0.12);
          this._noise(t, 0.12, 0.10, 3200);
          break;
        case 'perfectDodge':
          this._sweep(880, 1760, 0.12, 'triangle', 0.18);
          this._sweep(1320, 2400, 0.14, 'sine', 0.13, 0.04);
          break;
        case 'slash':
          this._sweep(720, 260, 0.08, 'sawtooth', 0.09);
          this._noise(t, 0.06, 0.07, 3600);
          break;
        case 'hit':
          this._sweep(220, 80, 0.09, 'square', 0.16);
          this._noise(t, 0.06, 0.10, 1400);
          break;
        case 'hurt':
          this._sweep(250, 78, 0.22, 'sawtooth', 0.20);
          this._noise(t, 0.16, 0.14, 900);
          break;
        case 'heal':
          this._sweep(523, 659, 0.12, 'triangle', 0.13, 0);
          this._sweep(659, 784, 0.14, 'triangle', 0.13, 0.09);
          this._sweep(784, 1046, 0.18, 'triangle', 0.14, 0.18);
          break;
        case 'powerup':
          ['G4', 'B4', 'D5', 'G5', 'B5'].forEach((n, i) => {
            this._tone(NOTE_FREQ[n], 'triangle', t + i * 0.08, 0.25, 0.15);
          });
          break;
        case 'stomp':
          this._sweep(160, 42, 0.24, 'sawtooth', 0.22);
          this._noise(t, 0.18, 0.18, 650);
          break;
        case 'karate':
          this._sweep(540, 180, 0.11, 'square', 0.15);
          this._noise(t, 0.08, 0.14, 2900);
          break;
        case 'missile':
          this._sweep(280, 620, 0.24, 'sawtooth', 0.14);
          this._noise(t, 0.22, 0.14, 1900);
          break;
        case 'explosion':
          this._sweep(150, 36, 0.34, 'sawtooth', 0.22);
          this._noise(t, 0.30, 0.22, 750);
          break;
        case 'knee':
          this._sweep(420, 920, 0.14, 'sawtooth', 0.15);
          this._noise(t, 0.10, 0.14, 2400);
          break;
        case 'punch':
          this._sweep(360, 110, 0.10, 'square', 0.15);
          this._noise(t, 0.08, 0.13, 2200);
          break;
        case 'clothWhip':
          this._sweep(1300, 320, 0.09, 'sawtooth', 0.13);
          this._noise(t, 0.08, 0.18, 4800);
          break;
        case 'pillow':
          this._sweep(190, 68, 0.20, 'triangle', 0.20);
          this._noise(t, 0.16, 0.16, 1100);
          break;
        case 'kick':
          this._sweep(480, 120, 0.16, 'sawtooth', 0.18);
          this._noise(t, 0.13, 0.16, 2600);
          break;
        case 'webShoot':
          this._sweep(1240, 360, 0.11, 'triangle', 0.13);
          this._noise(t, 0.08, 0.11, 5400);
          break;
        case 'webTrap':
          this._sweep(420, 160, 0.18, 'sine', 0.15);
          break;
        case 'webBreak':
          this._noise(t, 0.14, 0.14, 1800);
          break;
        case 'phase':
          this._sweep(110, 620, 0.42, 'sawtooth', 0.20, 0);
          this._sweep(95, 42, 0.52, 'square', 0.22, 0.34);
          this._noise(t + 0.30, 0.45, 0.20, 1200);
          break;
        case 'bossDie':
          for (let i = 0; i < 6; i++) {
            this._sweep(300 - i * 28, 48, 0.25, 'sawtooth', 0.18, i * 0.14);
            this._noise(t + i * 0.14, 0.22, 0.16, 1000 + i * 240);
          }
          break;
        case 'victory':
          ['G4', 'B4', 'D5', 'G5', 'D5', 'G5', 'B5', 'D6'].forEach((n, i) => {
            this._tone(NOTE_FREQ[n], 'triangle', t + i * 0.085, 0.32, 0.16);
          });
          break;
      }
    }
  }

  CV.Audio = new SoundEngine();
})(window.CV = window.CV || {});
