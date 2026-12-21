/**
 * Estímulos originais para o treino de percepção auditiva.
 * Nada aqui usa gravações de terceiros: a música e o ruído rosa são
 * sintetizados no navegador. O teste compara A (referência) e B (alterada),
 * com a mesma loudness percebida, para que a pista seja o timbre — não o volume.
 */
import { midiToFreq } from './audio.js';

export const EAR_RMS = 0.08;
export const EAR_SAMPLE_RATE = 44100;
export const MUSIC_LABEL = 'Música sintética';
export const NOISE_LABEL = 'Ruído rosa';
export const MATERIAL_MAX_SECONDS = 30;

export const BANDS = [
  {
    id: 'graves',
    name: 'Graves',
    range: '20–250 Hz',
    short: 'Graves',
    filterType: 'lowshelf',
    freq: 110,
    q: null,
    color: '#ffb86b',
    tip: 'Peso, corpo e “bumbum”. É o que dá a sensação de impacto quando você aumenta o grave.',
  },
  {
    id: 'medios-graves',
    name: 'Médios-graves',
    range: '250–500 Hz',
    short: 'Médios-graves',
    filterType: 'peaking',
    freq: 320,
    q: 0.8,
    color: '#ff8ca3',
    tip: 'Calor e “caixa” dos instrumentos. Excesso aqui deixa o som abafado; falta deixa magro.',
  },
  {
    id: 'medios',
    name: 'Médios',
    range: '500 Hz–2 kHz',
    short: 'Médios',
    filterType: 'peaking',
    freq: 1000,
    q: 0.8,
    color: '#c79bff',
    tip: 'Onde vive a voz e boa parte do corpo dos instrumentos. É a região do “telefone”.',
  },
  {
    id: 'medios-agudos',
    name: 'Médios-agudos',
    range: '2–6 kHz',
    short: 'Médios-agudos',
    filterType: 'peaking',
    freq: 3200,
    q: 0.8,
    color: '#7cc8ff',
    tip: 'Presença, ataque e clareza das consoantes. É o brilho que faz a voz “saltar”.',
  },
  {
    id: 'agudos',
    name: 'Agudos',
    range: '6–20 kHz',
    short: 'Agudos',
    filterType: 'highshelf',
    freq: 8000,
    q: null,
    color: '#5feac5',
    tip: 'Ar, chiado, pratos e harmônicos. Excesso cansa o ouvido; falta deixa sem “arejar”.',
  },
];

export const BAND_BY_ID = Object.fromEntries(BANDS.map((b) => [b.id, b]));

export const EAR_RULES = {
  minDb: 0.5,
  maxDb: 9,
  stepDb: 0.5,
  startDb: 6,
  rounds: 10,
  labDb: 8,
  targetRms: EAR_RMS,
};

export function levelForDb(db) {
  return Math.round((EAR_RULES.maxDb - db) / EAR_RULES.stepDb) + 1;
}

export function pointsForDb(db) {
  return Math.round(80 + (EAR_RULES.maxDb - db) * 20);
}

export function formatDb(value) {
  return Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function oppositeDirection(direction) {
  return direction === 'boost' ? 'cut' : 'boost';
}

export function directionLabel(direction) {
  return direction === 'boost' ? 'realce' : 'corte';
}

export function directionWords(direction) {
  return direction === 'boost' ? 'Realce' : 'Corte';
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed() {
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
}

function createAudioBuffer(L, R, sampleRate = EAR_SAMPLE_RATE) {
  if (typeof AudioBuffer !== 'undefined') {
    const buffer = new AudioBuffer({ length: L.length, numberOfChannels: 2, sampleRate });
    buffer.copyToChannel(L, 0);
    buffer.copyToChannel(R, 1);
    return buffer;
  }
  throw new Error('AudioBuffer não está disponível neste ambiente.');
}

function waveValue(wave, phase) {
  switch (wave) {
    case 'sine':
      return Math.sin(phase);
    case 'tri':
      return (2 / Math.PI) * Math.asin(Math.sin(phase));
    case 'saw': {
      const cycles = phase / (2 * Math.PI);
      return 2 * (cycles - Math.floor(cycles + 0.5));
    }
    case 'organ':
      return Math.sin(phase) + 0.34 * Math.sin(2 * phase) + 0.13 * Math.sin(3 * phase);
    case 'square':
      return Math.sin(phase) >= 0 ? 0.8 : -0.8;
    default:
      return Math.sin(phase);
  }
}

function addTone(L, R, {
  start = 0,
  duration,
  freq,
  amp = 0.1,
  wave = 'sine',
  pan = 0,
  attack = 0.01,
  release = 0.08,
  decay = 0,
  sustain = 1,
  detuneCents = 0,
  sampleRate = EAR_SAMPLE_RATE,
}) {
  const startIndex = Math.max(0, Math.floor(start * sampleRate));
  const endIndex = Math.min(L.length, Math.ceil((start + duration) * sampleRate));
  if (endIndex <= startIndex) return;
  const f = freq * Math.pow(2, detuneCents / 1200);
  const phaseStep = (2 * Math.PI * f) / sampleRate;
  const panSafe = Math.max(-1, Math.min(1, pan));
  const gainL = panSafe <= 0 ? 1 : 1 - panSafe;
  const gainR = panSafe >= 0 ? 1 : 1 + panSafe;
  const attackTime = Math.max(0.001, attack);
  const releaseTime = Math.max(0.005, Math.min(release, duration * 0.8));
  const amplitude = amp / Math.max(0.15, wave === 'organ' ? 1.3 : 1);
  // Frequência efetiva e envelope.
  for (let i = startIndex; i < endIndex; i += 1) {
    const t = (i - startIndex) / sampleRate;
    const sinceEnd = (endIndex - i) / sampleRate;
    let env = 1;
    if (t < attackTime) env = t / attackTime;
    else if (decay > 0) env = Math.max(sustain, Math.exp(-(t - attackTime) / decay));
    if (sinceEnd < releaseTime) env *= Math.max(0, sinceEnd / releaseTime);
    if (env <= 0) continue;
    const value = waveValue(wave, phaseStep * (i - startIndex)) * amplitude * env;
    L[i] += value * gainL;
    R[i] += value * gainR;
  }
}

function addKick(L, R, start, amp = 0.45) {
  const sr = EAR_SAMPLE_RATE;
  const startIndex = Math.max(0, Math.floor(start * sr));
  const duration = 0.36;
  const endIndex = Math.min(L.length, startIndex + Math.floor(duration * sr));
  let phase = 0;
  for (let i = startIndex; i < endIndex; i += 1) {
    const t = (i - startIndex) / sr;
    const freq = 44 + 115 * Math.exp(-t / 0.032);
    phase += (2 * Math.PI * freq) / sr;
    const click = t < 0.006 ? (1 - t / 0.006) * 0.22 : 0;
    let env = Math.exp(-t / 0.11);
    if (t < 0.0025) env *= t / 0.0025;
    const value = (Math.sin(phase) * env + click * (Math.sin(phase * 3.1) > 0 ? 1 : -1)) * amp;
    const tail = (endIndex - i) / sr;
    const fade = tail < 0.02 ? tail / 0.02 : 1;
    L[i] += value * fade;
    R[i] += value * fade;
  }
}

function addSnare(L, R, start, amp = 0.11, seed = 1) {
  const sr = EAR_SAMPLE_RATE;
  const rand = mulberry32(seed);
  const startIndex = Math.max(0, Math.floor(start * sr));
  const duration = 0.22;
  const endIndex = Math.min(L.length, startIndex + Math.floor(duration * sr));
  let prev = 0;
  for (let i = startIndex; i < endIndex; i += 1) {
    const t = (i - startIndex) / sr;
    const white = rand() * 2 - 1;
    const hp = white - 0.72 * prev;
    prev = white;
    const noiseEnv = Math.exp(-t / 0.055);
    const body = Math.sin(2 * Math.PI * 185 * t) * Math.exp(-t / 0.045) * 0.55;
    const tail = (endIndex - i) / sr;
    const fade = tail < 0.02 ? tail / 0.02 : 1;
    const value = (hp * noiseEnv * 0.55 + body) * amp * fade;
    L[i] += value * 0.92;
    R[i] += value * 0.92;
  }
}

function addHat(L, R, start, amp = 0.035, seed = 2, pan = 0) {
  const sr = EAR_SAMPLE_RATE;
  const rand = mulberry32(seed);
  const startIndex = Math.max(0, Math.floor(start * sr));
  const duration = 0.075;
  const endIndex = Math.min(L.length, startIndex + Math.floor(duration * sr));
  const leftGain = pan <= 0 ? 1 : 1 - pan;
  const rightGain = pan >= 0 ? 1 : 1 + pan;
  let prev = 0;
  for (let i = startIndex; i < endIndex; i += 1) {
    const t = (i - startIndex) / sr;
    const white = rand() * 2 - 1;
    const hp = white - 0.94 * prev;
    prev = white;
    const env = Math.exp(-t / 0.018);
    const tail = (endIndex - i) / sr;
    const fade = tail < 0.012 ? tail / 0.012 : 1;
    const value = hp * env * amp * fade;
    L[i] += value * leftGain;
    R[i] += value * rightGain;
  }
}

function addPinkNoiseBed(L, R, { start = 0, duration, amp = 0.06, seed = 10 }) {
  const sr = EAR_SAMPLE_RATE;
  const rand = mulberry32(seed);
  const startIndex = Math.max(0, Math.floor(start * sr));
  const endIndex = Math.min(L.length, Math.ceil((start + duration) * sr));
  for (const [channel, isRight] of [[L, false], [R, true]]) {
    // Filtro rosa de Paul Kellet (aproximação clássica).
    let b0 = 0; let b1 = 0; let b2 = 0; let b3 = 0; let b4 = 0; let b5 = 0; let b6 = 0;
    const seedOffset = isRight ? 0x9e3779b9 : 0;
    const r = mulberry32((seed + seedOffset) >>> 0);
    for (let i = startIndex; i < endIndex; i += 1) {
      const white = r() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
      const t = (i - startIndex) / sr;
      const remain = (endIndex - i) / sr;
      let env = 1;
      if (t < 0.2) env = t / 0.2;
      if (remain < 0.2) env = Math.min(env, remain / 0.2);
      const mod = 0.9 + 0.1 * Math.sin((2 * Math.PI * t) / 3.7 + (isRight ? 1.1 : 0));
      channel[i] += pink * amp * env * mod;
    }
  }
}

function normalizeArrays(L, R, targetRms = EAR_RMS, peakCap = 0.97) {
  let sum = 0; let peak = 0;
  const n = L.length;
  for (let i = 0; i < n; i += 1) {
    const l = L[i]; const r = R[i];
    sum += l * l + r * r;
    const a = Math.max(Math.abs(l), Math.abs(r));
    if (a > peak) peak = a;
  }
  const rms = Math.sqrt(sum / (2 * n));
  if (!rms || !Number.isFinite(rms)) return 1;
  let scale = targetRms / rms;
  if (peak * scale > peakCap) scale = peakCap / Math.max(peak, 1e-9);
  for (let i = 0; i < n; i += 1) {
    L[i] *= scale;
    R[i] *= scale;
  }
  return scale;
}

export function rmsOfBuffer(buffer) {
  let sum = 0; let count = 0;
  for (let ch = 0; ch < buffer.numberOfChannels; ch += 1) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < data.length; i += 1) sum += data[i] * data[i];
    count += data.length;
  }
  return Math.sqrt(sum / Math.max(1, count));
}

export function peakOfBuffer(buffer) {
  let peak = 0;
  for (let ch = 0; ch < buffer.numberOfChannels; ch += 1) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < data.length; i += 1) {
      const a = Math.abs(data[i]);
      if (a > peak) peak = a;
    }
  }
  return peak;
}

/** Música original longa (cerca de 24 s), com graves, corpo, presença e ar. */
export function createMusicBase(seed = randomSeed()) {
  const sr = EAR_SAMPLE_RATE;
  const rand = mulberry32(seed);
  const patterns = [
    { name: 'I–V–vi–IV', offsets: [0, 7, 9, 5], qualities: ['maj', 'maj', 'min', 'maj'] },
    { name: 'i–VI–III–VII', offsets: [0, 8, 3, 10], qualities: ['min', 'maj', 'maj', 'maj'] },
    { name: 'I–vi–IV–V', offsets: [0, 9, 5, 7], qualities: ['maj', 'min', 'maj', 'maj'] },
    { name: 'I–IV–V–I', offsets: [0, 5, 7, 0], qualities: ['maj', 'maj', 'maj', 'maj'] },
  ];
  const pattern = patterns[Math.floor(rand() * patterns.length)];
  const roots = [0, 2, 4, 5, 7, 9, 10, 11];
  const rootPc = roots[Math.floor(rand() * roots.length)];
  const bpm = 94 + Math.floor(rand() * 23); // 94–116 BPM
  const beat = 60 / bpm;
  const cycleBeats = 8;
  const cycles = Math.max(6, Math.round(28 / (beat * cycleBeats)));
  const beats = cycleBeats * cycles;
  const duration = beat * beats;
  const sampleRate = sr;
  const length = Math.round(duration * sampleRate);
  const L = new Float32Array(length);
  const R = new Float32Array(length);
  const chordSpan = 2 * beat;
  const midiFor = (semi) => 48 + rootPc + semi;
  const bassFor = (semi) => 36 + rootPc + semi;
  const chordIntervals = pattern.qualities.map((q) => (q === 'min' ? [0, 3, 7] : [0, 4, 7]));

  for (let chordIndex = 0; chordIndex < (beats / chordSpan); chordIndex += 1) {
    const cycleChord = chordIndex % 4;
    const offset = pattern.offsets[cycleChord];
    const qualityIntervals = chordIntervals[cycleChord];
    const start = chordIndex * chordSpan;
    const chordDuration = chordSpan * 0.985;
    const baseMidi = midiFor(offset);

    // Pad: duas vozes levemente desafinadas e uma oitava acima mais discreta.
    qualityIntervals.forEach((interval) => {
      const midi = baseMidi + interval;
      addTone(L, R, {
        start, duration: chordDuration, freq: midiToFreq(midi), amp: 0.047, wave: 'organ',
        pan: -0.42, detuneCents: -5, attack: 0.14, release: 0.24, decay: 1.1, sustain: 0.55,
      });
      addTone(L, R, {
        start, duration: chordDuration, freq: midiToFreq(midi), amp: 0.047, wave: 'organ',
        pan: 0.42, detuneCents: 5, attack: 0.14, release: 0.24, decay: 1.1, sustain: 0.55,
      });
      addTone(L, R, {
        start, duration: chordDuration, freq: midiToFreq(midi + 12), amp: 0.018, wave: 'tri',
        pan: 0, attack: 0.2, release: 0.22, decay: 0.8, sustain: 0.45,
      });
    });

    // Baixo: nota longa no início do compasso e uma pontuação no contratempo.
    addTone(L, R, {
      start, duration: chordSpan * 0.92, freq: midiToFreq(bassFor(offset)), amp: 0.15, wave: 'tri',
      attack: 0.01, release: 0.1, decay: 0.6, sustain: 0.35,
    });
    addTone(L, R, {
      start: start + beat, duration: beat * 0.72, freq: midiToFreq(bassFor(offset) + 7), amp: 0.065, wave: 'sine',
      attack: 0.012, release: 0.08, decay: 0.35, sustain: 0.25,
    });

    // Arpejo de timbre suave (dá conteúdo rico em médios-agudos).
    const cycleIndex = Math.floor(chordIndex / 4);
    const arpPattern = cycleIndex % 2 === 0 ? [0, 1, 2, 1] : [2, 0, 1, 2];
    for (let eighth = 0; eighth < 4; eighth += 1) {
      const interval = qualityIntervals[arpPattern[eighth] % qualityIntervals.length];
      addTone(L, R, {
        start: start + eighth * (chordSpan / 4),
        duration: chordSpan * 0.44,
        freq: midiToFreq(baseMidi + 12 + interval),
        amp: 0.045,
        wave: 'organ',
        pan: eighth % 2 === 0 ? -0.22 : 0.22,
        attack: 0.004,
        release: 0.08,
        decay: 0.15,
        sustain: 0.02,
      });
    }
  }

  // Bateria: bumbo em todos os tempos, caixa nos tempos 2 e 4, chimbal nos oitavos.
  for (let b = 0; b < beats; b += 1) {
    addKick(L, R, b * beat, 0.4);
    if (b % 2 === 1) addSnare(L, R, b * beat, 0.12, (seed + b * 97) >>> 0);
  }
  for (let eighth = 0; eighth < beats * 2; eighth += 1) {
    addHat(L, R, eighth * (beat / 2), eighth % 2 === 1 ? 0.04 : 0.024, (seed + eighth * 311) >>> 0, eighth % 2 === 0 ? -0.18 : 0.18);
  }

  addPinkNoiseBed(L, R, { start: 0, duration, amp: 0.075, seed: (seed ^ 0x51f15e) >>> 0 });

  // Fades de segurança nas bordas.
  const fadeIn = Math.floor(0.02 * sr);
  const fadeOut = Math.floor(0.06 * sr);
  for (let i = 0; i < fadeIn; i += 1) {
    const g = i / fadeIn; L[i] *= g; R[i] *= g;
  }
  for (let i = 0; i < fadeOut; i += 1) {
    const g = i / fadeOut;
    L[length - 1 - i] *= g; R[length - 1 - i] *= g;
  }

  normalizeArrays(L, R, EAR_RMS);
  return createAudioBuffer(L, R, sampleRate);
}

/** Ruído rosa estéreo com decaimentos suaves. */
export function createNoiseBase(seed = randomSeed()) {
  const sr = EAR_SAMPLE_RATE;
  const duration = 20.0;
  const length = Math.round(duration * sr);
  const L = new Float32Array(length);
  const R = new Float32Array(length);
  addPinkNoiseBed(L, R, { start: 0, duration, amp: 0.12, seed });
  normalizeArrays(L, R, EAR_RMS);
  return createAudioBuffer(L, R, sr);
}

export async function renderBandVariant(baseBuffer, bandId, gainDb) {
  const band = BAND_BY_ID[bandId];
  if (!band) throw new Error(`Faixa desconhecida: ${bandId}`);
  const Ctor = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Ctor) throw new Error('OfflineAudioContext não está disponível neste navegador.');
  const Offline = new Ctor(baseBuffer.numberOfChannels, baseBuffer.length, baseBuffer.sampleRate);
  const source = Offline.createBufferSource();
  source.buffer = baseBuffer;
  const filter = Offline.createBiquadFilter();
  filter.type = band.filterType;
  filter.frequency.value = band.freq;
  if (band.filterType !== 'lowshelf' && band.filterType !== 'highshelf' && band.q) {
    filter.Q.value = band.q;
  }
  filter.gain.value = gainDb;
  source.connect(filter).connect(Offline.destination);
  source.start(0);
  const rendered = await Offline.startRendering();
  // Iguala a loudness percebida entre referência e versão alterada.
  // A escala é global para preservar a imagem estéreo (não normalizar cada canal isolado).
  let sum = 0; let peak = 0; let count = 0;
  for (let ch = 0; ch < rendered.numberOfChannels; ch += 1) {
    const data = rendered.getChannelData(ch);
    for (let i = 0; i < data.length; i += 1) {
      sum += data[i] * data[i];
      const a = Math.abs(data[i]);
      if (a > peak) peak = a;
    }
    count += data.length;
  }
  const rms = Math.sqrt(sum / Math.max(1, count));
  let scale = rms > 0 ? EAR_RMS / rms : 1;
  if (peak * scale > 0.97) scale = 0.97 / Math.max(peak, 1e-9);
  for (let ch = 0; ch < rendered.numberOfChannels; ch += 1) {
    const data = rendered.getChannelData(ch);
    for (let i = 0; i < data.length; i += 1) data[i] *= scale;
  }
  return rendered;
}

/**
 * Cria o par A (referência) × B (com EQ em uma bandeja).
 * @param {{kind?:'musica'|'ruido', bandId:string, direction?:'boost'|'cut', db?:number, seed?:number}} options
 */
export async function buildEarPair({ kind = 'musica', bandId, direction = 'boost', db = 6, seed = randomSeed() } = {}) {
  if (!BAND_BY_ID[bandId]) throw new Error('Bandeja inválida.');
  const base = kind === 'ruido' ? createNoiseBase(seed) : createMusicBase(seed);
  const gainDb = direction === 'cut' ? -Math.abs(db) : Math.abs(db);
  const altered = await renderBandVariant(base, bandId, gainDb);
  return { reference: base, altered, band: BAND_BY_ID[bandId], direction, db: Math.abs(db), seed, kind };
}

/**
 * Normaliza e corta uma música externa para um trecho de treino.
 * O corte não altera o arquivo original: cria uma cópia em memória.
 */
export function prepareExternalBase(buffer, { maxSeconds = MATERIAL_MAX_SECONDS } = {}) {
  if (!buffer || typeof buffer.getChannelData !== 'function') {
    throw new Error('Áudio inválido.');
  }
  const sourceDuration = buffer.duration;
  if (!Number.isFinite(sourceDuration) || sourceDuration < 1) {
    throw new Error('O áudio é curto demais para o treino.');
  }
  const limit = Math.min(maxSeconds, sourceDuration);
  // Em arquivos longos, evita a introdução e pega um trecho mais representativo.
  const start = sourceDuration > maxSeconds * 1.5
    ? Math.min(sourceDuration - limit, sourceDuration * 0.25)
    : 0;
  const sr = buffer.sampleRate;
  const startFrame = Math.max(0, Math.round(start * sr));
  const length = Math.max(1, Math.min(buffer.length - startFrame, Math.round(limit * sr)));
  if (length < sr * 0.5) throw new Error('O trecho selecionado é curto demais.');

  const L = new Float32Array(length);
  const R = new Float32Array(length);
  L.set(buffer.getChannelData(0).subarray(startFrame, startFrame + length));
  if (buffer.numberOfChannels > 1) {
    R.set(buffer.getChannelData(1).subarray(startFrame, startFrame + length));
  } else {
    R.set(L);
  }

  // Evita cliques nas bordas do trecho.
  const fadeIn = Math.min(Math.floor(0.02 * sr), Math.floor(length / 4));
  const fadeOut = Math.min(Math.floor(0.035 * sr), Math.floor(length / 4));
  for (let i = 0; i < fadeIn; i += 1) {
    const gains = i / fadeIn;
    L[i] *= gains;
    R[i] *= gains;
  }
  for (let i = 0; i < fadeOut; i += 1) {
    const gains = 1 - i / fadeOut;
    L[length - 1 - i] *= gains;
    R[length - 1 - i] *= gains;
  }

  normalizeArrays(L, R, EAR_RMS);
  return {
    buffer: createAudioBuffer(L, R, sr),
    startSec: startFrame / sr,
    durationSec: length / sr,
    sourceDuration,
  };
}

/** Cria o par A/B a partir de um buffer já preparado (preview ou arquivo). */
export async function buildEarPairFromBase(base, {
  bandId,
  direction = 'boost',
  db = 6,
} = {}) {
  if (!BAND_BY_ID[bandId]) throw new Error('Bandeja inválida.');
  if (!base) throw new Error('Material de áudio indisponível.');
  const gainDb = direction === 'cut' ? -Math.abs(db) : Math.abs(db);
  const altered = await renderBandVariant(base, bandId, gainDb);
  return {
    reference: base,
    altered,
    band: BAND_BY_ID[bandId],
    direction,
    db: Math.abs(db),
    kind: 'material',
  };
}

/** Renderiza uma variação para o laboratório (sem alterar o gerador). */
export async function renderLabVariant(baseBuffer, bandId, direction, db = EAR_RULES.labDb) {
  return renderBandVariant(baseBuffer, bandId, direction === 'cut' ? -Math.abs(db) : Math.abs(db));
}

/**
 * Groove de bateria sintético em loop, com BPM definido.
 * Usado no desafio de percepção rítmica do DJ.
 */
export function createGrooveLoop(bpm, { seed = 1 } = {}) {
  const safeBpm = Math.min(220, Math.max(40, Number(bpm) || 120));
  const sr = EAR_SAMPLE_RATE;
  const beat = 60 / safeBpm;
  const beats = 8;
  const duration = beat * beats;
  const length = Math.max(1, Math.round(duration * sr));
  const L = new Float32Array(length);
  const R = new Float32Array(length);
  for (let b = 0; b < beats; b += 1) {
    addKick(L, R, b * beat, 0.46);
    if (b % 2 === 1) addSnare(L, R, b * beat, 0.12, (seed + b * 31) >>> 0);
  }
  const eighth = beat / 2;
  for (let i = 0; i < beats * 2; i += 1) {
    addHat(L, R, i * eighth, i % 2 === 1 ? 0.045 : 0.028, (seed + i * 17) >>> 0, i % 2 === 0 ? -0.16 : 0.16);
  }
  // Shaker discreto em semicolcheias para dar movimento sem mascarar o pulso.
  const sixteenth = beat / 4;
  for (let i = 0; i < beats * 4; i += 1) {
    if (i % 2 === 1) addHat(L, R, i * sixteenth, 0.012, (seed + i * 71) >>> 0, i % 2 === 0 ? 0.2 : -0.2);
  }
  const fadeIn = Math.floor(0.004 * sr);
  const fadeOut = Math.floor(0.012 * sr);
  for (let i = 0; i < fadeIn; i += 1) { const g = i / fadeIn; L[i] *= g; R[i] *= g; }
  for (let i = 0; i < fadeOut; i += 1) { const g = i / fadeOut; L[length - 1 - i] *= g; R[length - 1 - i] *= g; }
  normalizeArrays(L, R, 0.075);
  return createAudioBuffer(L, R, sr);
}

/** Loop de cliques de metrônomo (4 tempos) para o BPM escolhido. */
export function createClickLoop(bpm) {
  const safeBpm = Math.min(220, Math.max(40, Number(bpm) || 120));
  const sr = EAR_SAMPLE_RATE;
  const beat = 60 / safeBpm;
  const beats = 4;
  const length = Math.round(beat * beats * sr);
  const L = new Float32Array(length);
  const R = new Float32Array(length);
  for (let b = 0; b < beats; b += 1) {
    addTone(L, R, {
      start: b * beat,
      duration: 0.055,
      freq: b === 0 ? 1480 : 980,
      amp: b === 0 ? 0.24 : 0.18,
      wave: 'sine',
      attack: 0.001,
      release: 0.035,
      decay: 0.014,
      sustain: 0.01,
    });
  }
  normalizeArrays(L, R, 0.035);
  return createAudioBuffer(L, R, sr);
}

/** Mede energia aproximada por faixa (usado nos testes automatizados). */
export function bandEnergyReport(buffer) {
  // Goertzel simples em algumas frequências centrais, em mono.
  const data = buffer.getChannelData(0);
  const freqs = [60, 150, 350, 1000, 3200, 8000, 12000];
  const sr = buffer.sampleRate;
  return freqs.map((freq) => {
    const k = (2 * Math.PI * freq) / sr;
    const coeff = 2 * Math.cos(k);
    let s0 = 0; let s1 = 0; let s2 = 0;
    const N = Math.min(data.length, Math.floor(sr * 1.5));
    for (let i = 0; i < N; i += 1) {
      s0 = data[i] + coeff * s1 - s2;
      s2 = s1;
      s1 = s0;
    }
    const power = s1 * s1 + s2 * s2 - coeff * s1 * s2;
    return { freq, power: power / (N * N) };
  });
}
