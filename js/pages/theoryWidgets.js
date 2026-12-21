/**
 * Widgets interativos das aulas de teoria.
 * Todos os sons são sintetizados pelo motor de áudio do app.
 */
import { audio } from '../audio.js';
import { icon, esc, fmtNumber, fmtPercent, toast } from '../components.js';
import { getState, updateState, addActivity } from '../store.js';
import {
  ROOTS,
  rootByPc,
  SCALES,
  scaleNotes,
  spellNotes,
  INTERVALS,
  CHORDS,
  CHORDS_BY_ID,
  chordLabel,
  chordMidi,
  PROGRESSIONS,
  PROGRESSIONS_BY_ID,
  progressionChords,
  circleMajorKeys,
  relativeKey,
  chordNotes,
  keySignatureInfo,
} from '../music.js';

function rootOptionsHtml(selectedPc) {
  return ROOTS.map((root) => `<option value="${root.pc}" ${root.pc === selectedPc ? 'selected' : ''}>${root.label}</option>`).join('');
}

function scaleQuality(scaleId) {
  if (['major', 'lydian', 'mixolydian', 'pentatonicMajor'].includes(scaleId)) return 'major';
  if (scaleId === 'locrian') return 'dim';
  return 'minor';
}

function safeAudioMessage(error) {
  console.error(error);
  toast('Não consegui iniciar o áudio. Verifique o volume e as permissões do navegador.', 'error');
}

function clearElement(el) {
  if (el) el.innerHTML = '';
}

/* ------------------------------------------------------------------ */
/* Explorador de escalas                                               */
/* ------------------------------------------------------------------ */

function mountScaleExplorer(host, config = {}) {
  const allowed = (Array.isArray(config.allowed) && config.allowed.length ? config.allowed : ['major']).filter((id) => SCALES[id]);
  if (!allowed.length) {
    host.innerHTML = '<div class="widget widget-error">Nenhuma escala disponível neste explorador.</div>';
    return () => {};
  }
  const initialScale = allowed.includes(config.defaultScaleId) ? config.defaultScaleId : allowed[0];
  const initialRoot = ROOTS.some((r) => r.pc === config.defaultRootPc) ? config.defaultRootPc : 0;
  const state = { rootPc: initialRoot, scaleId: initialScale, activeNote: -1, status: '' };

  const stopListener = () => {
    state.activeNote = -1;
    state.status = '';
    applyHighlight();
    applyStatus();
  };
  const offStop = audio.onStop(stopListener);

  function data() {
    const root = rootByPc(state.rootPc);
    const scale = SCALES[state.scaleId];
    return { root, scale, notes: scaleNotes(root, scale.id) };
  }

  function applyHighlight() {
    host.querySelectorAll('[data-note-index]').forEach((el) => {
      el.classList.toggle('is-playing', Number(el.dataset.noteIndex) === state.activeNote);
    });
  }

  function applyStatus() {
    const el = host.querySelector('[data-w-status]');
    if (el) el.textContent = state.status;
  }

  function render() {
    const { root, scale, notes } = data();
    const scaleButtons = allowed.length > 1
      ? `<div class="scale-tabs" role="group" aria-label="Escolher escala">
          ${allowed.map((id) => `<button type="button" class="pill-btn ${id === state.scaleId ? 'is-active' : ''}" data-w-scale="${id}" aria-pressed="${id === state.scaleId}">${esc(SCALES[id].shortName || SCALES[id].name)}</button>`).join('')}
        </div>`
      : `<span class="scale-single">${esc(scale.name)}</span>`;
    host.innerHTML = `
      <div class="widget scale-widget">
        <div class="widget-head">
          <span class="mini-icon">${icon('keyboard', { size: 18 })}</span>
          <div>
            <p class="eyebrow">Ouvir e experimentar</p>
            <h3>${esc(config.title || 'Explorador de escalas')}</h3>
          </div>
        </div>
        <div class="widget-form">
          <label class="field"><span>Tônica</span><select data-w-root>${rootOptionsHtml(state.rootPc)}</select></label>
          <div class="field field-grow"><span>Escala</span>${scaleButtons}</div>
        </div>
        <div class="scale-notes" aria-label="Notas da escala ${esc(scale.name)} em ${esc(root.name)}">
          ${notes.map((note, index) => `<span class="scale-note ${index === 0 ? 'is-tonic' : ''}" data-note-index="${index}"><small>${esc(scale.degrees[index] || index + 1)}</small><strong>${esc(note.name)}</strong></span>`).join('')}
        </div>
        <p class="widget-status" data-w-status role="status" aria-live="polite">${esc(state.status)}</p>
        <div class="widget-actions">
          <button type="button" class="btn btn-primary btn-sm" data-w-act="scale">${icon('play', { size: 15 })} Ouvir escala</button>
          <button type="button" class="btn btn-ghost btn-sm" data-w-act="scale-ud">${icon('rotate', { size: 15 })} Subir e descer</button>
          <button type="button" class="btn btn-ghost btn-sm" data-w-act="tonic">${icon('music', { size: 15 })} Acorde da tônica</button>
        </div>
        <div class="widget-info">
          <p class="widget-formula"><span>Fórmula</span> ${esc(scale.formula)}</p>
          <p class="widget-desc">${esc(scale.description)}</p>
          <div class="fact-row">
            <span class="pill-soft">${icon('sparkles', { size: 14 })} ${esc(scale.mood)}</span>
            <span class="pill-soft">${icon('headphones', { size: 14 })} ${esc(scale.characteristic)}</span>
          </div>
        </div>
      </div>
    `;
    applyHighlight();
    applyStatus();
  }

  function stop() {
    if (audio.ctx) audio.stopAll();
    else {
      state.activeNote = -1;
      state.status = '';
      applyHighlight();
      applyStatus();
    }
  }

  async function ensureAudio() {
    try {
      await audio.init();
      return true;
    } catch (error) {
      safeAudioMessage(error);
      return false;
    }
  }

  async function playScale(updown) {
    if (!(await ensureAudio())) return;
    stop();
    const { root, scale, notes } = data();
    const startMidi = 60 + state.rootPc;
    const ascending = scale.intervals.map((i) => startMidi + i);
    const sequence = updown ? [...ascending, ...ascending.slice(0, -1).reverse()] : ascending;
    const step = 0.24;
    const noteDuration = 0.32;
    const total = audio.playSequence(sequence, { step, noteDuration, gain: 0.078, type: 'triangle' });
    sequence.forEach((_, pos) => {
      const highlightIndex = pos < notes.length ? pos : 2 * notes.length - 2 - pos;
      audio.at(pos * step, () => {
        state.activeNote = highlightIndex;
        applyHighlight();
      });
    });
    state.status = `Ouvindo ${root.name} ${(scale.shortName || scale.name).toLocaleLowerCase('pt-BR')}…`;
    applyStatus();
    audio.at(total + 0.1, () => {
      state.activeNote = -1;
      state.status = '';
      applyHighlight();
      applyStatus();
    });
  }

  async function playTonic() {
    if (!(await ensureAudio())) return;
    stop();
    const { root, scale } = data();
    const quality = scaleQuality(scale.id);
    const midi = chordMidi(root.pc, quality, 48);
    const chord = CHORDS_BY_ID[quality];
    audio.playChord(midi, { duration: 1.9, gain: 0.075, release: 0.4, decayFactor: 0.8, strum: 0.025 });
    state.activeNote = 0;
    applyHighlight();
    state.status = `Tônica: ${root.name} (acorde ${chord.name.toLowerCase()})`;
    applyStatus();
    audio.at(1.9, () => {
      state.activeNote = -1;
      applyHighlight();
    });
  }

  host.addEventListener('click', (event) => {
    const target = event.target.closest('button');
    if (!target) return;
    if (target.dataset.wScale) {
      if (state.scaleId === target.dataset.wScale) return;
      stop();
      state.scaleId = target.dataset.wScale;
      state.activeNote = -1;
      state.status = '';
      render();
      return;
    }
    switch (target.dataset.wAct) {
      case 'scale':
        playScale(false);
        break;
      case 'scale-ud':
        playScale(true);
        break;
      case 'tonic':
        playTonic();
        break;
      default:
        break;
    }
  });

  host.addEventListener('change', (event) => {
    const select = event.target.closest('[data-w-root]');
    if (!select) return;
    stop();
    state.rootPc = Number(select.value);
    state.activeNote = -1;
    state.status = '';
    render();
  });

  render();
  return () => offStop();
}

/* ------------------------------------------------------------------ */
/* Explorador de intervalos                                            */
/* ------------------------------------------------------------------ */

const LETTER_STEP_BY_SEMITONE = {
  0: 0, 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 3, 7: 4, 8: 5, 9: 5, 10: 6, 11: 6, 12: 0,
};

function intervalNoteObjects(root, semitones) {
  const letterSteps = semitones === 0 || semitones === 12
    ? [0, 0]
    : [0, LETTER_STEP_BY_SEMITONE[semitones]];
  return spellNotes(root, [0, semitones], letterSteps);
}

function mountIntervalExplorer(host) {
  const state = { rootPc: 0, semitones: 7, mode: 'harmonic', activeNotes: new Set(), status: '' };
  const offStop = audio.onStop(() => {
    state.activeNotes = new Set();
    state.status = '';
    applyIntervalHighlight();
    applyIntervalStatus();
  });

  function data() {
    const root = rootByPc(state.rootPc);
    const interval = INTERVALS.find((item) => item.semitones === state.semitones) || INTERVALS[0];
    const notes = intervalNoteObjects(root, state.semitones);
    return { root, interval, notes };
  }

  function applyIntervalHighlight() {
    host.querySelectorAll('[data-iv-note]').forEach((el) => {
      el.classList.toggle('is-playing', state.activeNotes.has(Number(el.dataset.ivNote)));
    });
  }

  function applyIntervalStatus() {
    const el = host.querySelector('[data-w-status]');
    if (el) el.textContent = state.status;
  }

  function render() {
    const { root, interval, notes } = data();
    const sameNote = state.semitones === 0 || state.semitones === 12;
    host.innerHTML = `
      <div class="widget interval-widget">
        <div class="widget-head">
          <span class="mini-icon">${icon('wave', { size: 18 })}</span>
          <div>
            <p class="eyebrow">Ouvir e comparar</p>
            <h3>Explorador de intervalos</h3>
          </div>
        </div>
        <div class="widget-form">
          <label class="field"><span>Nota de partida</span><select data-w-root>${rootOptionsHtml(state.rootPc)}</select></label>
          <label class="field field-grow"><span>Intervalo</span>
            <select data-w-interval>
              ${INTERVALS.map((item) => `<option value="${item.semitones}" ${item.semitones === state.semitones ? 'selected' : ''}>${esc(item.name)} · ${item.semitones} semitons</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="segmented small" role="group" aria-label="Forma de tocar o intervalo">
          <button type="button" class="segmented-btn ${state.mode === 'harmonic' ? 'is-active' : ''}" data-w-mode="harmonic" aria-pressed="${state.mode === 'harmonic'}">Juntas (harmônico)</button>
          <button type="button" class="segmented-btn ${state.mode === 'melodic' ? 'is-active' : ''}" data-w-mode="melodic" aria-pressed="${state.mode === 'melodic'}">Em sequência (melódico)</button>
        </div>
        <div class="interval-display" aria-label="Notas do intervalo">
          <span class="interval-note" data-iv-note="0"><strong>${esc(notes[0].name)}</strong><small>som 1</small></span>
          <span class="interval-join">${icon('chevronRight', { size: 18 })}</span>
          <span class="interval-note" data-iv-note="1"><strong>${esc(notes[1].name)}</strong><small>${state.semitones === 12 ? 'oitava acima' : state.semitones === 0 ? 'a mesma nota' : 'som 2'}</small></span>
        </div>
        <div class="interval-reading">
          <strong>${esc(interval.name)}</strong>
          <span>${interval.semitones} semitons</span>
          ${sameNote ? `<small>${state.semitones === 12 ? 'A mesma nota, uma oitava acima.' : 'Duas notas iguais.'}</small>` : ''}
        </div>
        <p class="widget-desc">${esc(interval.character)}${interval.example ? ` Exemplo: ${esc(interval.example)}.` : ''}</p>
        <p class="widget-status" data-w-status role="status" aria-live="polite">${esc(state.status)}</p>
        <div class="widget-actions">
          <button type="button" class="btn btn-primary btn-sm" data-w-act="interval-play">${icon('play', { size: 15 })} ${state.mode === 'harmonic' ? 'Ouvir juntas' : 'Ouvir em sequência'}</button>
        </div>
      </div>
    `;
    applyIntervalHighlight();
    applyIntervalStatus();
  }

  function stop() {
    if (audio.ctx) audio.stopAll();
    else {
      state.activeNotes = new Set();
      state.status = '';
      applyIntervalHighlight();
      applyIntervalStatus();
    }
  }

  async function playInterval() {
    try {
      await audio.init();
    } catch (error) {
      safeAudioMessage(error);
      return;
    }
    stop();
    const { root, interval, notes } = data();
    const midiRoot = 60 + state.rootPc;
    const midiTarget = midiRoot + state.semitones;
    if (state.mode === 'harmonic') {
      audio.playChord([midiRoot, midiTarget], { duration: 1.7, gain: 0.1, strum: 0.006, release: 0.35, decayFactor: 0.8, type: 'triangle' });
      state.activeNotes = new Set([0, 1]);
      applyIntervalHighlight();
      state.status = `Juntas: ${notes[0].name} + ${notes[1].name}`;
      applyIntervalStatus();
      audio.at(1.7, () => { state.activeNotes = new Set(); applyIntervalHighlight(); });
    } else {
      const total = audio.playSequence([midiRoot, midiTarget], { step: 0.62, noteDuration: 0.95, gain: 0.1, release: 0.25 });
      state.status = `Em sequência: ${notes[0].name} → ${notes[1].name}`;
      applyIntervalStatus();
      audio.at(0, () => { state.activeNotes = new Set([0]); applyIntervalHighlight(); });
      audio.at(0.62, () => { state.activeNotes = new Set([1]); applyIntervalHighlight(); });
      audio.at(total + 0.1, () => { state.activeNotes = new Set(); applyIntervalHighlight(); });
    }
  }

  host.addEventListener('click', (event) => {
    const mode = event.target.closest('[data-w-mode]');
    if (mode) {
      if (state.mode === mode.dataset.wMode) return;
      stop();
      state.mode = mode.dataset.wMode;
      render();
      return;
    }
    const button = event.target.closest('[data-w-act="interval-play"]');
    if (button) playInterval();
  });

  host.addEventListener('change', (event) => {
    if (event.target.closest('[data-w-root]')) {
      state.rootPc = Number(event.target.value);
      stop();
      render();
    } else if (event.target.closest('[data-w-interval]')) {
      state.semitones = Number(event.target.value);
      stop();
      render();
    }
  });

  render();
  return () => offStop();
}

/* ------------------------------------------------------------------ */
/* Explorador de acordes                                               */
/* ------------------------------------------------------------------ */

function mountChordExplorer(host) {
  const state = { rootPc: 0, chordId: 'major', mode: 'block', activeNotes: new Set(), status: '' };
  const offStop = audio.onStop(() => {
    state.activeNotes = new Set();
    state.status = '';
    applyChordHighlight();
    applyChordStatus();
  });

  function data() {
    const root = rootByPc(state.rootPc);
    const chord = CHORDS_BY_ID[state.chordId] || CHORDS_BY_ID.major;
    return { root, chord, notes: chordNotes(root, chord.id) };
  }

  function applyChordHighlight() {
    host.querySelectorAll('[data-chord-note]').forEach((el) => {
      el.classList.toggle('is-playing', state.activeNotes.has(Number(el.dataset.chordNote)));
    });
  }

  function applyChordStatus() {
    const el = host.querySelector('[data-w-status]');
    if (el) el.textContent = state.status;
  }

  function render() {
    const { root, chord, notes } = data();
    host.innerHTML = `
      <div class="widget chord-widget">
        <div class="widget-head">
          <span class="mini-icon">${icon('music', { size: 18 })}</span>
          <div>
            <p class="eyebrow">Ouvir e montar</p>
            <h3>Explorador de acordes</h3>
          </div>
        </div>
        <div class="widget-form">
          <label class="field"><span>Fundamental</span><select data-w-root>${rootOptionsHtml(state.rootPc)}</select></label>
          <label class="field field-grow"><span>Tipo de acorde</span>
            <select data-w-chord>
              ${CHORDS.map((item) => `<option value="${item.id}" ${item.id === state.chordId ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="segmented small" role="group" aria-label="Forma de tocar o acorde">
          <button type="button" class="segmented-btn ${state.mode === 'block' ? 'is-active' : ''}" data-w-mode="block" aria-pressed="${state.mode === 'block'}">Em bloco</button>
          <button type="button" class="segmented-btn ${state.mode === 'arpeggio' ? 'is-active' : ''}" data-w-mode="arpeggio" aria-pressed="${state.mode === 'arpeggio'}">Arpejo</button>
        </div>
        <div class="chord-reading">
          <strong>${esc(chordLabel(root, chord.id))}</strong>
          <span>${chord.degrees.map((d) => esc(d)).join(' · ')}</span>
        </div>
        <div class="chord-notes">
          ${notes.map((note, index) => `<span class="scale-note ${index === 0 ? 'is-tonic' : ''}" data-chord-note="${index}"><small>${esc(chord.degrees[index] || '')}</small><strong>${esc(note.name)}</strong></span>`).join('')}
        </div>
        <p class="widget-desc">${esc(chord.description)}</p>
        <p class="widget-status" data-w-status role="status" aria-live="polite">${esc(state.status)}</p>
        <div class="widget-actions">
          <button type="button" class="btn btn-primary btn-sm" data-w-act="chord-play">${icon('play', { size: 15 })} ${state.mode === 'block' ? 'Ouvir acorde' : 'Ouvir arpejo'}</button>
        </div>
      </div>
    `;
    applyChordHighlight();
    applyChordStatus();
  }

  function stop() {
    if (audio.ctx) audio.stopAll();
    else {
      state.activeNotes = new Set();
      state.status = '';
      applyChordHighlight();
      applyChordStatus();
    }
  }

  async function playChord() {
    try {
      await audio.init();
    } catch (error) {
      safeAudioMessage(error);
      return;
    }
    stop();
    const { root, chord, notes } = data();
    const midi = chordMidi(root.pc, chord.id, 48);
    const label = chordLabel(root, chord.id);
    if (state.mode === 'block') {
      audio.playChord(midi, { duration: 1.85, gain: 0.067, strum: 0.025, release: 0.35, decayFactor: 0.75 });
      state.activeNotes = new Set(midi.map((_, i) => i));
      applyChordHighlight();
      state.status = `Acorde: ${label} (${notes.map((n) => n.name).join(', ')})`;
      applyChordStatus();
      audio.at(1.85, () => { state.activeNotes = new Set(); applyChordHighlight(); });
    } else {
      const total = audio.playArpeggio(midi, { step: 0.17, noteDuration: 0.42, gain: 0.085, release: 0.22, direction: 'up' });
      state.status = `Arpejo: ${label}`;
      applyChordStatus();
      midi.forEach((_, index) => {
        audio.at(index * 0.17, () => { state.activeNotes = new Set([index]); applyChordHighlight(); });
      });
      audio.at(total + 0.1, () => { state.activeNotes = new Set(); applyChordHighlight(); });
    }
  }

  host.addEventListener('click', (event) => {
    const mode = event.target.closest('[data-w-mode]');
    if (mode) {
      if (state.mode === mode.dataset.wMode) return;
      stop();
      state.mode = mode.dataset.wMode;
      render();
      return;
    }
    if (event.target.closest('[data-w-act="chord-play"]')) playChord();
  });

  host.addEventListener('change', (event) => {
    if (event.target.closest('[data-w-root]')) {
      state.rootPc = Number(event.target.value);
      stop();
      render();
    } else if (event.target.closest('[data-w-chord]')) {
      state.chordId = event.target.value;
      stop();
      render();
    }
  });

  render();
  return () => offStop();
}

/* ------------------------------------------------------------------ */
/* Explorador de progressões                                           */
/* ------------------------------------------------------------------ */

function mountProgressionExplorer(host) {
  const DEFAULT_ROOT = 0;
  const state = { rootPc: DEFAULT_ROOT, progId: 'pop', playing: false, activeIndex: -1 };
  const offStop = audio.onStop(() => {
    state.playing = false;
    state.activeIndex = -1;
    updateProgressionUI();
  });

  function data() {
    const root = rootByPc(state.rootPc);
    const prog = PROGRESSIONS_BY_ID[state.progId] || PROGRESSIONS[0];
    const chords = progressionChords(prog, root);
    return { root, prog, chords };
  }

  function updateProgressionUI() {
    host.querySelectorAll('[data-prog-chord-index]').forEach((el) => {
      el.classList.toggle('is-active', Number(el.dataset.progChordIndex) === state.activeIndex);
    });
    const button = host.querySelector('[data-w-act="prog-play"]');
    if (button) {
      button.innerHTML = state.playing
        ? `${icon('stop', { size: 15 })} Parar`
        : `${icon('play', { size: 15 })} Ouvir progressão`;
      button.setAttribute('aria-pressed', String(state.playing));
    }
    const status = host.querySelector('[data-w-status]');
    if (status) {
      status.textContent = state.playing && state.activeIndex >= 0
        ? `Tocando o acorde ${state.activeIndex + 1} de ${data().chords.length}…`
        : '';
    }
  }

  function render() {
    const { root, prog, chords } = data();
    host.innerHTML = `
      <div class="widget progression-widget">
        <div class="widget-head">
          <span class="mini-icon">${icon('wave', { size: 18 })}</span>
          <div>
            <p class="eyebrow">Ouvir e reconhecer</p>
            <h3>Explorador de progressões</h3>
          </div>
        </div>
        <div class="prog-tabs" role="group" aria-label="Escolher progressão">
          ${PROGRESSIONS.map((item) => `<button type="button" class="pill-btn ${item.id === state.progId ? 'is-active' : ''}" data-w-prog="${item.id}" aria-pressed="${item.id === state.progId}" title="${esc(item.name)}">${esc(item.roman)}</button>`).join('')}
        </div>
        <div class="widget-form">
          <label class="field"><span>Tonalidade</span><select data-w-root>${rootOptionsHtml(state.rootPc)}</select></label>
          <p class="field-note">${esc(prog.name)}</p>
        </div>
        <div class="prog-chords" aria-live="polite">
          ${chords.map((chord, index) => `<div class="prog-chord" data-prog-chord-index="${index}"><small>${esc(chord.roman)}</small><strong>${esc(chord.label)}</strong></div>`).join('')}
        </div>
        <p class="widget-desc">${esc(prog.description)}</p>
        <p class="prog-examples">Exemplos: ${prog.songs.map((song) => `<strong>${esc(song.title)}</strong> <span class="muted">(${esc(song.artist)})</span>`).join(' · ')}</p>
        <p class="widget-status" data-w-status role="status" aria-live="polite"></p>
        <div class="widget-actions">
          <button type="button" class="btn btn-primary btn-sm" data-w-act="prog-play" aria-pressed="false">${icon('play', { size: 15 })} Ouvir progressão</button>
        </div>
      </div>
    `;
    updateProgressionUI();
  }

  function stop() {
    if (audio.ctx) audio.stopAll();
    else {
      state.playing = false;
      state.activeIndex = -1;
      updateProgressionUI();
    }
  }

  async function togglePlay() {
    if (state.playing) {
      stop();
      return;
    }
    try {
      await audio.init();
    } catch (error) {
      safeAudioMessage(error);
      return;
    }
    stop();
    const { chords } = data();
    const sequence = chords.map((chord) => [36 + chord.rootPc, ...chord.midi]);
    state.playing = true;
    state.activeIndex = -1;
    updateProgressionUI();
    audio.playChordProgression(sequence, {
      chordDuration: 1.0,
      gap: 0.06,
      when: 0.08,
      gain: 0.058,
      onChord: (index) => {
        state.activeIndex = index;
        updateProgressionUI();
      },
      onEnd: () => {
        state.playing = false;
        state.activeIndex = -1;
        updateProgressionUI();
      },
    });
  }

  host.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.wProg) {
      if (state.progId === button.dataset.wProg) return;
      stop();
      state.progId = button.dataset.wProg;
      render();
      return;
    }
    if (button.dataset.wAct === 'prog-play') togglePlay();
  });

  host.addEventListener('change', (event) => {
    const select = event.target.closest('[data-w-root]');
    if (!select) return;
    stop();
    state.rootPc = Number(select.value);
    render();
  });

  render();
  return () => offStop();
}

/* ------------------------------------------------------------------ */
/* Explorador do ciclo das quintas                                     */
/* ------------------------------------------------------------------ */

function mountCircleExplorer(host) {
  const keys = circleMajorKeys();
  const state = { selectedPc: 0, showCamelot: false, status: '' };

  function selectedKey() {
    return keys.find((key) => key.rootPc === state.selectedPc) || keys[0];
  }

  function setStatus(text) {
    state.status = text || '';
    const el = host.querySelector('[data-w-status]');
    if (el) el.textContent = state.status;
  }

  function render() {
    const key = selectedKey();
    const rel = relativeKey(key.code);
    const signature = keySignatureInfo(key.rootInput, 'major');
    const notes = scaleNotes(key.rootInput, 'major');
    const nodes = keys.map((item, index) => {
      const angle = ((-90 + index * 30) * Math.PI) / 180;
      const x = 50 + Math.cos(angle) * 38;
      const y = 50 + Math.sin(angle) * 38;
      const selected = item.rootPc === state.selectedPc;
      const primary = state.showCamelot ? item.code : item.rootName;
      const secondary = state.showCamelot ? item.rootName : item.code;
      return `<button type="button" class="circle-node ${selected ? 'is-selected' : ''}" data-circle-pc="${item.rootPc}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" aria-label="${esc(item.name)}, Camelot ${item.code}. Clique para ver detalhes." aria-pressed="${selected}"><strong>${esc(primary)}</strong><small>${esc(secondary)}</small></button>`;
    }).join('');
    host.innerHTML = `
      <div class="widget circle-widget">
        <div class="widget-head">
          <span class="mini-icon">${icon('target', { size: 18 })}</span>
          <div>
            <p class="eyebrow">Clique em uma tonalidade</p>
            <h3>Ciclo das quintas</h3>
          </div>
        </div>
        <div class="circle-stage-wrap">
          <div class="circle-stage">
            <svg class="circle-svg" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="38" class="circle-ring"/>
              <circle cx="50" cy="50" r="23.5" class="circle-ring inner"/>
              <line x1="50" y1="2" x2="50" y2="62" class="circle-axis"/>
            </svg>
            ${nodes}
            <div class="circle-center" aria-live="polite">
              <span class="eyebrow">selecionado</span>
              <strong>${esc(key.rootName)}</strong>
              <small>maior · ${esc(key.code)}</small>
            </div>
          </div>
        </div>
        <div class="circle-info">
          <div class="circle-info-grid">
            <div><span class="eyebrow">Tonalidade maior</span><strong>${esc(key.name)}</strong></div>
            <div><span class="eyebrow">Relativo menor</span><strong>${esc(rel ? rel.name : '—')} · ${esc(rel ? rel.code : '')}</strong></div>
            <div><span class="eyebrow">Armadura</span><strong>${esc(signature.text)}</strong></div>
            <div><span class="eyebrow">Camelot</span><strong>${esc(key.code)}${rel ? ` / ${esc(rel.code)}` : ''}</strong></div>
          </div>
          <div class="note-row small">${notes.map((note, index) => `<span class="note-chip ${index === 0 ? 'is-tonic' : ''}">${esc(note.name)}</span>`).join('')}</div>
          <p class="widget-desc">Horário: +1 quinta (mais sustenidos). Anti-horário: −1 quinta (mais bemóis). As tonalidades vizinhas compartilham quase todas as notas.</p>
          <p class="widget-status" data-w-status role="status" aria-live="polite">${esc(state.status)}</p>
          <div class="widget-actions">
            <button type="button" class="btn btn-primary btn-sm" data-w-act="circle-tonic">${icon('play', { size: 15 })} Tônica</button>
            <button type="button" class="btn btn-ghost btn-sm" data-w-act="circle-scale">${icon('keyboard', { size: 15 })} Escala</button>
            <button type="button" class="btn btn-ghost btn-sm" data-w-act="circle-toggle">${state.showCamelot ? 'Exibir nomes' : 'Destacar Camelot'}</button>
          </div>
        </div>
      </div>
    `;
  }

  async function playTonic() {
    try {
      await audio.init();
    } catch (error) {
      safeAudioMessage(error);
      return;
    }
    const key = selectedKey();
    audio.stopAll();
    audio.playChord(chordMidi(key.rootPc, 'major', 48), { duration: 1.8, gain: 0.075, release: 0.35, decayFactor: 0.8, strum: 0.02 });
    setStatus(`Tocando a tônica de ${key.name}.`);
    audio.at(1.8, () => setStatus(''));
  }

  async function playScale() {
    try {
      await audio.init();
    } catch (error) {
      safeAudioMessage(error);
      return;
    }
    const key = selectedKey();
    audio.stopAll();
    const startMidi = 60 + key.rootPc;
    const seq = SCALES.major.intervals.map((semi) => startMidi + semi);
    audio.playSequence(seq, { step: 0.24, noteDuration: 0.32, gain: 0.075 });
    setStatus(`Tocando ${key.name}.`);
    audio.at(seq.length * 0.24 + 0.15, () => setStatus(''));
  }

  host.addEventListener('click', (event) => {
    const node = event.target.closest('[data-circle-pc]');
    if (node) {
      if (audio.ctx) audio.stopAll();
      state.selectedPc = Number(node.dataset.circlePc);
      state.status = '';
      render();
      return;
    }
    const button = event.target.closest('button[data-w-act]');
    if (!button) return;
    const action = button.dataset.wAct;
    if (action === 'circle-tonic') playTonic();
    else if (action === 'circle-scale') playScale();
    else if (action === 'circle-toggle') {
      if (audio.ctx) audio.stopAll();
      state.showCamelot = !state.showCamelot;
      state.status = '';
      render();
    }
  });

  render();
  return () => {};
}

/* ------------------------------------------------------------------ */
/* Laboratório de graus (ouvido relativo)                              */
/* ------------------------------------------------------------------ */

function mountDegreeTrainer(host) {
  const poolByMode = {
    essential: [0, 2, 4],
    full: [0, 1, 2, 3, 4, 5, 6],
  };
  const SCALE = SCALES.major;
  const state = {
    mode: 'essential',
    target: null,
    answered: false,
    selected: null,
    sessionTotal: 0,
    sessionCorrect: 0,
  };

  function pool() {
    return poolByMode[state.mode] || poolByMode.essential;
  }

  function degreeName(index) {
    const label = SCALE.degrees[index];
    const note = scaleNotes('C', 'major')[index];
    return `${index + 1}º grau (${note.name})`;
  }

  function noteForTarget() {
    return scaleNotes('C', 'major')[state.target];
  }

  function render() {
    const stats = getState().ear.degree || { trials: 0, correct: 0 };
    const acc = stats.trials ? Math.round((stats.correct / stats.trials) * 100) : 0;
    const targetName = state.target !== null ? noteForTarget().name : '';
    const options = pool().map((degree) => {
      const note = scaleNotes('C', 'major')[degree];
      const cls = [];
      if (state.answered) {
        if (degree === state.target) cls.push('is-correct');
        else if (degree === state.selected) cls.push('is-wrong');
      } else if (degree === state.selected) cls.push('is-selected');
      return `<button type="button" class="degree-option ${cls.join(' ')}" data-deg-index="${degree}" ${state.answered || state.target === null ? 'disabled' : ''}>
        <strong>${degree + 1}</strong><span>${esc(note.name)}</span>
      </button>`;
    }).join('');

    let stage = '';
    if (state.target === null) {
      stage = `<div class="degree-prompt"><span class="degree-prompt-icon">${icon('ear', { size: 24 })}</span><p>Toque em começar. A tríade de Dó maior soa primeiro; depois, uma nota da escala. Descubra qual grau ela é.</p></div>`;
    } else if (!state.answered) {
      stage = `<div class="degree-playing"><span class="pulse-dot"></span><strong>Ouça a tríade e a nota-alvo</strong><small>Qual grau da escala de Dó maior é a segunda nota?</small></div>`;
    } else {
      const ok = state.selected === state.target;
      stage = `<div class="degree-feedback ${ok ? 'is-correct' : 'is-wrong'}" role="status" aria-live="polite">
        <span class="feedback-icon">${icon(ok ? 'checkCircle' : 'alert', { size: 22 })}</span>
        <div><strong>${ok ? 'Isso!' : 'Quase!'}</strong><p>A nota era <strong>${esc(targetName)}</strong> — ${esc(degreeName(state.target))}.</p></div>
      </div>`;
    }

    const started = state.target !== null;
    host.innerHTML = `
      <div class="widget degree-widget">
        <div class="widget-head">
          <span class="mini-icon">${icon('ear', { size: 18 })}</span>
          <div>
            <p class="eyebrow">Laboratório de ouvido relativo</p>
            <h3>Que grau você ouviu?</h3>
          </div>
        </div>
        <p class="widget-desc">A tônica é Dó maior. Você ouve a tríade (Dó–Mi–Sol) e depois uma nota. Identifique o grau. Comece com 1, 3 e 5.</p>
        <div class="trainer-top">
          <div class="segmented small" role="group" aria-label="Nível do laboratório de graus">
            <button type="button" class="segmented-btn ${state.mode === 'essential' ? 'is-active' : ''}" data-deg-mode="essential" aria-pressed="${state.mode === 'essential'}">Essenciais (1, 3, 5)</button>
            <button type="button" class="segmented-btn ${state.mode === 'full' ? 'is-active' : ''}" data-deg-mode="full" aria-pressed="${state.mode === 'full'}">Escala maior (1–7)</button>
          </div>
          <span class="stat-chip">${icon('target', { size: 14 })} Tônica: Dó</span>
        </div>
        <div class="degree-stage">
          ${stage}
          <div class="degree-options" role="group" aria-label="Escolha o grau da nota">
            ${started ? options : ''}
          </div>
        </div>
        <div class="trainer-actions">
          ${!started
            ? `<button type="button" class="btn btn-primary" data-deg-action="start">${icon('play', { size: 16 })} Começar</button>`
            : state.answered
              ? `<button type="button" class="btn btn-primary" data-deg-action="next">${icon('arrowRight', { size: 16 })} Próxima nota</button><button type="button" class="btn btn-ghost" data-deg-action="replay">${icon('rotate', { size: 16 })} Ouvir de novo</button>`
              : `<button type="button" class="btn btn-ghost" data-deg-action="replay">${icon('rotate', { size: 16 })} Ouvir de novo</button>`}
        </div>
        <div class="trainer-stats">
          <span>${icon('chart', { size: 14 })} Histórico: <strong>${stats.trials ? fmtPercent(acc) : '—'}</strong>${stats.trials ? ` em ${fmtNumber(stats.trials)} ${stats.trials === 1 ? 'nota' : 'notas'}` : ''}</span>
          <span>${icon('sparkles', { size: 14 })} Nesta prática: <strong>${state.sessionCorrect}</strong> de <strong>${state.sessionTotal}</strong></span>
        </div>
      </div>
    `;
  }

  function newTarget() {
    const options = pool().filter((item) => item !== state.target);
    const picks = options.length ? options : pool();
    state.target = picks[Math.floor(Math.random() * picks.length)];
    state.answered = false;
    state.selected = null;
    render();
    playCurrent();
  }

  async function playCurrent() {
    if (state.target === null) return;
    try {
      await audio.init();
    } catch (error) {
      safeAudioMessage(error);
      return;
    }
    audio.stopAll();
    const semis = SCALE.intervals[state.target];
    audio.playChord([60, 64, 67], { when: 0.03, duration: 0.85, gain: 0.055, release: 0.3, decayFactor: 0.75, strum: 0.012 });
    audio.playKey(72 + semis, { when: 1.08, duration: 1.15, gain: 0.105, release: 0.4, decayFactor: 0.6 });
  }

  function answer(index) {
    if (state.target === null || state.answered) return;
    state.answered = true;
    state.selected = index;
    const correct = index === state.target;
    state.sessionTotal += 1;
    if (correct) state.sessionCorrect += 1;
    updateState((storeState) => {
      const degree = storeState.ear.degree || (storeState.ear.degree = { trials: 0, correct: 0 });
      degree.trials += 1;
      if (correct) degree.correct += 1;
      addActivity(storeState, 'ear');
    });
    render();
  }

  function resetWithMode(mode) {
    if (state.mode === mode) return;
    if (audio.ctx) audio.stopAll();
    state.mode = mode;
    state.target = null;
    state.answered = false;
    state.selected = null;
    state.sessionTotal = 0;
    state.sessionCorrect = 0;
    render();
  }

  host.addEventListener('click', (event) => {
    const modeButton = event.target.closest('[data-deg-mode]');
    if (modeButton) {
      resetWithMode(modeButton.dataset.degMode);
      return;
    }
    const option = event.target.closest('[data-deg-index]');
    if (option) {
      answer(Number(option.dataset.degIndex));
      return;
    }
    const action = event.target.closest('[data-deg-action]')?.dataset.degAction;
    if (action === 'start' || action === 'next') newTarget();
    else if (action === 'replay') playCurrent();
  });

  render();
  return () => {};
}

/* ------------------------------------------------------------------ */
/* Montagem                                                            */
/* ------------------------------------------------------------------ */

export function mountTheoryWidgets(page, lesson) {
  const cleanups = [];
  page.querySelectorAll('[data-widget-index]').forEach((slot) => {
    const index = Number(slot.dataset.widgetIndex);
    const section = lesson.sections?.[index];
    const widget = section?.widget;
    if (!widget) return;
    try {
      let cleanup = () => {};
      switch (widget.type) {
        case 'scaleExplorer':
          cleanup = mountScaleExplorer(slot, widget.config || {});
          break;
        case 'intervalExplorer':
          cleanup = mountIntervalExplorer(slot);
          break;
        case 'chordExplorer':
          cleanup = mountChordExplorer(slot);
          break;
        case 'progressionExplorer':
          cleanup = mountProgressionExplorer(slot);
          break;
        case 'circleExplorer':
          cleanup = mountCircleExplorer(slot);
          break;
        case 'degreeTrainer':
          cleanup = mountDegreeTrainer(slot);
          break;
        default:
          slot.innerHTML = '<div class="widget widget-error">Este laboratório ainda não está disponível.</div>';
      }
      cleanups.push(cleanup);
    } catch (error) {
      console.error(error);
      slot.innerHTML = '<div class="widget widget-error">Não foi possível carregar este laboratório.</div>';
    }
  });
  return () => cleanups.forEach((fn) => { try { fn?.(); } catch { /* noop */ } });
}
