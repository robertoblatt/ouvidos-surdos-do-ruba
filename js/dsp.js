/**
 * Análise estimativa de BPM, tonalidade, energia e dançabilidade.
 *
 * A partir do preview de 30 s (já decodificado em AudioBuffer) o sinal é
 * reamostrado para mono 22.050 Hz. O BPM vem de fluxo espectral +
 * autocorrelação; a tonalidade, de um perfil de croma comparado aos perfis
 * de Krumhansl-Schmuckler. Energia e dançabilidade são heurísticas — não
 * substituem uma análise profissional nem o ouvido de quem está na cabine.
 */
import { camelotByRoot } from './music.js';

const ANALYSIS_SR = 22050;
const ONSET_FRAME = 1024;
const ONSET_HOP = 256;
const CHROMA_FRAME = 4096;
const CHROMA_HOP = 2048;

const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

const planCache = new Map();

function getPlan(n) {
  if (planCache.has(n)) return planCache.get(n);
  const levels = Math.round(Math.log2(n));
  const rev = new Uint32Array(n);
  for (let i = 0; i < n; i += 1) {
    let x = i;
    let r = 0;
    for (let j = 0; j < levels; j += 1) {
      r = (r << 1) | (x & 1);
      x >>= 1;
    }
    rev[i] = r;
  }
  const cos = new Float32Array(n / 2);
  const sin = new Float32Array(n / 2);
  for (let k = 0; k < n / 2; k += 1) {
    cos[k] = Math.cos((2 * Math.PI * k) / n);
    sin[k] = Math.sin((2 * Math.PI * k) / n);
  }
  const plan = { n, levels, rev, cos, sin };
  planCache.set(n, plan);
  return plan;
}

/** FFT radix-2 no lugar (arrays re/im de tamanho n potência de 2). */
export function fft(re, im, plan = getPlan(re.length)) {
  const { n, rev, cos, sin } = plan;
  for (let i = 0; i < n; i += 1) {
    const j = rev[i];
    if (j > i) {
      const tr = re[i]; re[i] = re[j]; re[j] = tr;
      const ti = im[i]; im[i] = im[j]; im[j] = ti;
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const step = n / size;
    for (let i = 0; i < n; i += size) {
      for (let j = 0; j < half; j += 1) {
        const k = j * step;
        const c = cos[k];
        const s = sin[k];
        const a = i + j;
        const b = a + half;
        const tre = re[b] * c + im[b] * s;
        const tim = im[b] * c - re[b] * s;
        re[b] = re[a] - tre;
        im[b] = im[a] - tim;
        re[a] += tre;
        im[a] += tim;
      }
    }
  }
}

function hannWindow(size) {
  const win = new Float32Array(size);
  for (let i = 0; i < size; i += 1) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));
  return win;
}

function movingAverage(values, windowSize) {
  const out = new Float32Array(values.length);
  let sum = 0;
  let count = 0;
  const add = (index) => {
    if (index >= 0 && index < values.length) { sum += values[index]; count += 1; }
  };
  const remove = (index) => {
    if (index >= 0 && index < values.length) { sum -= values[index]; count -= 1; }
  };
  const half = Math.floor(windowSize / 2);
  for (let i = -half; i <= half; i += 1) add(i);
  for (let i = 0; i < values.length; i += 1) {
    out[i] = count ? sum / count : 0;
    add(i + half + 1);
    remove(i - half);
  }
  return out;
}

function standardize(values) {
  let mean = 0;
  for (let i = 0; i < values.length; i += 1) mean += values[i];
  mean /= Math.max(1, values.length);
  let variance = 0;
  for (let i = 0; i < values.length; i += 1) {
    const d = values[i] - mean;
    variance += d * d;
  }
  variance /= Math.max(1, values.length);
  const std = Math.sqrt(variance);
  const out = new Float32Array(values.length);
  for (let i = 0; i < values.length; i += 1) out[i] = std > 1e-9 ? (values[i] - mean) / std : 0;
  return { standardized: out, mean, std };
}

async function toMono(buffer, targetRate = ANALYSIS_SR) {
  const Ctor = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Ctor) throw new Error('OfflineAudioContext indisponível para análise.');
  const length = Math.max(1, Math.ceil(buffer.duration * targetRate));
  const ctx = new Ctor(1, length, targetRate);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start(0);
  const rendered = await ctx.startRendering();
  return rendered.getChannelData(0);
}

function analyzeOnsets(data, sr) {
  const n = data.length;
  const frames = Math.max(0, Math.floor((n - ONSET_FRAME) / ONSET_HOP) + 1);
  const plan = getPlan(ONSET_FRAME);
  const window = hannWindow(ONSET_FRAME);
  const re = new Float32Array(ONSET_FRAME);
  const im = new Float32Array(ONSET_FRAME);
  const prevLog = new Float32Array(ONSET_FRAME / 2 + 1);
  const flux = new Float32Array(frames);
  let centroidNumerator = 0;
  let centroidDenominator = 0;
  let energyLow = 0;
  let energyHigh = 0;
  let energyTotal = 0;
  let rmsSum = 0;

  for (let frame = 0; frame < frames; frame += 1) {
    const offset = frame * ONSET_HOP;
    let frameSquares = 0;
    for (let i = 0; i < ONSET_FRAME; i += 1) {
      const sample = data[offset + i];
      frameSquares += sample * sample;
      re[i] = sample * window[i];
      im[i] = 0;
    }
    rmsSum += Math.sqrt(frameSquares / ONSET_FRAME);
    fft(re, im, plan);
    let fluxValue = 0;
    for (let k = 1; k < ONSET_FRAME / 2; k += 1) {
      const magnitude = Math.hypot(re[k], im[k]) / (ONSET_FRAME / 2);
      const freq = (k * sr) / ONSET_FRAME;
      const energy = magnitude * magnitude;
      energyTotal += energy;
      if (freq < 200) energyLow += energy;
      if (freq > 4000) energyHigh += energy;
      centroidNumerator += freq * magnitude;
      centroidDenominator += magnitude;
      const logMag = Math.log1p(magnitude * 140);
      if (frame > 0) {
        const diff = logMag - prevLog[k];
        if (diff > 0) {
          const weight = freq < 250 ? 1.45 : freq < 2000 ? 0.75 : freq < 6000 ? 0.3 : 0.1;
          fluxValue += diff * weight;
        }
      }
      prevLog[k] = logMag;
    }
    if (frame > 0) flux[frame] = fluxValue;
  }

  // Remove variações lentas e realça ataques.
  const localMean = movingAverage(flux, Math.max(8, Math.round((0.35 * sr) / ONSET_HOP)));
  const envelope = new Float32Array(frames);
  for (let i = 0; i < frames; i += 1) envelope[i] = Math.max(0, flux[i] - localMean[i]);
  const { standardized } = standardize(envelope);

  // Contagem aproximada de ataques (picos locais acima de um limiar).
  const peakThreshold = 0.65;
  let peaks = 0;
  let lastPeak = -10;
  for (let i = 2; i < standardized.length - 2; i += 1) {
    const value = standardized[i];
    if (value > peakThreshold && value >= standardized[i - 1] && value >= standardized[i + 1] && i - lastPeak > 3) {
      peaks += 1;
      lastPeak = i;
    }
  }
  const durationSec = n / sr;
  const frameSec = ONSET_HOP / sr;
  return {
    envelope: standardized,
    rawEnvelope: envelope,
    hopSec: frameSec,
    centroidHz: centroidDenominator ? centroidNumerator / centroidDenominator : 0,
    lowRatio: energyTotal ? energyLow / energyTotal : 0,
    highRatio: energyTotal ? energyHigh / energyTotal : 0,
    avgFrameRms: frames ? rmsSum / frames : 0,
    onsetRate: peaks / Math.max(0.1, durationSec),
    durationSec,
  };
}

function interpolateAcf(acf, lag) {
  if (lag <= 0) return acf[0] || 0;
  const max = acf.length - 1;
  if (lag >= max) return 0;
  const i = Math.floor(lag);
  const frac = lag - i;
  return acf[i] * (1 - frac) + acf[i + 1] * frac;
}

function tempoPrior(bpm) {
  // Prior suave: a maioria dos previews de música pop/dance fica entre 90 e 130 BPM.
  // O peso é fraco o bastante para não impedir 70 ou 160 BPM quando o pulso é claro.
  const octave = Math.log2(bpm / 105);
  return Math.exp(-0.5 * Math.pow(octave / 0.62, 2));
}

/** Estima BPM a partir de um envelope de onsets já normalizado. */
export function estimateTempo(envelope, hopSec) {
  const n = envelope.length;
  const maxLag = Math.min(n - 3, Math.ceil((4 * 60) / 65 / hopSec));
  if (n < 20 || maxLag < 10) return { bpm: 0, score: 0, pulseClarity: 0 };
  let mean = 0;
  for (let i = 0; i < n; i += 1) mean += envelope[i];
  mean /= n;
  let variance = 0;
  for (let i = 0; i < n; i += 1) variance += (envelope[i] - mean) * (envelope[i] - mean);
  variance /= n;
  const acf = new Float32Array(maxLag + 2);
  for (let lag = 0; lag <= maxLag + 1; lag += 1) {
    let sum = 0;
    const count = n - lag;
    if (count <= 0) break;
    for (let i = 0; i < count; i += 1) sum += (envelope[i] - mean) * (envelope[i + lag] - mean);
    acf[lag] = variance > 1e-12 ? sum / count / variance : 0;
  }
  let best = { bpm: 0, score: -Infinity, comb: 0, lag: 1 };
  for (let bpm = 65; bpm <= 185.001; bpm += 0.5) {
    const lag = ((60 / bpm) / hopSec);
    const comb = interpolateAcf(acf, lag)
      + 0.5 * interpolateAcf(acf, 2 * lag)
      + 0.25 * interpolateAcf(acf, 3 * lag)
      + 0.125 * interpolateAcf(acf, 4 * lag);
    const score = comb * tempoPrior(bpm);
    if (score > best.score) best = { bpm, score, comb, lag };
  }
  // Clareza do pulso: correlação no período escolhido, limitada a 0..1.
  const pulseClarity = clamp(interpolateAcf(acf, best.lag), 0, 1);
  return { bpm: best.bpm, score: best.score, comb: best.comb, pulseClarity, lag: best.lag };
}

function analyzeChroma(data, sr, globalRms) {
  const n = data.length;
  const frames = Math.max(0, Math.floor((n - CHROMA_FRAME) / CHROMA_HOP) + 1);
  const plan = getPlan(CHROMA_FRAME);
  const window = hannWindow(CHROMA_FRAME);
  const re = new Float32Array(CHROMA_FRAME);
  const im = new Float32Array(CHROMA_FRAME);
  const chroma = new Float32Array(12);
  const gate = Math.max(0.002, globalRms * 0.18);
  const minBin = Math.max(1, Math.ceil((58 * CHROMA_FRAME) / sr));
  const maxBin = Math.min(CHROMA_FRAME / 2 - 1, Math.floor((2200 * CHROMA_FRAME) / sr));
  let usedFrames = 0;

  for (let frame = 0; frame < frames; frame += 1) {
    const offset = frame * CHROMA_HOP;
    let squares = 0;
    for (let i = 0; i < CHROMA_FRAME; i += 1) {
      const sample = data[offset + i];
      squares += sample * sample;
      re[i] = sample * window[i];
      im[i] = 0;
    }
    const frameRms = Math.sqrt(squares / CHROMA_FRAME);
    if (frameRms < gate) continue;
    fft(re, im, plan);
    const frameChroma = new Float32Array(12);
    let sum = 0;
    for (let k = minBin; k <= maxBin; k += 1) {
      const magnitude = Math.hypot(re[k], im[k]) / (CHROMA_FRAME / 2);
      if (magnitude <= 0) continue;
      const freq = (k * sr) / CHROMA_FRAME;
      const midi = 69 + 12 * Math.log2(freq / 440);
      if (!Number.isFinite(midi)) continue;
      const pc = ((Math.round(midi) % 12) + 12) % 12;
      // Frequências graves e daninhas de harmônicos: peso levemente menor nas extremidades.
      const weight = freq > 70 && freq < 1600 ? 1 : 0.65;
      frameChroma[pc] += magnitude * weight;
      sum += magnitude * weight;
    }
    if (sum <= 0) continue;
    for (let pc = 0; pc < 12; pc += 1) chroma[pc] += frameChroma[pc] / sum;
    usedFrames += 1;
  }
  if (usedFrames > 0) {
    let total = 0;
    for (let pc = 0; pc < 12; pc += 1) total += chroma[pc];
    if (total > 0) for (let pc = 0; pc < 12; pc += 1) chroma[pc] /= total;
  }
  return { chroma, usedFrames };
}

function pearson(a, b) {
  let minA = 0; let minB = 0;
  for (let i = 0; i < 12; i += 1) { minA += a[i]; minB += b[i]; }
  minA /= 12; minB /= 12;
  let num = 0; let da = 0; let db = 0;
  for (let i = 0; i < 12; i += 1) {
    const x = a[i] - minA; const y = b[i] - minB;
    num += x * y; da += x * x; db += y * y;
  }
  const den = Math.sqrt(da * db);
  return den > 1e-12 ? num / den : 0;
}

export function estimateKeyFromChroma(chroma) {
  const candidates = [];
  for (let tonic = 0; tonic < 12; tonic += 1) {
    for (const [mode, profile] of [['major', MAJOR_PROFILE], ['minor', MINOR_PROFILE]]) {
      const rotated = new Float32Array(12);
      for (let i = 0; i < 12; i += 1) rotated[i] = profile[(i - tonic + 12) % 12];
      candidates.push({ rootPc: tonic, mode, correlation: pearson(chroma, rotated) });
    }
  }
  candidates.sort((a, b) => b.correlation - a.correlation);
  const best = candidates[0];
  const second = candidates[1];
  const key = camelotByRoot(best.rootPc, best.mode);
  const alternate = camelotByRoot(second.rootPc, second.mode);
  return {
    rootPc: best.rootPc,
    mode: best.mode,
    name: key?.name || '',
    camelot: key?.code || '',
    rootName: key?.rootName || '',
    correlation: best.correlation,
    margin: best.correlation - second.correlation,
    second: { rootPc: second.rootPc, mode: second.mode, name: alternate?.name || '', camelot: alternate?.code || '', correlation: second.correlation },
    candidates: candidates.slice(0, 4),
  };
}

export function keyConfidenceLabel(margin) {
  if (margin >= 0.12) return 'alta';
  if (margin >= 0.05) return 'média';
  return 'baixa';
}

export function pulseLabel(pulseClarity) {
  if (pulseClarity >= 0.28) return 'forte';
  if (pulseClarity >= 0.12) return 'médio';
  return 'fraco';
}

export function energyDanceability(features, bpm, pulseClarity) {
  const loudScore = clamp((features.loudnessDb + 35) / 27, 0, 1);
  const brightScore = clamp(Math.log2(Math.max(features.centroidHz, 80) / 80) / Math.log2(8000 / 80), 0, 1);
  const highScore = clamp(features.highRatio / 0.22, 0, 1);
  const lowScore = clamp(features.lowRatio / 0.38, 0, 1);
  const onsetScore = clamp((features.onsetRate - 0.4) / 5, 0, 1);
  const tempoScore = clamp((bpm - 65) / 85, 0, 1);
  const pulseScore = clamp(pulseClarity / 0.35, 0, 1);
  const energy = clamp(
    0.26 * loudScore + 0.22 * brightScore + 0.12 * highScore + 0.16 * onsetScore + 0.14 * tempoScore + 0.10 * pulseScore,
    0,
    1,
  ) * 100;

  const tempoFit = Math.exp(-0.5 * Math.pow((bpm - 116) / 28, 2));
  const dance = clamp(
    0.34 * tempoFit + 0.28 * pulseScore + 0.16 * lowScore + 0.22 * (energy / 100),
    0,
    1,
  ) * 100;

  return {
    energy: Math.round(clamp(energy, 0, 100)),
    danceability: Math.round(clamp(dance, 0, 100)),
    breakdown: {
      loudScore: Math.round(loudScore * 100),
      brightScore: Math.round(brightScore * 100),
      highScore: Math.round(highScore * 100),
      lowScore: Math.round(lowScore * 100),
      onsetScore: Math.round(onsetScore * 100),
      tempoFit: Math.round(tempoFit * 100),
      pulseScore: Math.round(pulseScore * 100),
    },
  };
}

export function categoryLabel(value) {
  if (value >= 67) return 'alta';
  if (value >= 40) return 'média';
  return 'baixa';
}

/**
 * Analisa um AudioBuffer decodificado (preview).
 * @param {AudioBuffer} buffer
 */
export async function analyzeAudioBuffer(buffer) {
  if (!buffer || !buffer.length) throw new Error('Buffer de áudio vazio.');
  const data = await toMono(buffer, ANALYSIS_SR);
  let sumSquares = 0;
  let peak = 0;
  for (let i = 0; i < data.length; i += 1) {
    sumSquares += data[i] * data[i];
    const a = Math.abs(data[i]);
    if (a > peak) peak = a;
  }
  const rms = Math.sqrt(sumSquares / Math.max(1, data.length));
  const features = analyzeOnsets(data, ANALYSIS_SR);
  const tempo = estimateTempo(features.envelope, features.hopSec);
  const chromaData = analyzeChroma(data, ANALYSIS_SR, rms + 1e-9);
  const key = estimateKeyFromChroma(chromaData.chroma);
  const mood = energyDanceability({
    loudnessDb: 20 * Math.log10(rms + 1e-9),
    centroidHz: features.centroidHz,
    highRatio: features.highRatio,
    lowRatio: features.lowRatio,
    onsetRate: features.onsetRate,
  }, tempo.bpm, tempo.pulseClarity);
  const bpm = tempo.bpm ? Math.round(tempo.bpm) : 0;
  return {
    bpm,
    bpmRaw: tempo.bpm,
    bpmConfidence: tempo.score,
    pulseClarity: tempo.pulseClarity,
    pulseLabel: pulseLabel(tempo.pulseClarity),
    key: {
      ...key,
      confidenceLabel: keyConfidenceLabel(key.margin),
    },
    keyConfidenceLabel: keyConfidenceLabel(key.margin),
    energy: mood.energy,
    energyLabel: categoryLabel(mood.energy),
    danceability: mood.danceability,
    danceabilityLabel: categoryLabel(mood.danceability),
    metrics: {
      loudnessDb: Math.round(20 * Math.log10(rms + 1e-9) * 10) / 10,
      centroidHz: Math.round(features.centroidHz),
      highRatio: Number(features.highRatio.toFixed(4)),
      lowRatio: Number(features.lowRatio.toFixed(4)),
      onsetRate: Number(features.onsetRate.toFixed(2)),
      pulseClarity: Number(tempo.pulseClarity.toFixed(3)),
      bpmConfidence: Number(tempo.score.toFixed(3)),
      chromaFrames: chromaData.usedFrames,
      durationSec: Number(features.durationSec.toFixed(2)),
      peak: Number(peak.toFixed(3)),
      breakdown: mood.breakdown,
    },
    analyzedAt: new Date().toISOString(),
  };
}
