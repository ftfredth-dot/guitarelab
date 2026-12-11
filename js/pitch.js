/**
 * Pitch detection using autocorrelation (YIN-inspired simplified).
 * Optimized for guitar frequency range (~80 Hz – 1200 Hz).
 */
class PitchDetector {
  constructor() {
    this.audioContext = null;
    this.analyser = null;
    this.microphone = null;
    this.stream = null;
    this.buffer = null;
    this.running = false;
    this.rafId = null;
    this.onPitch = null; // callback({ frequency, note, cents, clarity })
    this.onLevel = null; // callback(rms 0-1)
    this.sampleRate = 44100;
    this.bufSize = 2048;
  }

  async start() {
    if (this.running) return true;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 1
        }
      });
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      this.sampleRate = this.audioContext.sampleRate;
      this.microphone = this.audioContext.createMediaStreamSource(this.stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = this.bufSize * 2;
      this.analyser.smoothingTimeConstant = 0.8;
      this.microphone.connect(this.analyser);
      this.buffer = new Float32Array(this.bufSize);
      this.running = true;
      this._loop();
      return true;
    } catch (err) {
      console.error('Microphone error:', err);
      return false;
    }
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    }
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
    this.analyser = null;
    this.microphone = null;
  }

  _loop() {
    if (!this.running) return;
    this.analyser.getFloatTimeDomainData(this.buffer);

    // RMS level
    let sum = 0;
    for (let i = 0; i < this.buffer.length; i++) {
      sum += this.buffer[i] * this.buffer[i];
    }
    const rms = Math.sqrt(sum / this.buffer.length);
    if (this.onLevel) this.onLevel(Math.min(1, rms * 8));

    // Only detect if enough signal
    if (rms > 0.01) {
      const freq = this._autocorrelate(this.buffer, this.sampleRate);
      if (freq > 0) {
        const noteInfo = frequencyToNote(freq);
        if (this.onPitch) this.onPitch(noteInfo);
      }
    } else {
      if (this.onPitch) this.onPitch(null);
    }

    this.rafId = requestAnimationFrame(() => this._loop());
  }

  /**
   * Simplified autocorrelation pitch detection.
   */
  _autocorrelate(buf, sampleRate) {
    const SIZE = buf.length;
    const MAX_SAMPLES = Math.floor(SIZE / 2);
    let bestOffset = -1;
    let bestCorrelation = 0;
    let rms = 0;

    for (let i = 0; i < SIZE; i++) {
      const val = buf[i];
      rms += val * val;
    }
    rms = Math.sqrt(rms / SIZE);
    if (rms < 0.01) return -1;

    // Guitar range: ~70 Hz to ~1300 Hz
    const minPeriod = Math.floor(sampleRate / 1300);
    const maxPeriod = Math.floor(sampleRate / 70);

    let lastCorrelation = 1;
    for (let offset = minPeriod; offset < maxPeriod && offset < MAX_SAMPLES; offset++) {
      let correlation = 0;
      for (let i = 0; i < MAX_SAMPLES; i++) {
        correlation += Math.abs(buf[i] - buf[i + offset]);
      }
      correlation = 1 - correlation / MAX_SAMPLES;
      if (correlation > 0.9 && correlation > lastCorrelation) {
        // Found a peak — refine
        const found = true;
        if (correlation > bestCorrelation) {
          bestCorrelation = correlation;
          bestOffset = offset;
        }
      }
      lastCorrelation = correlation;
    }

    if (bestCorrelation > 0.01 && bestOffset > 0) {
      // Parabolic interpolation for better precision
      const y1 = this._correlateAt(buf, bestOffset - 1);
      const y2 = this._correlateAt(buf, bestOffset);
      const y3 = this._correlateAt(buf, bestOffset + 1);
      const shift = (y3 - y1) / (2 * (2 * y2 - y1 - y3));
      const refined = bestOffset + (isFinite(shift) ? shift : 0);
      return sampleRate / refined;
    }
    return -1;
  }

  _correlateAt(buf, offset) {
    if (offset < 1 || offset >= buf.length / 2) return 0;
    let correlation = 0;
    const MAX = Math.floor(buf.length / 2);
    for (let i = 0; i < MAX; i++) {
      correlation += Math.abs(buf[i] - buf[i + offset]);
    }
    return 1 - correlation / MAX;
  }
}

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const A4 = 440;

function frequencyToNote(frequency) {
  if (!frequency || frequency <= 0) return null;
  const noteNum = 12 * (Math.log(frequency / A4) / Math.log(2));
  const rounded = Math.round(noteNum) + 69; // MIDI
  const noteIndex = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  const name = NOTE_NAMES[noteIndex];
  const exactFreq = A4 * Math.pow(2, (rounded - 69) / 12);
  const cents = Math.round(1200 * Math.log(frequency / exactFreq) / Math.log(2));
  return {
    frequency: Math.round(frequency * 10) / 10,
    note: name,
    octave,
    fullName: name + octave,
    cents,
    midi: rounded,
    clarity: 1
  };
}

function noteToFrequency(noteName, octave) {
  const idx = NOTE_NAMES.indexOf(noteName);
  if (idx < 0) return null;
  const midi = (octave + 1) * 12 + idx;
  return A4 * Math.pow(2, (midi - 69) / 12);
}

// Standard guitar tuning (low to high)
const GUITAR_STRINGS = [
  { name: 'E', octave: 2, label: '6e (grave)', freq: 82.41 },
  { name: 'A', octave: 2, label: '5e', freq: 110.00 },
  { name: 'D', octave: 3, label: '4e', freq: 146.83 },
  { name: 'G', octave: 3, label: '3e', freq: 196.00 },
  { name: 'B', octave: 3, label: '2e', freq: 246.94 },
  { name: 'E', octave: 4, label: '1e (aiguë)', freq: 329.63 }
];
