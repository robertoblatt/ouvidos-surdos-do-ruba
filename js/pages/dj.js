import { audio } from '../audio.js';
import { icon, esc, toast, fmtNumber, fmtPercent, plural } from '../components.js';
import { getState, updateState, addActivity } from '../store.js';
import {
  CAMELOT_KEYS,
  camelotByCode,
  camelotByRoot,
  compatibleKeys,
  relativeKey,
  signatureTextForKey,
  scaleNotes,
  chordMidi,
  rootByPc,
  degreeChords,
} from '../music.js';
import { createGrooveLoop } from '../earAudio.js';

const VALID_TABS = ['camelot', 'ritmo', 'tom'];

const BPM_LEVELS = {
  facil: { id: 'facil', label: 'Fácil', min: 80, max: 112, tolerance: 3, note: 'Faixa de 80–112 BPM · tolerância de ±3 BPM' },
  medio: { id: 'medio', label: 'Médio', min: 88, max: 132, tolerance: 2, note: 'Faixa de 88–132 BPM · tolerância de ±2 BPM' },
  dificil: { id: 'dificil', label: 'Difícil', min: 84, max: 150, tolerance: 1, note: 'Faixa de 84–150 BPM · tolerância de ±1 BPM' },
};

const KEY_ROOTS = [0, 2, 4, 5, 7, 9, 10, 11];

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function fmtBpm(value, digits = 1) {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function formatError(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${value.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} BPM`;
}

function camelotChordsFor(key) {
  return chordMidi(key.rootPc, key.mode === 'major' ? 'major' : 'minor', 48);
}

function targetKeyLabel(rootPc, mode) {
  return camelotByRoot(rootPc, mode)?.name || `${rootPc} ${mode}`;
}

function buildKeyChallenge(level) {
  const rootPc = KEY_ROOTS[Math.floor(Math.random() * KEY_ROOTS.length)];
  const mode = Math.random() < 0.5 ? 'major' : 'minor';
  const target = camelotByRoot(rootPc, mode);
  let options;
  if (level === 'mode') {
    options = [
      { id: 'major', label: 'Maior', hint: 'clima mais aberto e luminoso', mode: 'major' },
      { id: 'minor', label: 'Menor', hint: 'clima mais melancólico ou fechado', mode: 'minor' },
    ];
  } else {
    const relative = camelotByRoot((rootPc + (mode === 'major' ? 9 : 3)) % 12, mode === 'major' ? 'minor' : 'major');
    const parallel = camelotByRoot(rootPc, mode === 'major' ? 'minor' : 'major');
    const neighbourPc = (rootPc + (Math.random() < 0.5 ? 7 : 5)) % 12;
    const neighbour = camelotByRoot(neighbourPc, mode);
    const raw = [
      { rootPc, mode, label: target?.name || '' },
      { rootPc: relative?.rootPc ?? 0, mode: relative?.mode || 'major', label: relative?.name || '' },
      { rootPc: parallel?.rootPc ?? 0, mode: parallel?.mode || 'major', label: parallel?.name || '' },
      { rootPc: neighbour?.rootPc ?? 0, mode: neighbour?.mode || 'major', label: neighbour?.name || '' },
    ];
    const seen = new Set();
    const unique = raw.filter((item) => {
      const key = `${item.rootPc}:${item.mode}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    // Em casos raros (por exemplo, relativo = vizinho), completa com outra tonalidade.
    for (let extra = 0; unique.length < 4 && extra < 12; extra += 1) {
      const pc = (rootPc + 2 + extra) % 12;
      const key = `${pc}:${mode}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push({ rootPc: pc, mode, label: targetKeyLabel(pc, mode) });
      }
    }
    options = shuffle(unique.map((item) => ({
      ...item,
      id: `${item.rootPc}:${item.mode}`,
      label: item.label,
      hint: '',
      correct: item.rootPc === rootPc && item.mode === mode,
    })));
  }
  return {
    rootPc,
    mode,
    targetName: target?.name || '',
    targetCode: target?.code || '',
    options,
  };
}

function keyProgression(target) {
  const root = rootByPc(target.rootPc);
  if (target.mode === 'major') {
    return degreeChords(root, ['major', 'major', 'major', 'major'], [0, 3, 4, 0], 'major');
  }
  return degreeChords(root, ['minor', 'minor', 'major', 'minor'], [0, 3, 4, 0], 'minor');
}

function tapDotsHtml(taps) {
  const shown = Math.min(8, taps.length);
  return Array.from({ length: 8 }, (_, i) => `<span class="tap-dot ${i < shown ? 'is-on' : ''}"></span>`).join('');
}

function bpmFromTaps(times) {
  if (!times || times.length < 4) return null;
  const recent = times.length > 16 ? times.slice(-16) : times;
  const intervals = [];
  for (let i = 1; i < recent.length; i += 1) {
    const seconds = (recent[i] - recent[i - 1]) / 1000;
    if (seconds > 0.15 && seconds < 2.5) intervals.push(seconds);
  }
  if (intervals.length < 3) return null;
  intervals.sort((a, b) => a - b);
  const trimmed = intervals.length >= 7 ? intervals.slice(1, -1) : intervals;
  const avg = trimmed.reduce((sum, value) => sum + value, 0) / trimmed.length;
  return avg > 0 ? 60 / avg : null;
}

export function renderDj(root, _ctx, tabParam, query = {}) {
  document.title = 'DJ & mixagem · Teoria Musical';
  let activeTab = VALID_TABS.includes(tabParam) ? tabParam : 'camelot';
  let selectedCode = camelotByCode(query.key) ? String(query.key).toUpperCase() : '8B';
  let alive = true;
  let bpmRequest = 0;
  let keyRequest = 0;

  root.innerHTML = `
    <div class="page dj-page">
      <header class="page-head dj-head">
        <div>
          <p class="eyebrow">DJ &amp; mixagem</p>
          <h1>Da teoria à cabine</h1>
          <p class="lead">Entenda a roda Camelot, treine a percepção de pulso e de tonalidade e chegue às suas músicas com mais consciência — sem depender só do número na tela.</p>
        </div>
        <div class="dj-head-badge">${icon('disc', { size: 19 })}<span><strong>Harmonia + ritmo</strong><small>habilidades treináveis</small></span></div>
      </header>

      <div class="dj-tabs" role="tablist" aria-label="Ferramentas de DJ">
        <button type="button" class="dj-tab" id="dj-tab-camelot" role="tab" data-dj-tab="camelot" aria-controls="dj-panel" aria-selected="false" tabindex="-1">
          ${icon('disc', { size: 19 })}<span><strong>Roda Camelot</strong><small>tons e transições</small></span>
        </button>
        <button type="button" class="dj-tab" id="dj-tab-ritmo" role="tab" data-dj-tab="ritmo" aria-controls="dj-panel" aria-selected="false" tabindex="-1">
          ${icon('wave', { size: 19 })}<span><strong>Ritmo &amp; BPM</strong><small>sinta o pulso</small></span>
        </button>
        <button type="button" class="dj-tab" id="dj-tab-tom" role="tab" data-dj-tab="tom" aria-controls="dj-panel" aria-selected="false" tabindex="-1">
          ${icon('ear', { size: 19 })}<span><strong>Tom &amp; percepção</strong><small>maior, menor e tônica</small></span>
        </button>
      </div>

      <div id="dj-panel" class="dj-panel" role="tabpanel" tabindex="0"></div>

      <footer class="page-footer">
        <span>${icon('info', { size: 14 })} BPM e tom de músicas reais são estimativas — confira na seção Músicas.</span>
        <span>Treine devagar. O ouvido aprende com repetição, não com pressa.</span>
      </footer>
    </div>
  `;

  const page = root.querySelector('.dj-page');
  const panel = page.querySelector('#dj-panel');
  const tabButtons = [...page.querySelectorAll('[data-dj-tab]')];

  const bpmCache = new Map();
  const bpmState = {
    level: 'medio',
    phase: 'idle', // idle | loading | listening | answered
    target: null,
    taps: [],
    playing: false,
    result: null,
  };

  const camelotState = { selectedCode, status: '' };

  const keyState = {
    level: 'mode',
    phase: 'idle', // idle | listening | answered
    challenge: null,
    selected: null,
    playing: false,
    streak: 0,
    result: null,
  };

  /* ---------------------------------------------------------------- */
  /* Camelot                                                           */
  /* ---------------------------------------------------------------- */

  function setCamelotStatus(text) {
    camelotState.status = text || '';
    const el = panel.querySelector('#camelot-status');
    if (el) el.textContent = camelotState.status;
  }

  function updateUrl() {
    try {
      if (activeTab === 'camelot') history.replaceState(null, '', `#/dj/camelot?key=${encodeURIComponent(camelotState.selectedCode)}`);
      else history.replaceState(null, '', `#/dj/${activeTab}`);
    } catch {
      // histórico indisponível (ex.: ambiente de teste restrito)
    }
  }

  function selectCamelot(code) {
    const key = camelotByCode(code);
    if (!key) return;
    if (audio.ctx) audio.stopAll();
    camelotState.selectedCode = key.code;
    camelotState.status = '';
    updateUrl();
    renderPanel();
  }

  function wheelHtml(key, compat) {
    const strong = new Set(compat.strong.map((item) => item.code));
    const energy = new Set(compat.energy.map((item) => item.code));
    const diagonal = new Set(compat.diagonal.map((item) => item.code));
    const nodes = CAMELOT_KEYS.map((item) => {
      const slot = ((item.number - 8 + 12) % 12);
      const angle = ((-90 + slot * 30) * Math.PI) / 180;
      const radius = item.letter === 'B' ? 40 : 27.5;
      const x = 50 + Math.cos(angle) * radius;
      const y = 50 + Math.sin(angle) * radius;
      const classes = ['camelot-node', item.letter === 'B' ? 'is-major' : 'is-minor'];
      if (item.code === key.code) classes.push('is-selected');
      else if (strong.has(item.code)) classes.push('is-strong');
      else if (energy.has(item.code)) classes.push('is-energy');
      else if (diagonal.has(item.code)) classes.push('is-diagonal');
      return `<button type="button" class="${classes.join(' ')}" data-select-key="${item.code}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" aria-label="${esc(item.name)}, Camelot ${item.code}. Selecionar." aria-pressed="${item.code === key.code}">
        <strong>${item.code}</strong><small>${esc(item.rootName)}</small>
      </button>`;
    }).join('');
    return `<div class="camelot-wheel-wrap">
      <div class="camelot-wheel">
        <svg class="camelot-svg" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="40" class="camelot-ring outer"/>
          <circle cx="50" cy="50" r="27.5" class="camelot-ring inner"/>
          <circle cx="50" cy="50" r="16" class="camelot-ring core"/>
        </svg>
        ${nodes}
        <div class="wheel-center" aria-live="polite">
          <span>Camelot</span>
          <strong>${esc(key.code)}</strong>
          <small>${esc(key.name)}</small>
        </div>
      </div>
      <div class="wheel-rings">
        <span><i class="ring-swatch outer"></i> B · maior (anel externo)</span>
        <span><i class="ring-swatch inner"></i> A · menor (anel interno)</span>
      </div>
    </div>`;
  }

  function compatGroupHtml(title, subtitle, items) {
    const entries = items.filter(Boolean);
    if (!entries.length) return '';
    return `<div class="compat-group">
      <h4>${title}</h4>
      <p class="compat-note">${subtitle}</p>
      <div class="compat-chips">
        ${entries.map((item) => `<button type="button" class="compat-chip" data-select-key="${item.code}">
          <strong>${esc(item.code)}</strong>
          <span>${esc(item.key?.name || '')}</span>
          <small>${esc(item.role)}</small>
        </button>`).join('')}
      </div>
    </div>`;
  }

  function camelotHtml() {
    const key = camelotByCode(camelotState.selectedCode) || camelotByCode('8B');
    const rel = relativeKey(key.code);
    const compat = compatibleKeys(key.code);
    const notes = scaleNotes(key.rootInput, key.mode === 'major' ? 'major' : 'minorNatural');
    const strongWithoutSame = compat.strong.filter((item) => item.code !== key.code);
    const strongOthers = [
      { code: key.code, key, role: 'Mesmo tom (você está aqui)' },
      ...strongWithoutSame,
    ];
    return `<div class="dj-camelot-layout">
      <section class="card wheel-card" aria-labelledby="wheel-title">
        <div class="dj-card-head">
          <div><p class="eyebrow">Mapa harmônico</p><h2 id="wheel-title">Roda Camelot</h2></div>
          <span class="source-badge">${icon('target', { size: 14 })} 24 tons</span>
        </div>
        <p class="muted small">Clique em uma posição para ver o tom, ouvir a tônica e descobrir os próximos tons compatíveis. O destaque mostra os movimentos seguros (azul), de energia (âmbar) e as diagonais (contorno tracejado).</p>
        ${wheelHtml(key, compat)}
        <div class="wheel-legend">
          <span><i class="legend-dot is-selected"></i> selecionado</span>
          <span><i class="legend-dot is-strong"></i> seguro</span>
          <span><i class="legend-dot is-energy"></i> energia</span>
          <span><i class="legend-dot is-diagonal"></i> diagonal</span>
        </div>
      </section>
      <div class="camelot-side">
        <section class="card camelot-info-card" aria-labelledby="key-info-title">
          <div class="camelot-selected">
            <span class="camelot-code">${esc(key.code)}</span>
            <div><h2 id="key-info-title">${esc(key.name)}</h2><p>Relativo: <strong>${esc(rel?.name || '—')}</strong> (${esc(rel?.code || '—')})</p></div>
          </div>
          <div class="camelot-facts">
            <span>${icon('keyboard', { size: 15 })} ${esc(signatureTextForKey(key))}</span>
            <span>${icon('music', { size: 15 })} ${notes.map((note) => esc(note.name)).join(' · ')}</span>
          </div>
          <div class="widget-actions">
            <button type="button" class="btn btn-primary btn-sm" data-camelot-audio="tonic">${icon('play', { size: 15 })} Ouvir tônica</button>
            <button type="button" class="btn btn-ghost btn-sm" data-camelot-audio="relative">${icon('play', { size: 15 })} Ouvir relativo</button>
          </div>
          <p class="widget-status" id="camelot-status" role="status" aria-live="polite"></p>
        </section>
        <section class="card compat-card" aria-labelledby="compat-title">
          <div class="dj-card-head"><div><p class="eyebrow">A partir de ${esc(key.code)}</p><h2 id="compat-title">Próximos movimentos</h2></div></div>
          ${compatGroupHtml('Movimentos seguros', 'Mesmo tom, relativo e vizinhos na mesma letra.', strongOthers)}
          ${compatGroupHtml('Energia', 'Dois passos na mesma letra: o tônico sobe ou desce um tom.', compat.energy)}
          ${compatGroupHtml('Diagonais', 'Trocam letra e número ao mesmo tempo. Podem soar muito bem — teste de ouvido.', compat.diagonal)}
        </section>
      </div>
    </div>`;
  }

  async function playCamelotAudio(kind) {
    const key = camelotByCode(camelotState.selectedCode);
    if (!key) return;
    const target = kind === 'relative' ? relativeKey(key.code) : key;
    if (!target) return;
    try {
      await audio.init();
    } catch (error) {
      console.error(error);
      toast('Não consegui iniciar o áudio.', 'error');
      return;
    }
    if (!alive || activeTab !== 'camelot') return;
    audio.stopAll();
    const notes = [36 + target.rootPc, ...camelotChordsFor(target)];
    audio.playChord(notes, { duration: 1.85, gain: 0.058, release: 0.35, decayFactor: 0.8, strum: 0.022 });
    setCamelotStatus(`Tocando a tônica de ${target.name}.`);
    audio.at(1.85, () => { if (alive && activeTab === 'camelot') setCamelotStatus(''); });
  }

  /* ---------------------------------------------------------------- */
  /* Ritmo & BPM                                                       */
  /* ---------------------------------------------------------------- */

  function getGroove(bpm) {
    if (!bpmCache.has(bpm)) bpmCache.set(bpm, createGrooveLoop(bpm, { seed: (bpm * 7919 + 13) >>> 0 }));
    return bpmCache.get(bpm);
  }

  function randomBpm(level) {
    const range = BPM_LEVELS[level] || BPM_LEVELS.medio;
    return Math.round(range.min + Math.random() * (range.max - range.min));
  }

  function updateTapUI() {
    const count = panel.querySelector('#bpm-tap-count');
    if (count) count.textContent = `${bpmState.taps.length} ${plural(bpmState.taps.length, 'toque', 'toques')}`;
    const dots = panel.querySelector('#bpm-tap-dots');
    if (dots) dots.innerHTML = tapDotsHtml(bpmState.taps);
    const check = panel.querySelector('[data-bpm-check]');
    if (check) check.disabled = bpmState.taps.length < 4;
  }

  function bpmChallengeHtml() {
    const level = BPM_LEVELS[bpmState.level];
    if (bpmState.phase === 'idle') {
      return `<div class="dj-idle">
        <div class="groove-orb">${icon('wave', { size: 30 })}</div>
        <h3>Um groove escondido. Um pulso para descobrir.</h3>
        <p>Ouça a bateria e marque o tempo com o botão ou a barra de espaço. O BPM fica escondido até você conferir.</p>
        <button type="button" class="btn btn-primary btn-lg" data-bpm-start>${icon('play', { size: 18 })} Começar desafio</button>
      </div>`;
    }
    if (bpmState.phase === 'loading') {
      return `<div class="challenge-loading" role="status"><span class="spinner big" aria-hidden="true"></span><p>Preparando o groove…</p></div>`;
    }
    if (bpmState.phase === 'answered' && bpmState.result) {
      const result = bpmState.result;
      return `<div class="bpm-result ${result.success ? 'is-correct' : 'is-wrong'}" role="status" aria-live="polite">
        <span class="result-icon">${icon(result.success ? 'checkCircle' : 'alert', { size: 28 })}</span>
        <p class="eyebrow">${result.success ? 'BPM na mosca' : 'Quase!'}</p>
        <h3>${result.success ? 'Seu ouvido pegou o pulso.' : 'A marcação ficou um pouco longe.'}</h3>
        <div class="result-grid">
          <div><span>Groove</span><strong>${fmtBpm(bpmState.target, 0)} BPM</strong></div>
          <div><span>Sua marcação</span><strong>${fmtBpm(result.computed)} BPM</strong></div>
          <div><span>Erro</span><strong>${fmtBpm(result.error)} BPM</strong></div>
        </div>
        <p class="result-note">${result.success
          ? `Dentro da tolerância de ±${level.tolerance} BPM do nível ${level.label.toLowerCase()}.`
          : `A tolerância deste nível é de ±${level.tolerance} BPM. Ouça o groove de novo e tente marcar cada tempo com calma.`}</p>
        <button type="button" class="btn btn-primary" data-bpm-new>${icon('rotate', { size: 17 })} Novo desafio</button>
      </div>`;
    }
    const playing = bpmState.playing;
    return `<div class="bpm-live">
      <div class="bpm-display">
        <span class="eyebrow">BPM do groove</span>
        <strong class="bpm-hidden" aria-label="BPM escondido">???</strong>
        <small class="${playing ? 'is-on' : ''}">${playing ? 'tocando agora' : 'groove pausado'}</small>
      </div>
      <div class="groove-visual ${playing ? 'is-playing' : ''}" aria-hidden="true">
        <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
      </div>
      <div class="tap-zone">
        <button type="button" class="tap-pad" data-bpm-tap ${playing ? '' : 'disabled'}>
          <span class="tap-pad-ring"></span>
          <strong>TAP</strong>
          <small>toque no tempo</small>
        </button>
        <div class="tap-info">
          <span id="bpm-tap-count">${bpmState.taps.length} ${plural(bpmState.taps.length, 'toque', 'toques')}</span>
          <div class="tap-dots" id="bpm-tap-dots">${tapDotsHtml(bpmState.taps)}</div>
          <small>${playing ? 'Toque pelo menos 4 vezes e confira.' : 'Toque em “Ouvir groove” para continuar.'}</small>
        </div>
      </div>
      <div class="bpm-actions">
        <button type="button" class="btn btn-ghost" data-bpm-toggle>${playing ? `${icon('pause', { size: 16 })} Parar groove` : `${icon('play', { size: 16 })} Ouvir groove`}</button>
        <button type="button" class="btn btn-primary" data-bpm-check ${bpmState.taps.length >= 4 ? '' : 'disabled'}>${icon('target', { size: 16 })} Conferir BPM</button>
      </div>
      <p class="shortcut-hint">${icon('keyboard', { size: 14 })} Dica: use a barra de espaço como “TAP” enquanto o groove toca.</p>
    </div>`;
  }

  function bpmStatsHtml() {
    const bpm = getState().dj.bpm;
    const accuracy = bpm.rounds ? Math.round((bpm.correct / bpm.rounds) * 100) : 0;
    return `<div class="dj-stats">
      <div><span>Rodadas</span><strong>${fmtNumber(bpm.rounds)}</strong></div>
      <div><span>Acertos</span><strong>${bpm.rounds ? fmtPercent(accuracy) : '—'}</strong></div>
      <div><span>Melhor erro</span><strong>${formatError(bpm.bestError)}</strong></div>
      <div><span>Último erro</span><strong>${formatError(bpm.lastError)}</strong></div>
    </div>`;
  }

  function bpmTabHtml() {
    const level = BPM_LEVELS[bpmState.level];
    return `<div class="dj-two-col">
      <section class="card dj-challenge" aria-labelledby="bpm-title">
        <div class="dj-card-head">
          <div><p class="eyebrow">Exercício de pulso</p><h2 id="bpm-title">Desafio de BPM</h2></div>
          <span class="source-badge">${icon('wave', { size: 14 })} sem metrônomo</span>
        </div>
        <p class="muted small">O groove sintético tem um BPM secreto. Sinta o pulso, marque o tempo e confira sua estimativa. A tolerância muda conforme a dificuldade.</p>
        <div class="dj-toolbar">
          <span class="eyebrow">Dificuldade</span>
          <div class="segmented small" role="group" aria-label="Dificuldade do desafio de BPM">
            ${Object.values(BPM_LEVELS).map((item) => `<button type="button" class="segmented-btn ${item.id === bpmState.level ? 'is-active' : ''}" data-bpm-level="${item.id}" aria-pressed="${item.id === bpmState.level}">${item.label}</button>`).join('')}
          </div>
          <small class="toolbar-sub">${level.note}</small>
        </div>
        <div id="bpm-challenge-body">${bpmChallengeHtml()}</div>
      </section>
      <aside class="dj-side">
        <section class="card stats-card">
          <div class="dj-card-head"><div><p class="eyebrow">Seu histórico</p><h2>BPM &amp; ritmo</h2></div></div>
          ${bpmStatsHtml()}
        </section>
        <section class="card explain-card">
          <div class="dj-card-head"><div><p class="eyebrow">Como fazer</p><h2>Ouvir, sentir, marcar</h2></div></div>
          <ol class="step-list">
            <li><strong>Ouça o groove inteiro</strong> antes de começar a marcar. Deixe o pulso entrar.</li>
            <li><strong>Marque cada tempo</strong> com o botão TAP ou a barra de espaço. Não precisa ser perfeito — a média dos toques é o que conta.</li>
            <li><strong>Confira</strong> o BPM real e compare com sua marcação. Repita com calma.</li>
          </ol>
          <p class="tiny-note">${icon('info', { size: 14 })} O groove é gerado por síntese original. Em músicas reais, o BPM pode variar ao longo da faixa.</p>
        </section>
      </aside>
    </div>`;
  }

  async function startBpmChallenge() {
    if (!alive) return;
    const req = ++bpmRequest;
    if (audio.ctx) audio.stopAll();
    bpmState.phase = 'loading';
    bpmState.playing = false;
    bpmState.target = randomBpm(bpmState.level);
    bpmState.taps = [];
    bpmState.result = null;
    if (activeTab === 'ritmo') renderPanel();
    try {
      await audio.init();
    } catch (error) {
      console.error(error);
      if (req !== bpmRequest) return;
      bpmState.phase = 'idle';
      bpmState.target = null;
      if (activeTab === 'ritmo') renderPanel();
      toast('Não consegui iniciar o áudio. Verifique as permissões do navegador.', 'error');
      return;
    }
    if (!alive || req !== bpmRequest || activeTab !== 'ritmo') return;
    const buffer = getGroove(bpmState.target);
    audio.stopAll();
    audio.playBuffer(buffer, { loop: true });
    bpmState.phase = 'listening';
    bpmState.playing = true;
    if (activeTab === 'ritmo') renderPanel();
  }

  async function resumeBpmGroove() {
    if (!alive || !bpmState.target) return;
    const req = ++bpmRequest;
    try {
      await audio.init();
    } catch (error) {
      console.error(error);
      toast('Não consegui retomar o groove.', 'error');
      return;
    }
    if (!alive || req !== bpmRequest || activeTab !== 'ritmo' || bpmState.phase !== 'listening') return;
    audio.stopAll();
    audio.playBuffer(getGroove(bpmState.target), { loop: true });
    bpmState.playing = true;
    if (activeTab === 'ritmo') renderPanel();
  }

  function stopBpmGroove() {
    if (audio.ctx) audio.stopAll();
    bpmState.playing = false;
    if (activeTab === 'ritmo') renderPanel();
  }

  function tapBpm() {
    if (bpmState.phase !== 'listening' || !bpmState.playing) return;
    bpmState.taps.push(performance.now());
    if (bpmState.taps.length > 16) bpmState.taps.shift();
    updateTapUI();
  }

  function checkBpm() {
    if (bpmState.phase !== 'listening') return;
    if (bpmState.taps.length < 4) {
      toast('Toque pelo menos 4 vezes para eu conseguir calcular o BPM.', 'info');
      return;
    }
    const computed = bpmFromTaps(bpmState.taps);
    if (!Number.isFinite(computed) || computed <= 0) {
      toast('Não consegui entender os toques. Tente marcar com intervalos mais regulares.', 'info');
      return;
    }
    const level = BPM_LEVELS[bpmState.level];
    const error = Math.abs(computed - bpmState.target);
    const success = error <= level.tolerance;
    bpmState.phase = 'answered';
    bpmState.playing = false;
    bpmState.result = { computed, error, success };
    if (audio.ctx) audio.stopAll();
    updateState((state) => {
      const bpm = state.dj.bpm;
      bpm.rounds += 1;
      if (success) bpm.correct = (bpm.correct || 0) + 1;
      bpm.lastError = Number(error.toFixed(2));
      bpm.bestError = bpm.bestError === null || bpm.bestError === undefined ? Number(error.toFixed(2)) : Math.min(bpm.bestError, Number(error.toFixed(2)));
      addActivity(state, 'dj');
    });
    if (activeTab === 'ritmo') renderPanel();
  }

  function setBpmLevel(levelId) {
    if (!BPM_LEVELS[levelId] || bpmState.level === levelId) return;
    bpmRequest += 1;
    if (audio.ctx) audio.stopAll();
    bpmState.level = levelId;
    bpmState.phase = 'idle';
    bpmState.playing = false;
    bpmState.target = null;
    bpmState.taps = [];
    bpmState.result = null;
    if (activeTab === 'ritmo') renderPanel();
  }

  /* ---------------------------------------------------------------- */
  /* Tom & percepção                                                   */
  /* ---------------------------------------------------------------- */

  function keyAccuracy() {
    const key = getState().dj.key;
    return key.rounds ? Math.round((key.correct / key.rounds) * 100) : 0;
  }

  function keyStatsHtml() {
    const key = getState().dj.key;
    return `<div class="dj-stats">
      <div><span>Rodadas</span><strong>${fmtNumber(key.rounds)}</strong></div>
      <div><span>Acertos</span><strong>${key.rounds ? fmtPercent(keyAccuracy()) : '—'}</strong></div>
      <div><span>Melhor sequência</span><strong>${fmtNumber(key.bestStreak)}</strong></div>
      <div><span>Sequência atual</span><strong>${fmtNumber(keyState.streak)}</strong></div>
    </div>`;
  }

  function isKeyOptionCorrect(option, challenge) {
    if (!option || !challenge) return false;
    return keyState.level === 'mode' ? option.mode === challenge.mode : option.correct === true;
  }

  function keyOptionsHtml() {
    const challenge = keyState.challenge;
    if (!challenge) return '';
    const correctIndex = challenge.options.findIndex((item) => isKeyOptionCorrect(item, challenge));
    return challenge.options.map((option, index) => {
      const classes = ['key-option'];
      if (keyState.phase === 'answered') {
        if (index === correctIndex) classes.push('is-correct');
        if (index === keyState.selected && index !== correctIndex) classes.push('is-wrong');
      }
      const isMode = keyState.level === 'mode';
      return `<button type="button" class="${classes.join(' ')}" data-key-option="${index}" ${keyState.phase === 'answered' ? 'disabled' : ''}>
        <span class="key-option-main">${esc(option.label)}</span>
        ${isMode ? `<small>${esc(option.hint || '')}</small>` : `<small>${option.mode === 'major' ? 'maior' : 'menor'}</small>`}
      </button>`;
    }).join('');
  }

  function keyChallengeHtml() {
    const challenge = keyState.challenge;
    if (keyState.phase === 'idle' || !challenge) {
      return `<div class="dj-idle">
        <div class="key-orb">${icon('ear', { size: 30 })}</div>
        <h3>Ouça uma progressão. Descubra o tom.</h3>
        <p>${keyState.level === 'mode'
          ? 'Você vai ouvir quatro acordes em uma tonalidade. A pergunta é simples: o clima é maior ou menor?'
          : 'Você vai ouvir uma progressão em uma tonalidade. O último acorde é a tônica: use-o para identificar o tom entre as opções.'}</p>
        <button type="button" class="btn btn-primary btn-lg" data-key-start>${icon('play', { size: 18 })} Começar desafio</button>
      </div>`;
    }
    const isMode = keyState.level === 'mode';
    const correctIndex = challenge.options.findIndex((item) => isKeyOptionCorrect(item, challenge));
    const wasCorrect = keyState.phase === 'answered' && keyState.selected === correctIndex;
    return `<div class="key-question">
      <div class="key-question-head">
        <div class="key-wave ${keyState.playing ? 'is-playing' : ''}" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
        <div><p class="eyebrow">${keyState.phase === 'answered' ? 'Resultado' : 'Ouça com atenção'}</p><h3>${keyState.phase === 'answered' ? (wasCorrect ? 'Você acertou!' : 'Quase!') : isMode ? 'O clima é maior ou menor?' : 'Qual é o tom desta progressão?'}</h3></div>
      </div>
      ${keyState.phase === 'listening' ? `<button type="button" class="btn btn-ghost btn-sm" data-key-replay>${icon('rotate', { size: 16 })} Ouvir de novo</button>` : ''}
      <div class="key-options ${isMode ? 'is-binary' : ''}" role="group" aria-label="Alternativas de tonalidade">
        ${keyOptionsHtml()}
      </div>
      ${keyState.phase === 'answered' ? `<div class="key-feedback ${wasCorrect ? 'is-correct' : 'is-wrong'}" role="status" aria-live="polite">
        <span class="feedback-icon">${icon(wasCorrect ? 'checkCircle' : 'alert', { size: 24 })}</span>
        <div>
          <strong>${wasCorrect ? 'Isso!' : 'A resposta era outra.'}</strong>
          <p>${isMode
            ? `Era <strong>${challenge.mode === 'major' ? 'maior' : 'menor'}</strong>, em ${esc(challenge.targetName)} (${esc(challenge.targetCode)}).`
            : `O tom era <strong>${esc(challenge.targetName)}</strong> (${esc(challenge.targetCode)}).`} O último acorde é a tônica.</p>
        </div>
        <button type="button" class="btn btn-primary" data-key-next>Próximo desafio ${icon('arrowRight', { size: 16 })}</button>
      </div>` : `<p class="shortcut-hint">${icon('info', { size: 14 })} Dica: primeiro decida o modo pelo “sabor” (aberto × melancólico); depois compare a tônica com as opções.</p>`}
    </div>`;
  }

  function keyTabHtml() {
    return `<div class="dj-two-col">
      <section class="card dj-challenge" aria-labelledby="key-title">
        <div class="dj-card-head">
          <div><p class="eyebrow">Exercício de tonalidade</p><h2 id="key-title">Desafio de tom</h2></div>
          <span class="source-badge">${icon('ear', { size: 14 })} progressão sintética</span>
        </div>
        <p class="muted small">Progressões sintéticas I–IV–V–I (maior) e i–iv–V–i (menor). Comece identificando maior ou menor; depois tente acertar o tom completo.</p>
        <div class="dj-toolbar">
          <span class="eyebrow">Nível</span>
          <div class="segmented small" role="group" aria-label="Nível do desafio de tonalidade">
            <button type="button" class="segmented-btn ${keyState.level === 'mode' ? 'is-active' : ''}" data-key-level="mode" aria-pressed="${keyState.level === 'mode'}">Maior ou menor</button>
            <button type="button" class="segmented-btn ${keyState.level === 'full' ? 'is-active' : ''}" data-key-level="full" aria-pressed="${keyState.level === 'full'}">Tom completo</button>
          </div>
          <small class="toolbar-sub">${keyState.level === 'mode' ? 'Identifique o caráter da tonalidade.' : 'Identifique o tom entre quatro possibilidades.'}</small>
        </div>
        <div id="key-challenge-body">${keyChallengeHtml()}</div>
      </section>
      <aside class="dj-side">
        <section class="card stats-card">
          <div class="dj-card-head"><div><p class="eyebrow">Seu histórico</p><h2>Tom &amp; percepção</h2></div></div>
          ${keyStatsHtml()}
        </section>
        <section class="card explain-card">
          <div class="dj-card-head"><div><p class="eyebrow">Como ouvir</p><h2>Modo e tônica</h2></div></div>
          <ol class="step-list">
            <li><strong>Maior ou menor?</strong> O modo maior soa mais aberto e estável; o menor, mais melancólico. A terça do acorde decide.</li>
            <li><strong>Onde está a tônica?</strong> A progressão termina na tônica. Cante essa nota e compare com as opções.</li>
            <li><strong>Use o Camelot</strong> para conferir se o tom faz sentido com a sua próxima faixa.</li>
          </ol>
          <p class="tiny-note">${icon('info', { size: 14 })} Identificar o tom absoluto de ouvido é avançado. O objetivo aqui é treinar a percepção de modo e de centro tonal; o analisador de músicas ajuda a conferir.</p>
        </section>
      </aside>
    </div>`;
  }

  async function playKeyAudio() {
    if (!keyState.challenge) return;
    const req = ++keyRequest;
    try {
      await audio.init();
    } catch (error) {
      console.error(error);
      toast('Não consegui iniciar o áudio do desafio.', 'error');
      return;
    }
    if (!alive || req !== keyRequest || activeTab !== 'tom' || keyState.phase !== 'listening') return;
    if (audio.ctx) audio.stopAll();
    const chords = keyProgression(keyState.challenge);
    const sequence = chords.map((chord) => [36 + chord.rootPc, ...chord.midi]);
    audio.playChordProgression(sequence, {
      chordDuration: 0.92,
      gap: 0.05,
      when: 0.08,
      gain: 0.06,
      onEnd: () => { keyState.playing = false; },
    });
    keyState.playing = true;
  }

  async function startKeyChallenge() {
    if (!alive) return;
    keyRequest += 1;
    if (audio.ctx) audio.stopAll();
    keyState.challenge = buildKeyChallenge(keyState.level);
    keyState.phase = 'listening';
    keyState.selected = null;
    keyState.playing = false;
    if (activeTab === 'tom') renderPanel();
    await playKeyAudio();
  }

  function answerKey(index) {
    if (keyState.phase !== 'listening' || !keyState.challenge) return;
    const challenge = keyState.challenge;
    const option = challenge.options[index];
    if (!option) return;
    keyRequest += 1;
    if (audio.ctx) audio.stopAll();
    keyState.phase = 'answered';
    keyState.selected = index;
    keyState.playing = false;
    const correct = keyState.level === 'mode' ? option.mode === challenge.mode : option.correct === true;
    keyState.result = { correct };
    // A opção correta já foi calculada em isKeyOptionCorrect; aqui mantemos apenas o booleano.
    keyState.streak = correct ? keyState.streak + 1 : 0;
    updateState((state) => {
      const keyStats = state.dj.key;
      keyStats.rounds += 1;
      if (correct) keyStats.correct = (keyStats.correct || 0) + 1;
      keyStats.bestStreak = Math.max(keyStats.bestStreak || 0, keyState.streak);
      addActivity(state, 'dj');
    });
    if (activeTab === 'tom') renderPanel();
  }

  function setKeyLevel(level) {
    if (!['mode', 'full'].includes(level) || keyState.level === level) return;
    keyRequest += 1;
    if (audio.ctx) audio.stopAll();
    keyState.level = level;
    keyState.phase = 'idle';
    keyState.challenge = null;
    keyState.selected = null;
    keyState.playing = false;
    if (activeTab === 'tom') renderPanel();
  }

  /* ---------------------------------------------------------------- */
  /* Render / eventos                                                  */
  /* ---------------------------------------------------------------- */

  function setActiveTabUI() {
    tabButtons.forEach((button) => {
      const active = button.dataset.djTab === activeTab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', `dj-tab-${activeTab}`);
  }

  function renderPanel() {
    setActiveTabUI();
    if (activeTab === 'ritmo') {
      panel.innerHTML = bpmTabHtml();
    } else if (activeTab === 'tom') {
      panel.innerHTML = keyTabHtml();
    } else {
      panel.innerHTML = camelotHtml();
    }
  }

  function switchTab(tab) {
    if (!VALID_TABS.includes(tab) || tab === activeTab) return;
    if (audio.ctx) audio.stopAll();
    bpmRequest += 1;
    keyRequest += 1;
    if (bpmState.phase === 'loading') bpmState.phase = 'idle';
    bpmState.playing = false;
    keyState.playing = false;
    activeTab = tab;
    updateUrl();
    renderPanel();
  }

  function handleClick(event) {
    const tab = event.target.closest('[data-dj-tab]');
    if (tab) {
      switchTab(tab.dataset.djTab);
      return;
    }
    if (activeTab === 'camelot') {
      const select = event.target.closest('[data-select-key]');
      if (select) {
        selectCamelot(select.dataset.selectKey);
        return;
      }
      const camelotAudio = event.target.closest('[data-camelot-audio]');
      if (camelotAudio) {
        playCamelotAudio(camelotAudio.dataset.camelotAudio);
        return;
      }
    }
    if (activeTab === 'ritmo') {
      if (event.target.closest('[data-bpm-level]')) {
        setBpmLevel(event.target.closest('[data-bpm-level]').dataset.bpmLevel);
        return;
      }
      if (event.target.closest('[data-bpm-start]')) {
        startBpmChallenge();
        return;
      }
      if (event.target.closest('[data-bpm-toggle]')) {
        if (bpmState.playing) stopBpmGroove();
        else resumeBpmGroove();
        return;
      }
      if (event.target.closest('[data-bpm-tap]')) {
        tapBpm();
        return;
      }
      if (event.target.closest('[data-bpm-check]')) {
        checkBpm();
        return;
      }
      if (event.target.closest('[data-bpm-new]')) {
        startBpmChallenge();
        return;
      }
    }
    if (activeTab === 'tom') {
      if (event.target.closest('[data-key-level]')) {
        setKeyLevel(event.target.closest('[data-key-level]').dataset.keyLevel);
        return;
      }
      if (event.target.closest('[data-key-start]')) {
        startKeyChallenge();
        return;
      }
      if (event.target.closest('[data-key-replay]')) {
        playKeyAudio();
        return;
      }
      const option = event.target.closest('[data-key-option]');
      if (option) {
        answerKey(Number(option.dataset.keyOption));
        return;
      }
      if (event.target.closest('[data-key-next]')) {
        startKeyChallenge();
      }
    }
  }

  function handleKeydown(event) {
    if (!alive || activeTab !== 'ritmo') return;
    if (event.code !== 'Space' || event.repeat) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    const targetTag = (event.target?.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(targetTag)) return;
    if (bpmState.phase === 'listening' && bpmState.playing) {
      event.preventDefault();
      tapBpm();
    }
  }

  page.addEventListener('click', handleClick);
  window.addEventListener('keydown', handleKeydown);

  if (query.key) camelotState.selectedCode = selectedCode;
  renderPanel();

  return () => {
    alive = false;
    bpmRequest += 1;
    keyRequest += 1;
    window.removeEventListener('keydown', handleKeydown);
    if (audio.ctx) audio.stopAll();
  };
}
