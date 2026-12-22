(function (DH) {
  'use strict';

  const NOTE_FREQ = {
    C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.50, G2: 98.00, Ab2: 103.83, A2: 110.00, Bb2: 116.54, B2: 123.47,
    C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.00, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51, G6: 1567.98
  };

  const TRACKS = {
    fase1: {
      tempo: 132,
      leadWave: 'triangle',
      bassWave: 'sine',
      leadVol: 0.08,
      bassVol: 0.09,
      lead: [
        'C5', null, 'E5', 'G5', 'A5', null, 'G5', 'E5',
        'D5', null, 'E5', 'C5', 'G4', null, 'A4', null,
        'C5', null, 'D5', 'E5', 'G5', null, 'E5', 'D5',
        'C5', 'D5', 'E5', 'D5', 'C5', null, null, null
      ],
      bass: [
        'C3', null, 'G3', null, 'A2', null, 'E3', null,
        'F2', null, 'C3', null, 'G2', null, 'D3', null,
        'C3', null, 'G3', null, 'E2', null, 'B2', null,
        'F2', null, 'G2', null, 'C3', null, 'G2', null
      ]
    },
    fase2: {
      tempo: 146,
      leadWave: 'square',
      bassWave: 'triangle',
      leadVol: 0.048,
      bassVol: 0.08,
      lead: [
        'D5', 'F5', 'A5', null, 'G5', 'F5', 'E5', 'D5',
        'C5', 'E5', 'G5', null, 'F5', 'E5', 'D5', null,
        'Bb4', 'D5', 'F5', 'A5', 'G5', 'F5', 'E5', 'D5',
        'A4', 'Cs5', 'E5', null, 'G5', 'F5', 'E5', null
      ],
      bass: [
        'D2', null, 'A2', null, 'D2', null, 'A2', null,
        'C2', null, 'G2', null, 'C2', null, 'G2', null,
        'Bb2', null, 'F2', null, 'G2', null, 'D3', null,
        'A2', null, 'E3', null, 'A2', null, 'A2', null
      ]
    },
    fase3: {
      tempo: 158,
      leadWave: 'sawtooth',
      bassWave: 'square',
      leadVol: 0.045,
      bassVol: 0.065,
      lead: [
        'E5', null, 'G5', 'B5', 'A5', 'G5', 'Fs5', 'E5',
        'D5', null, 'Fs5', 'A5', 'G5', 'Fs5', 'E5', null,
        'C5', 'E5', 'G5', 'B5', 'A5', 'G5', 'Fs5', 'E5',
        'B4', 'Eb5', 'Fs5', 'B5', 'A5', null, 'Fs5', null
      ],
      bass: [
        'E2', 'E2', 'B2', null, 'E2', 'E2', 'G2', 'A2',
        'D2', 'D2', 'A2', null, 'D2', 'D2', 'Fs2', 'G2',
        'C2', 'C2', 'G2', null, 'A2', 'A2', 'E3', null,
        'B2', 'B2', 'Fs2', null, 'B2', null, 'B2', null
      ]
    },
    boss1: {
      tempo: 148,
      leadWave: 'sawtooth',
      bassWave: 'square',
      leadVol: 0.056,
      bassVol: 0.075,
      lead: [
        'D4', null, 'F4', 'G4', 'Ab4', null, 'G4', 'F4',
        'D4', 'C4', 'D4', null, 'F4', null, 'D4', null,
        'G4', null, 'Bb4', 'C5', 'Bb4', null, 'A4', 'G4',
        'F4', 'G4', 'A4', 'D5', 'Cs5', null, 'A4', null
      ],
      bass: [
        'D2', null, 'D2', 'D3', 'D2', null, 'F2', 'G2',
        'D2', null, 'C2', 'D2', 'D2', null, 'A2', null,
        'G2', null, 'G2', 'D3', 'G2', null, 'F2', 'E2',
        'A2', 'A2', 'A2', null, 'A2', null, 'A2', null
      ]
    },
    boss2: {
      tempo: 186,
      leadWave: 'sawtooth',
      bassWave: 'sawtooth',
      leadVol: 0.062,
      bassVol: 0.076,
      lead: [
        'D5', 'C5', 'Bb4', 'A4', 'G4', 'A4', 'Bb4', 'D5',
        'C5', 'Bb4', 'A4', 'G4', 'F4', 'G4', 'A4', 'C5',
        'Bb4', 'A4', 'G4', 'F4', 'E4', 'F4', 'G4', 'Bb4',
        'A4', 'Cs5', 'E5', 'G5', 'F5', 'E5', 'Cs5', 'A4'
      ],
      bass: [
        'D2', 'D3', 'D2', 'D3', 'D2', 'D3', 'F2', 'G2',
        'C2', 'C3', 'C2', 'C3', 'C2', 'C3', 'G2', 'A2',
        'Bb2', 'Bb2', 'G2', 'G2', 'F2', 'F2', 'E2', 'E2',
        'A2', 'A3', 'A2', 'A3', 'A2', 'A2', 'A3', 'A2'
      ]
    },
    boss3: {
      tempo: 204,
      leadWave: 'square',
      bassWave: 'sawtooth',
      leadVol: 0.058,
      bassVol: 0.075,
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
    sophie: {
      tempo: 150,
      leadWave: 'sine',
      bassWave: 'triangle',
      leadVol: 0.095,
      bassVol: 0.075,
      lead: [
        'E5', 'G5', 'C6', null, 'B5', 'A5', 'G5', null,
        'A5', 'C6', 'B5', 'G5', 'E5', null, 'D5', null,
        'E5', 'G5', 'A5', 'C6', 'D6', 'C6', 'B5', 'A5',
        'G5', 'E5', 'D5', 'E5', 'C5', null, null, null
      ],
      bass: [
        'C3', null, 'G3', null, 'A3', null, 'E3', null,
        'F3', null, 'G3', null, 'C3', null, 'G2', null,
        'C3', null, 'F3', null, 'G3', null, 'A3', null,
        'F3', null, 'G3', null, 'C3', null, 'G3', null
      ]
    },
    victory: {
      tempo: 144,
      leadWave: 'triangle',
      bassWave: 'sine',
      leadVol: 0.09,
      bassVol: 0.08,
      lead: [
        'C5', 'E5', 'G5', null, 'C6', null, 'G5', 'E5',
        'F5', 'A5', 'C6', null, 'A5', null, 'G5', null,
        'E5', 'G5', 'C6', null, 'D6', null, 'C6', 'B5',
        'C6', null, 'G5', 'E5', 'C6', null, null, null
      ],
      bass: [
        'C3', null, 'G3', null, 'C3', null, 'G3', null,
        'F3', null, 'C3', null, 'G3', null, 'D3', null,
        'E3', null, 'C3', null, 'F3', null, 'G3', null,
        'C3', null, 'G3', null, 'C3', null, null, null
      ]
    }
  };

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.trackName = null;
      this.step = 0;
      this.timer = null;
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.muted) this._stopLoop();
      else if (this.trackName) this._startLoop();
      return this.muted;
    }

    setTrack(name) {
      if (this.trackName === name) return;
      this.trackName = name;
      this.step = 0;
      this._stopLoop();
      if (!this.muted && name && TRACKS[name]) {
        this._startLoop();
      }
    }

    _stopLoop() {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    }

    _startLoop() {
      this._stopLoop();
      const tr = TRACKS[this.trackName];
      if (!tr) return;
      const stepMs = (60 / tr.tempo / 2) * 1000;
      this.timer = setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
        const idx = this.step % tr.lead.length;
        const leadNote = tr.lead[idx];
        const bassNote = tr.bass[idx];
        const dur = stepMs / 1000 * 0.85;
        if (leadNote && NOTE_FREQ[leadNote]) {
          this._playTone(NOTE_FREQ[leadNote], dur, tr.leadWave, tr.leadVol, 0);
        }
        if (bassNote && NOTE_FREQ[bassNote]) {
          this._playTone(NOTE_FREQ[bassNote], dur * 1.1, tr.bassWave, tr.bassVol, 0);
        }
        this.step++;
      }, stepMs);
    }

    _playTone(freq, dur, wave, vol, slideTo, delay) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = wave || 'triangle';
      osc.frequency.setValueAtTime(Math.max(30, freq), now);
      if (slideTo && slideTo > 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.1, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    _playNoise(dur, vol, delay, highpass) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime + (delay || 0);
      const samples = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, samples, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < samples; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = highpass ? 'highpass' : 'lowpass';
      filter.frequency.setValueAtTime(highpass || 1400, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    }

    play(sfx) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx || this.ctx.state !== 'running') return;

      switch (sfx) {
        case 'jump':
          this._playTone(260, 0.12, 'triangle', 0.11, 520);
          break;
        case 'doubleJump':
          this._playTone(390, 0.11, 'triangle', 0.12, 760);
          this._playTone(540, 0.09, 'sine', 0.08, 920, 0.04);
          break;
        case 'dash':
          this._playNoise(0.11, 0.14, 0, 900);
          this._playTone(560, 0.12, 'sawtooth', 0.08, 220);
          break;
        case 'katana':
          this._playNoise(0.075, 0.12, 0, 1800);
          this._playTone(620, 0.08, 'sawtooth', 0.085, 240);
          break;
        case 'chargeReady':
          this._playTone(720, 0.09, 'sine', 0.11, 1080);
          this._playTone(1080, 0.12, 'triangle', 0.09, 1440, 0.05);
          break;
        case 'superKatana':
          this._playNoise(0.14, 0.2, 0, 1200);
          this._playTone(980, 0.16, 'sawtooth', 0.13, 180);
          this._playTone(520, 0.18, 'square', 0.09, 130, 0.02);
          break;
        case 'kunai':
          this._playTone(1350, 0.07, 'triangle', 0.1, 680);
          this._playNoise(0.05, 0.08, 0, 2600);
          break;
        case 'noAmmo':
          this._playTone(210, 0.08, 'square', 0.07, 150);
          break;
        case 'crateBreak':
          this._playNoise(0.14, 0.18, 0, 420);
          this._playTone(220, 0.11, 'square', 0.09, 95);
          this._playTone(540, 0.09, 'triangle', 0.08, 860, 0.07);
          break;
        case 'hit':
          this._playNoise(0.06, 0.15, 0, 700);
          this._playTone(300, 0.07, 'square', 0.11, 140);
          break;
        case 'clink':
          this._playTone(1100, 0.06, 'triangle', 0.08, 880);
          break;
        case 'enemyDie':
          this._playTone(360, 0.1, 'square', 0.1, 160);
          this._playTone(220, 0.16, 'sawtooth', 0.09, 85, 0.06);
          break;
        case 'coin':
          this._playTone(987, 0.07, 'sine', 0.1, 1318);
          this._playTone(1318, 0.1, 'sine', 0.08, 1568, 0.05);
          break;
        case 'shopBuy':
          this._playTone(523, 0.08, 'triangle', 0.11);
          this._playTone(659, 0.08, 'triangle', 0.11, 0, 0.06);
          this._playTone(1046, 0.18, 'triangle', 0.13, 0, 0.12);
          break;
        case 'heal':
          this._playTone(523, 0.1, 'sine', 0.12, 659);
          this._playTone(659, 0.1, 'sine', 0.12, 784, 0.07);
          this._playTone(784, 0.18, 'triangle', 0.14, 1046, 0.14);
          break;
        case 'healReady':
          this._playTone(660, 0.07, 'sine', 0.09, 880);
          break;
        case 'hurt':
          this._playTone(210, 0.14, 'sawtooth', 0.15, 90);
          this._playNoise(0.11, 0.15, 0, 500);
          break;
        case 'hulkSmash':
          this._playNoise(0.26, 0.24, 0, 180);
          this._playTone(145, 0.28, 'sawtooth', 0.18, 42);
          break;
        case 'stomp':
          this._playNoise(0.16, 0.18, 0, 260);
          this._playTone(170, 0.18, 'square', 0.14, 65);
          break;
        case 'golemPunch':
          this._playNoise(0.22, 0.22, 0, 200);
          this._playTone(130, 0.24, 'sawtooth', 0.16, 48);
          break;
        case 'golemKick':
          this._playNoise(0.16, 0.18, 0, 480);
          this._playTone(240, 0.18, 'sawtooth', 0.14, 80);
          break;
        case 'floorRip':
          this._playNoise(0.32, 0.22, 0, 160);
          this._playTone(110, 0.34, 'square', 0.14, 42);
          this._playTone(180, 0.2, 'sawtooth', 0.1, 60, 0.1);
          break;
        case 'caneSweep':
          this._playNoise(0.18, 0.16, 0, 1100);
          this._playTone(460, 0.16, 'triangle', 0.12, 180);
          break;
        case 'sardine':
          this._playTone(880, 0.09, 'square', 0.09, 440);
          this._playNoise(0.07, 0.1, 0, 2200);
          break;
        case 'meow':
          this._playTone(680, 0.11, 'sine', 0.12, 960);
          this._playTone(960, 0.14, 'sine', 0.1, 640, 0.09);
          break;
        case 'pet':
          this._playTone(580, 0.08, 'sine', 0.11, 780);
          this._playTone(780, 0.1, 'triangle', 0.09, 1020, 0.05);
          break;
        case 'duoFinisher':
          this._playNoise(0.35, 0.26, 0, 600);
          this._playTone(440, 0.14, 'sawtooth', 0.14, 1320);
          this._playTone(880, 0.24, 'triangle', 0.16, 1760, 0.08);
          this._playTone(140, 0.45, 'sawtooth', 0.18, 40, 0.12);
          break;
        case 'pickup':
          this._playTone(440, 0.09, 'triangle', 0.12);
          this._playTone(554, 0.09, 'triangle', 0.12, 0, 0.08);
          this._playTone(659, 0.09, 'triangle', 0.12, 0, 0.16);
          this._playTone(880, 0.22, 'triangle', 0.14, 0, 0.24);
          break;
        case 'checkpoint':
          this._playTone(523, 0.12, 'sine', 0.11);
          this._playTone(784, 0.16, 'sine', 0.12, 0, 0.09);
          break;
        case 'phase':
          this._playNoise(0.3, 0.2, 0, 260);
          this._playTone(160, 0.32, 'sawtooth', 0.16, 65);
          this._playTone(320, 0.22, 'square', 0.11, 480, 0.18);
          break;
        default:
          break;
      }
    }
  }

  DH.Audio = new AudioEngine();
})(window.DH = window.DH || {});
