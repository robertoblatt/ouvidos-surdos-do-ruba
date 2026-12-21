/**
 * Motor de áudio do app. Usa Web Audio API para sintetizar exemplos,
 * tocar buffers (treino de ouvido e previews) e agendar progressões.
 */

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (Number(midi) - 69) / 12);
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export const EQ_FREQS = [25, 40, 63, 100, 160, 250, 400, 630, 1000, 1600, 2500, 4000, 6300, 10000, 16000];

export const TARGET_PRESETS = {
  flat: {
    name: 'Flat (Neutro)',
    gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    description: 'Resposta totalmente plana, sem correção de curva-alvo.',
  },
  harmanOverEar2018: {
    name: 'Harman Over-Ear 2018',
    gains: [5.5, 5.5, 5.0, 4.5, 3.0, 1.0, 0.0, -0.5, -1.0, 0.5, 2.5, 1.0, -1.5, -3.0, -4.0],
    description: 'Curva Harman para fones circum-aurais (Over-Ear) de 2018. Grave encorpado e ganho de orelha suave.',
  },
  harmanInEar2019: {
    name: 'Harman In-Ear 2019',
    gains: [9.0, 8.5, 7.5, 6.0, 4.0, 2.0, 0.5, 0.0, -0.5, 1.0, 4.0, 2.5, -0.5, -2.0, -3.0],
    description: 'Curva Harman para fones intra-auriculares (IEM) de 2019. Graves reforçados e compensação auricular.',
  },
  diffuseField: {
    name: 'Diffuse Field (DF)',
    gains: [-1.0, -0.5, 0, 0, 0, 0, 0.5, 1.0, 1.5, 2.0, 3.5, 2.0, -1.0, -4.0, -6.0],
    description: 'Curva de Campo Difuso (Diffuse Field), padrão clássico de referência para fones de ouvido.',
  },
  etymotic: {
    name: 'Etymotic (ER-4)',
    gains: [0, 0, 0, 0, 0, 0, 0.5, 1.0, 1.5, 2.5, 4.0, 3.0, -0.5, -5.0, -8.0],
    description: 'Curva Etymotic com atenuação progressiva nos agudos para simulação de resposta em ouvido real.',
  },
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.volume = 0.8;
    this.nodes = new Set();
    this.timers = new Set();
    this.stopListeners = new Set();
    this.sequenceToken = 0;
    this.eqBypassed = false;
    this.eqInput = null;
    this.eqOutput = null;
    this.eqFilters = [];
    this.eqBands = EQ_FREQS.map((freq, i) => ({
      freq,
      type: i === 0 ? 'lowshelf' : i === 14 ? 'highshelf' : 'peaking',
      gain: 0,
      q: 1.41,
    }));
  }

  /** Agenda um callback de UI junto com o áudio; é cancelado por stopAll(). */
  at(seconds, fn) {
    return this._timer(fn, Math.max(0, seconds * 1000));
  }

  /** Avisa quando qualquer áudio for interrompido (para widgets limparem o destaque). */
  onStop(fn) {
    this.stopListeners.add(fn);
    return () => this.stopListeners.delete(fn);
  }

  async init() {
    if (!this.ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) throw new Error('Este navegador não tem suporte a Web Audio API.');
      this.ctx = new Ctor({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);

      this.eqInput = this.ctx.createGain();
      this.eqOutput = this.ctx.createGain();
      this.eqFilters = this.eqBands.map((b) => {
        const f = this.ctx.createBiquadFilter();
        f.type = b.type;
        f.frequency.value = b.freq;
        f.gain.value = this.eqBypassed ? 0 : b.gain;
        if (b.q !== null && f.Q) f.Q.value = b.q;
        return f;
      });

      let last = this.eqInput;
      for (const filter of this.eqFilters) {
        last.connect(filter);
        last = filter;
      }
      last.connect(this.eqOutput);
      this.eqOutput.connect(this.master);
    }
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // O navegador pode exigir outro gesto do usuário; os botões tentam de novo.
      }
    }
    return this.ctx;
  }

  setBypass(bypassed) {
    this.eqBypassed = Boolean(bypassed);
    if (!this.ctx || !this.eqFilters.length) return;
    const now = this.ctx.currentTime;
    this.eqFilters.forEach((f, i) => {
      f.gain.cancelScheduledValues(now);
      f.gain.setTargetAtTime(this.eqBypassed ? 0 : this.eqBands[i].gain, now, 0.015);
    });
  }

  setBand(index, { freq, gain, q } = {}) {
    if (index < 0 || index >= this.eqBands.length) return;
    const band = this.eqBands[index];
    if (freq !== undefined) band.freq = Number(freq) || band.freq;
    if (gain !== undefined) band.gain = Number(gain) || 0;
    if (q !== undefined) band.q = Number(q) || band.q;

    if (this.ctx && this.eqFilters[index]) {
      const f = this.eqFilters[index];
      const now = this.ctx.currentTime;
      if (freq !== undefined) {
        f.frequency.cancelScheduledValues(now);
        f.frequency.setTargetAtTime(band.freq, now, 0.015);
      }
      if (gain !== undefined) {
        f.gain.cancelScheduledValues(now);
        f.gain.setTargetAtTime(this.eqBypassed ? 0 : band.gain, now, 0.015);
      }
      if (q !== undefined && f.Q) {
        f.Q.cancelScheduledValues(now);
        f.Q.setTargetAtTime(band.q, now, 0.015);
      }
    }
  }

  applyPreset(presetKey) {
    const preset = TARGET_PRESETS[presetKey];
    if (!preset) return;
    preset.gains.forEach((g, i) => {
      this.setBand(i, { gain: g });
    });
  }

  getEqState() {
    return {
      bypassed: this.eqBypassed,
      bands: this.eqBands.map((b, i) => ({ ...b, actualGain: this.eqFilters[i] ? this.eqFilters[i].gain.value : b.gain })),
    };
  }

  setVolume(value) {
    this.volume = clamp(Number(value) || 0, 0, 1);
    if (this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.volume, now, 0.02);
    }
  }

  _track(node) {
    this.nodes.add(node);
    if (typeof node.addEventListener === 'function') {
      node.addEventListener('ended', () => this.nodes.delete(node), { once: true });
    }
    return node;
  }

  _timer(fn, delayMs) {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, Math.max(0, delayMs));
    this.timers.add(id);
    return id;
  }

  stopAll() {
    this.sequenceToken += 1;
    for (const timer of this.timers) window.clearTimeout(timer);
    this.timers.clear();
    for (const node of this.nodes) {
      node.__tmStopped = true;
      try {
        if (typeof node.stop === 'function') node.stop();
      } catch {
        // fonte já finalizada
      }
      try {
        node.disconnect();
      } catch {
        // já desconectada
      }
    }
    this.nodes.clear();
    for (const listener of [...this.stopListeners]) {
      try {
        listener();
      } catch {
        // listeners de UI não devem interromper o fluxo de áudio
      }
    }
  }

  /** Toca um buffer já renderizado, opcionalmente a partir de um offset (segundos). */
  playBuffer(buffer, { delay = 0, gain = 1, loop = false, offset = 0, onEnded = null } = {}) {
    if (!this.ctx) throw new Error('Áudio ainda não inicializado.');
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    const gainNode = ctx.createGain();
    gainNode.gain.value = gain;
    source.connect(gainNode).connect(this.eqInput);
    const startAt = ctx.currentTime + Math.max(0, delay);
    const safeOffset = loop ? 0 : Math.min(Math.max(0, Number(offset) || 0), Math.max(0, buffer.duration - 0.001));
    source.start(startAt, safeOffset);
    this._track(source);
    if (onEnded) {
      source.addEventListener('ended', () => {
        if (source.__tmStopped) return;
        try { onEnded(); } catch { /* callback de UI */ }
      }, { once: true });
    }
    return source;
  }

  /** Interrompe uma fonte específica sem afetar os demais sons do app. */
  stopSource(source) {
    if (!source) return;
    source.__tmStopped = true;
    try {
      source.stop();
    } catch {
      // fonte já finalizada
    }
    try {
      source.disconnect();
    } catch {
      // já desconectada
    }
    this.nodes.delete(source);
  }

  /**
   * Agenda uma nota com envelope simples.
   * @param {number} freq Frequência em Hz.
   */
  playTone(freq, {
    when = 0,
    duration = 0.5,
    gain = 0.12,
    type = 'triangle',
    attack = 0.008,
    release = 0.12,
    decayFactor = 0.55,
    pan = 0,
    detune = 0,
  } = {}) {
    if (!this.ctx) throw new Error('Áudio ainda não inicializado.');
    const ctx = this.ctx;
    const t0 = ctx.currentTime + Math.max(0, when);
    const durationSafe = Math.max(0.06, duration);
    const tEnd = t0 + durationSafe;
    const attackTime = Math.min(Math.max(0.002, attack), durationSafe * 0.45);
    const releaseTime = Math.min(Math.max(0.01, release), durationSafe * 0.55);
    const releaseStart = Math.max(t0 + attackTime + 0.001, tEnd - releaseTime);
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    if (detune) osc.detune.value = detune;
    const g = ctx.createGain();
    const peak = Math.max(0.0002, gain);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + attackTime);
    g.gain.linearRampToValueAtTime(Math.max(0.0001, peak * decayFactor), releaseStart);
    g.gain.linearRampToValueAtTime(0.0001, tEnd);
    osc.connect(g);
    if (pan && typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      g.connect(p).connect(this.eqInput);
    } else {
      g.connect(this.eqInput);
    }
    osc.start(t0);
    osc.stop(tEnd + 0.03);
    this._track(osc);
    return osc;
  }

  /** Nota com um brilho suave no harmônico seguinte (tipo teclado/soft EP). */
  playKey(midi, {
    when = 0,
    duration = 0.6,
    gain = 0.09,
    pan = 0,
    release = 0.14,
    type = 'triangle',
    decayFactor = 0.6,
  } = {}) {
    const f = midiToFreq(midi);
    this.playTone(f, { when, duration, gain, type, pan, release, decayFactor });
    this.playTone(f * 2, {
      when,
      duration: duration * 0.72,
      gain: gain * 0.16,
      type: 'sine',
      pan,
      release,
      decayFactor,
      attack: 0.005,
    });
  }

  playChord(midiNotes, {
    when = 0,
    duration = 1.2,
    gain = 0.065,
    strum = 0.018,
    type = 'triangle',
    pan = 0,
    release = 0.25,
    decayFactor = 0.65,
    octaveUp = false,
  } = {}) {
    midiNotes.forEach((midi, i) => {
      const t = when + i * strum;
      this.playKey(midi, { when: t, duration, gain: i === 0 ? gain * 1.08 : gain, type, pan, release, decayFactor });
      if (octaveUp && i === 0) {
        this.playTone(midiToFreq(midi + 12), {
          when: t, duration: duration * 0.8, gain: gain * 0.18, type: 'sine', pan, release, decayFactor,
        });
      }
    });
  }

  playArpeggio(midiNotes, {
    step = 0.17,
    noteDuration = 0.38,
    gain = 0.085,
    type = 'triangle',
    pan = 0,
    release = 0.14,
    direction = 'up',
    when = 0,
  } = {}) {
    let notes = [...midiNotes];
    if (direction === 'updown' && notes.length > 2) {
      notes = [...notes, ...notes.slice(0, -1).reverse()];
    }
    notes.forEach((midi, i) => {
      this.playKey(midi, {
        when: when + i * step,
        duration: noteDuration,
        gain,
        type,
        pan,
        release,
        decayFactor: 0.5,
      });
    });
    return when + (notes.length - 1) * step + noteDuration;
  }

  /** Toca acordes em sequência, avisando a UI a cada troca. */
  playChordProgression(chords, {
    chordDuration = 1.05,
    gap = 0.05,
    when = 0,
    gain = 0.065,
    onChord = null,
    onEnd = null,
    type = 'triangle',
    basePan = 0,
    arpeggio = false,
  } = {}) {
    const ctx = this.ctx;
    if (!ctx) throw new Error('Áudio ainda não inicializado.');
    const step = chordDuration + gap;
    chords.forEach((chord, i) => {
      const t = when + i * step;
      const notes = Array.isArray(chord) ? chord : chord.midi;
      if (arpeggio) {
        this.playArpeggio(notes, {
          step: Math.min(0.16, (chordDuration * 0.75) / Math.max(1, notes.length)),
          noteDuration: chordDuration * 0.8,
          gain: gain * 1.15,
          type,
          pan: basePan,
          when: t,
        });
      } else {
        this.playChord(notes, { when: t, duration: chordDuration, gain, type, pan: basePan, release: 0.18 });
      }
      if (onChord) {
        this._timer(() => {
          try { onChord(i, chord); } catch { /* UI */ }
        }, t * 1000);
      }
    });
    const total = when + chords.length * step;
    if (onEnd) {
      this._timer(() => {
        try { onEnd(); } catch { /* UI */ }
      }, (total + 0.04) * 1000);
    }
    return total;
  }

  /** Toca uma melodia/sequência de notas MIDI. */
  playSequence(midiNotes, {
    step = 0.26,
    noteDuration = 0.34,
    gain = 0.085,
    type = 'triangle',
    when = 0,
    release = 0.16,
    pan = 0,
  } = {}) {
    midiNotes.forEach((midi, i) => {
      this.playKey(midi, {
        when: when + i * step,
        duration: noteDuration,
        gain,
        type,
        release,
        pan,
        decayFactor: 0.48,
      });
    });
    return when + Math.max(0, midiNotes.length - 1) * step + noteDuration;
  }
}

export const audio = new AudioEngine();
