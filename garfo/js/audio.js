(function (GV) {
  'use strict';

  const NOTE_FREQ = {
    C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.50, G2: 98.00, Ab2: 103.83, A2: 110.00, Bb2: 116.54, B2: 123.47,
    C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.00, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51, G6: 1567.98
  };

  const TRACKS = {
    explore: {
      tempo: 132,
      leadWave: 'triangle',
      bassWave: 'sine',
      leadVol: 0.08,
      bassVol: 0.09,
      lead: [
        'E4', null, 'G4', 'B4', 'A4', null, 'G4', 'Fs4',
        'E4', null, 'B3', 'E4', 'G4', 'Fs4', 'E4', null,
        'C5', null, 'B4', 'A4', 'G4', null, 'Fs4', 'E4',
        'D4', 'Fs4', 'A4', 'G4', 'Fs4', null, 'D4', null
      ],
      bass: [
        'E2', null, 'E3', null, 'E2', null, 'E3', null,
        'E2', null, 'E3', null, 'G2', null, 'B2', null,
        'C2', null, 'C3', null, 'A2', null, 'A2', null,
        'D2', null, 'D3', null, 'B2', null, 'B2', null
      ]
    },
    fridge: {
      tempo: 108,
      leadWave: 'sine',
      bassWave: 'triangle',
      leadVol: 0.075,
      bassVol: 0.07,
      lead: [
        'A4', null, 'E5', null, 'D5', 'C5', 'B4', null,
        'G4', null, 'D5', null, 'C5', 'B4', 'A4', null,
        'F4', null, 'C5', 'E5', 'D5', null, 'A4', null,
        'E4', null, 'B4', 'D5', 'C5', null, null, null
      ],
      bass: [
        'A2', null, null, 'E3', 'A2', null, null, 'E3',
        'G2', null, null, 'D3', 'G2', null, null, 'D3',
        'F2', null, null, 'C3', 'F2', null, null, 'C3',
        'E2', null, null, 'B2', 'E2', null, 'E2', null
      ]
    },
    spice: {
      tempo: 146,
      leadWave: 'square',
      bassWave: 'sawtooth',
      leadVol: 0.055,
      bassVol: 0.06,
      lead: [
        'D4', 'F4', 'A4', 'Bb4', 'A4', 'G4', 'F4', 'E4',
        'D4', null, 'A4', null, 'G4', 'F4', 'E4', null,
        'Bb4', 'A4', 'G4', 'F4', 'E4', 'G4', 'Bb4', 'A4',
        'Cs5', null, 'A4', 'G4', 'F4', 'E4', 'D4', null
      ],
      bass: [
        'D2', 'D2', 'D3', 'D2', 'D2', 'D2', 'F2', 'A2',
        'D2', 'D2', 'D3', 'D2', 'C2', 'C2', 'C3', 'C2',
        'Bb2', 'Bb2', 'Bb2', 'Bb2', 'G2', 'G2', 'G2', 'G2',
        'A2', 'A2', 'A2', 'A2', 'A2', null, 'A2', null
      ]
    },
    boss1: {
      tempo: 162,
      leadWave: 'sawtooth',
      bassWave: 'square',
      leadVol: 0.065,
      bassVol: 0.075,
      lead: [
        'E4', 'E4', 'G4', 'A4', 'Bb4', 'A4', 'G4', 'E4',
        'D4', 'D4', 'F4', 'G4', 'A4', null, 'G4', 'F4',
        'E4', 'G4', 'B4', 'C5', 'B4', 'A4', 'G4', 'Fs4',
        'G4', 'A4', 'B4', 'E5', 'Ds5' in NOTE_FREQ ? 'Ds5' : 'Eb5', null, 'B4', null
      ],
      bass: [
        'E2', 'E2', 'E3', 'E2', 'E2', 'E2', 'G2', 'A2',
        'D2', 'D2', 'D3', 'D2', 'D2', 'D2', 'F2', 'G2',
        'C2', 'C2', 'C3', 'C2', 'A2', 'A2', 'A2', 'A2',
        'B2', 'B2', 'B2', 'B2', 'B2', 'B2', 'B2', 'B2'
      ]
    },
    boss2: {
      tempo: 194,
      leadWave: 'sawtooth',
      bassWave: 'sawtooth',
      leadVol: 0.072,
      bassVol: 0.08,
      lead: [
        'E5', 'E5', 'G5', 'Fs5', 'E5', 'D5', 'C5', 'B4',
        'C5', 'D5', 'E5', 'G5', 'A5', 'G5', 'Fs5', 'E5',
        'B4', 'C5', 'D5', 'E5', 'F5', 'E5', 'D5', 'C5',
        'B4', 'Eb5', 'Fs5', 'B5', 'A5', 'G5', 'Fs5', 'Eb5'
      ],
      bass: [
        'E2', 'E3', 'E2', 'E3', 'E2', 'E3', 'G2', 'A2',
        'C2', 'C3', 'C2', 'C3', 'D2', 'D3', 'D2', 'D3',
        'F2', 'F3', 'F2', 'F3', 'D2', 'D3', 'C2', 'C3',
        'B2', 'B2', 'B3', 'B2', 'B2', 'B2', 'B3', 'B2'
      ]
    },
    victory: {
      tempo: 140,
      leadWave: 'triangle',
      bassWave: 'sine',
      leadVol: 0.09,
      bassVol: 0.08,
      lead: [
        'C5', 'E5', 'G5', null, 'C6', null, 'G5', 'E5',
        'F5', 'A5', 'C6', null, 'A5', null, 'G5', null,
        'E5', 'G5', 'B5', null, 'D6', null, 'C6', 'B5',
        'C6', null, 'G5', 'E5', 'C6', null, null, null
      ],
      bass: [
        'C3', null, 'G2', null, 'C3', null, 'G2', null,
        'F2', null, 'C3', null, 'F2', null, 'G2', null,
        'E2', null, 'B2', null, 'G2', null, 'G2', null,
        'C3', null, 'G2', null, 'C3', null, null, null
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
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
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
      if (this.ctx) {
        this.nextStepTime = this.ctx.currentTime + 0.05;
      }
    }

    _tickMusic() {
      if (!this.ctx || this.ctx.state !== 'running' || !this.currentTrack || this.muted) return;
      const track = TRACKS[this.currentTrack];
      if (!track) return;

      const stepDur = (60 / track.tempo) / 2; // eighth notes
      const lookAhead = 0.14;
      if (this.nextStepTime < this.ctx.currentTime - 0.2) {
        this.nextStepTime = this.ctx.currentTime + 0.03;
      }

      while (this.nextStepTime < this.ctx.currentTime + lookAhead) {
        const idx = this.stepIndex % track.lead.length;
        const leadNote = track.lead[idx];
        const bassNote = track.bass[idx];
        const t = this.nextStepTime;

        if (leadNote && NOTE_FREQ[leadNote]) {
          this._playToneAt(NOTE_FREQ[leadNote], track.leadWave, t, stepDur * 0.85, track.leadVol, 0.01);
        }
        if (bassNote && NOTE_FREQ[bassNote]) {
          this._playToneAt(NOTE_FREQ[bassNote], track.bassWave, t, stepDur * 0.9, track.bassVol, 0.008);
        }
        // subtle kick/hat on boss tracks
        if (this.currentTrack === 'boss1' || this.currentTrack === 'boss2') {
          if (idx % 4 === 0) {
            this._playDrumAt(t, 120, 38, 0.09, 0.09);
          } else if (idx % 2 === 1) {
            this._playNoiseAt(t, 0.035, 0.025, 5500);
          }
        }

        this.nextStepTime += stepDur;
        this.stepIndex++;
      }
    }

    _playToneAt(freq, wave, startTime, dur, vol, attack) {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, startTime);
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(vol, startTime + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.02);
    }

    _playDrumAt(startTime, f0, f1, dur, vol) {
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

    _playNoiseAt(startTime, dur, vol, filterFreq) {
      if (!this.ctx || !this.master || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq || 2200, startTime);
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
          this._sweep(220, 520, 0.13, 'triangle', 0.14);
          break;
        case 'doubleJump':
          this._sweep(380, 880, 0.14, 'triangle', 0.15);
          this._sweep(540, 1180, 0.12, 'sine', 0.10, 0.04);
          break;
        case 'dash':
          this._sweep(760, 180, 0.16, 'sawtooth', 0.11);
          this._playNoiseAt(t, 0.13, 0.11, 2600);
          break;
        case 'slash':
          this._sweep(980, 290, 0.09, 'sawtooth', 0.09);
          this._playNoiseAt(t, 0.07, 0.08, 4200);
          break;
        case 'hit':
          this._sweep(210, 75, 0.09, 'square', 0.16);
          this._playNoiseAt(t, 0.07, 0.11, 1400);
          break;
        case 'deflect':
          this._sweep(1120, 1860, 0.11, 'triangle', 0.16);
          this._sweep(1480, 2240, 0.09, 'sine', 0.10, 0.02);
          break;
        case 'hurt':
          this._sweep(260, 85, 0.22, 'sawtooth', 0.20);
          this._playNoiseAt(t, 0.18, 0.14, 900);
          break;
        case 'heal':
          this._sweep(523, 659, 0.12, 'triangle', 0.13, 0);
          this._sweep(659, 784, 0.14, 'triangle', 0.13, 0.09);
          this._sweep(784, 1046, 0.20, 'triangle', 0.14, 0.18);
          break;
        case 'powerup':
          ['C4', 'E4', 'G4', 'C5', 'E5', 'G5'].forEach((n, i) => {
            this._playToneAt(NOTE_FREQ[n], 'triangle', t + i * 0.07, 0.24, 0.15, 0.01);
          });
          break;
        case 'webBreak':
          this._playNoiseAt(t, 0.16, 0.15, 1800);
          this._sweep(320, 140, 0.15, 'square', 0.12);
          break;
        case 'bossSmall':
          this._sweep(640, 280, 0.10, 'square', 0.10);
          break;
        case 'bossBig':
          this._sweep(260, 75, 0.26, 'sawtooth', 0.18);
          this._playNoiseAt(t, 0.18, 0.10, 800);
          break;
        case 'hadoukenCharge':
          this._sweep(110, 390, 0.65, 'sawtooth', 0.13);
          this._sweep(165, 580, 0.65, 'triangle', 0.09);
          this._playNoiseAt(t, 0.55, 0.06, 950);
          break;
        case 'hadoukenFire':
          this._sweep(480, 62, 0.55, 'sawtooth', 0.24);
          this._sweep(310, 48, 0.55, 'square', 0.18);
          this._playNoiseAt(t, 0.48, 0.22, 1200);
          break;
        case 'webShoot':
          // Spider-Man "thwip!"
          this._sweep(1200, 340, 0.11, 'triangle', 0.13);
          this._playNoiseAt(t, 0.09, 0.11, 5200);
          break;
        case 'webTrap':
          this._sweep(420, 160, 0.18, 'sine', 0.15);
          this._playNoiseAt(t, 0.12, 0.10, 2600);
          break;
        case 'bananaThrow':
          this._sweep(360, 720, 0.12, 'triangle', 0.13);
          this._sweep(720, 320, 0.12, 'triangle', 0.11, 0.08);
          break;
        case 'bananaSlam':
          this._sweep(190, 45, 0.28, 'sawtooth', 0.22);
          this._playNoiseAt(t, 0.22, 0.18, 700);
          break;
        case 'phase2':
          this._sweep(120, 640, 0.45, 'sawtooth', 0.20, 0);
          this._sweep(90, 40, 0.55, 'square', 0.22, 0.35);
          this._playNoiseAt(t + 0.32, 0.5, 0.20, 1100);
          break;
        case 'bossDie':
          for (let i = 0; i < 6; i++) {
            this._sweep(320 - i * 30, 55, 0.25, 'sawtooth', 0.18, i * 0.14);
            this._playNoiseAt(t + i * 0.14, 0.22, 0.15, 1100 + i * 250);
          }
          break;
        case 'bananaGet':
          ['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => {
            this._playToneAt(NOTE_FREQ[n], 'triangle', t + i * 0.085, 0.34, 0.17, 0.01);
          });
          break;
      }
    }
  }

  GV.Audio = new SoundEngine();
})(window.GV = window.GV || {});
