import { audio } from '../audio.js';
import { icon, esc, toast, fmtNumber, fmtPercent, plural } from '../components.js';
import {
  BANDS,
  BAND_BY_ID,
  EAR_RULES,
  MATERIAL_MAX_SECONDS,
  MUSIC_LABEL,
  NOISE_LABEL,
  buildEarPair,
  buildEarPairFromBase,
  createMusicBase,
  createNoiseBase,
  directionLabel,
  directionWords,
  formatDb,
  levelForDb,
  prepareExternalBase,
  pointsForDb,
  randomSeed,
  renderLabVariant,
} from '../earAudio.js';
import { getState, updateState, addActivity, bandAccuracy } from '../store.js';

const ROUNDS = EAR_RULES.rounds;

function normalizeDb(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return EAR_RULES.startDb;
  const clamped = Math.min(EAR_RULES.maxDb, Math.max(EAR_RULES.minDb, n));
  return Math.round(clamped / EAR_RULES.stepDb) * EAR_RULES.stepDb;
}

function nextDifficulty(db, correct) {
  return normalizeDb(correct ? db - EAR_RULES.stepDb : db + EAR_RULES.stepDb);
}

function modeLabel(mode) {
  return mode === 'ruido' ? NOISE_LABEL : MUSIC_LABEL;
}

function accuracyClass(value) {
  if (value >= 80) return 'good';
  if (value >= 55) return 'mid';
  return 'low';
}

export function renderEar(root) {
  const initialState = getState();
  root.innerHTML = `
    <div class="page ear-page">
      <header class="page-head ear-head">
        <div>
          <p class="eyebrow">Percepção auditiva</p>
          <h1>Treine o ouvido em cinco faixas</h1>
          <p class="lead">Ouça A (referência) e B (alterada), descubra qual região do espectro mudou e se houve realce ou corte. Use o som sintético ou treine com suas próprias músicas — previews do Apple Music, links do YouTube e arquivos MP3/FLAC.</p>
        </div>
        <div class="ear-badge">
          ${icon('headphones', { size: 18 })}
          <span>Inspirado no <strong>Harman How to Listen</strong><small>material sintético ou o seu próprio som</small></span>
        </div>
      </header>

      <div class="ear-layout">
        <div class="ear-main">
          <section class="card material-card" aria-label="Material do treino">
            <div class="material-head">
              <div class="toolbar-mode">
                <span class="eyebrow">Material</span>
                <div class="segmented small source-tabs" role="group" aria-label="Fonte do material">
                  <button type="button" class="segmented-btn" data-source-tab="synth">${icon('music', { size: 14 })} Sintético</button>
                  <button type="button" class="segmented-btn" data-source-tab="apple">${icon('apple', { size: 14 })} Apple Music</button>
                  <button type="button" class="segmented-btn" data-source-tab="youtube">${icon('youtube', { size: 14 })} YouTube</button>
                  <button type="button" class="segmented-btn" data-source-tab="file">${icon('fileMusic', { size: 14 })} Arquivo</button>
                </div>
              </div>
              <div class="material-current" id="ear-material-current"></div>
            </div>
            <div class="source-panel" id="ear-source-panel"></div>
          </section>

          <section class="card challenge-card" id="ear-challenge" aria-label="Desafio de percepção auditiva"></section>
          <p class="ear-footnote">${icon('info', { size: 14 })} O treino de faixas é inspirado no How to Listen, da Harman. Música e ruído sintéticos são gerados no navegador. Previews do Apple Music têm 30 s; arquivos locais são processados no seu computador e não saem dele.</p>
        </div>

        <aside class="ear-side">
          <section class="card lab-card">
            <div class="card-head">
              <span class="mini-icon">${icon('sliders', { size: 18 })}</span>
              <div>
                <p class="eyebrow">Laboratório</p>
                <h2>Mapa das faixas</h2>
              </div>
            </div>
            <p class="muted small">Use o laboratório para aprender o “sotaque” de cada região com o material selecionado: ouça a referência e compare com um realce ou corte de ${formatDb(EAR_RULES.labDb)} dB.</p>
            <button type="button" class="btn btn-ghost btn-sm lab-ref-btn" data-action="lab-ref">${icon('play', { size: 15 })} Ouvir referência</button>
            <div class="lab-list">
              ${BANDS.map((band) => `
                <div class="lab-row">
                  <div class="lab-label">
                    <span class="band-dot" style="--band-color:${band.color}"></span>
                    <div><strong>${esc(band.name)}</strong><small>${esc(band.range)}</small></div>
                  </div>
                  <div class="lab-actions">
                    <button type="button" class="mini-btn boost" data-lab-band="${band.id}" data-lab-dir="boost" aria-label="Ouvir ${esc(band.name)} com realce de ${formatDb(EAR_RULES.labDb)} dB" title="Realce de ${formatDb(EAR_RULES.labDb)} dB">+</button>
                    <button type="button" class="mini-btn cut" data-lab-band="${band.id}" data-lab-dir="cut" aria-label="Ouvir ${esc(band.name)} com corte de ${formatDb(EAR_RULES.labDb)} dB" title="Corte de ${formatDb(EAR_RULES.labDb)} dB">−</button>
                  </div>
                </div>
              `).join('')}
            </div>
            <p class="lab-status" id="lab-status" role="status" aria-live="polite"></p>
          </section>

          <section class="card guide-card">
            <details class="guide-details" open>
              <summary>Como identificar cada faixa ${icon('chevronDown', { size: 16 })}</summary>
              <ul class="guide-list">
                ${BANDS.map((band) => `<li><span class="band-dot" style="--band-color:${band.color}"></span><div><strong>${esc(band.name)}</strong> <span class="muted">(${esc(band.range)})</span><p>${esc(band.tip)}</p></div></li>`).join('')}
              </ul>
            </details>
          </section>

          <section class="card personal-card">
            <div class="card-head">
              <span class="mini-icon">${icon('chart', { size: 18 })}</span>
              <div>
                <p class="eyebrow">Seu histórico</p>
                <h2>Seu ouvido até agora</h2>
              </div>
            </div>
            <div id="ear-personal"></div>
          </section>
        </aside>
      </div>

      <footer class="page-footer">
        <span>${icon('lock', { size: 14 })} O progresso fica salvo só neste navegador.</span>
        <span>Faixas de referência com transições suaves — não são cortes perfeitos.</span>
      </footer>
    </div>
  `;

  const page = root.querySelector('.ear-page');
  const challengeEl = page.querySelector('#ear-challenge');
  const personalEl = page.querySelector('#ear-personal');
  const labStatusEl = page.querySelector('#lab-status');
  const materialCurrentEl = page.querySelector('#ear-material-current');
  const sourcePanelEl = page.querySelector('#ear-source-panel');
  const sourceTabButtons = [...page.querySelectorAll('[data-source-tab]')];

  let alive = true;
  let labToken = 0;
  let labCache = { materialId: null, base: null, variants: new Map() };
  let playback = null;
  let playbackRequest = 0;
  let progressTimer = 0;
  let materialCounter = 0;

  const ui = {
    panel: 'synth',
    apple: { query: '', loading: false, error: '', results: [], request: 0, busyIndex: null },
    youtube: { query: '', loading: false, error: '', results: [], video: null, request: 0, busyIndex: null },
    file: { loading: false, error: '' },
  };

  const s = {
    phase: 'idle', // idle | loading | listening | answered | summary
    round: 0,
    total: ROUNDS,
    score: 0,
    correct: 0,
    answers: [],
    sessionStreak: 0,
    bestSessionStreak: 0,
    trial: null,
    selectedBand: null,
    selectedDir: null,
    playing: null,
    audioSelected: 'a',
    audioPausedAt: 0,
    db: normalizeDb(initialState.ear.difficultyDb),
    mode: initialState.settings.earMode === 'ruido' ? 'ruido' : 'musica',
    error: null,
    playToken: 0,
    generation: 0,
  };

  function makeSynthMaterial(mode) {
    const isNoise = mode === 'ruido';
    return {
      kind: 'synth',
      mode,
      id: `synth:${mode}`,
      icon: isNoise ? 'wave' : 'music',
      label: isNoise ? NOISE_LABEL : MUSIC_LABEL,
      note: isNoise ? 'Gerado no navegador · 20 s por rodada' : 'Gerado no navegador · cerca de 24 s por rodada',
      base: null,
    };
  }

  let activeMaterial = makeSynthMaterial(s.mode);

  function fmtClock(value) {
    const seconds = Math.max(0, Math.floor(Number(value) || 0));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function sourceTabIcon(source) {
    if (source === 'apple') return 'apple';
    if (source === 'youtube') return 'youtube';
    if (source === 'file') return 'fileMusic';
    return 'music';
  }

  function looksLikeUrl(text) {
    const value = String(text || '').trim();
    if (/^https?:\/\//i.test(value)) return true;
    return /^(music\.apple\.com|itunes\.apple\.com|(?:www\.|m\.|music\.)?youtube\.com|youtu\.be)\//i.test(value);
  }

  function normalizeUrl(text) {
    const value = String(text || '').trim();
    return /^https?:\/\//i.test(value) ? value : `https://${value}`;
  }

  function safeHttps(url) {
    if (!url) return '';
    try {
      const parsed = new URL(url, window.location.origin);
      return parsed.protocol === 'https:' ? parsed.href : '';
    } catch {
      return '';
    }
  }

  async function apiErrorText(response) {
    try {
      const data = await response.json();
      if (data && data.error) return data.error;
    } catch {
      // resposta sem JSON
    }
    return `O servidor local respondeu com erro ${response.status}.`;
  }

  async function fetchItunesDirect(term, limit = 5) {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}`);
    if (!res.ok) throw new Error('Falha ao consultar catálogo Apple Music.');
    const json = await res.json();
    return (json.results || []).filter(r => r.previewUrl).map(r => ({
      id: r.trackId || Math.random(),
      title: r.trackName || '',
      artist: r.artistName || '',
      album: r.collectionName || '',
      artwork: (r.artworkUrl100 || '').replace('100x100', '300x300'),
      previewUrl: r.previewUrl,
      durationSec: Math.round((r.trackTimeMillis || 30000) / 1000)
    }));
  }

  async function apiGet(path) {
    const u = new URL(path, 'http://local');
    if (u.pathname === '/api/search') {
      const q = u.searchParams.get('q') || '';
      const limit = Number(u.searchParams.get('limit') || 5);
      return { results: await fetchItunesDirect(q, limit) };
    }
    if (u.pathname === '/api/resolve') {
      const targetUrl = u.searchParams.get('url') || '';
      if (/youtube\.com|youtu\.be/i.test(targetUrl)) {
        const oembed = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(targetUrl)}`);
        const info = oembed.ok ? await oembed.json() : {};
        const title = (info.title || '').replace(/\([^)]*\)|\[[^\]]*\]|official\s*(music\s*)?video|hd|4k|lyrics|letra/gi, ' ').replace(/\s+/g, ' ').trim();
        if (!title) throw new Error('Não consegui ler o título deste vídeo do YouTube.');
        const results = await fetchItunesDirect(title, 5);
        return { kind: 'youtube', title: info.title || title, author: info.author_name || '', url: targetUrl, results };
      }
      if (/music\.apple\.com/i.test(targetUrl)) {
        const idMatch = targetUrl.match(/[?&]i=(\d+)/) || targetUrl.match(/\/(\d+)(?:\?|$)/);
        if (idMatch) {
          const lk = await fetch(`https://itunes.apple.com/lookup?id=${idMatch[1]}`);
          const lj = await lk.json();
          const item = (lj.results || []).find(r => r.previewUrl);
          if (item) {
            return { kind: 'apple', track: { title: item.trackName, artist: item.artistName, album: item.collectionName, artworkUrl: (item.artworkUrl100 || '').replace('100x100', '300x300'), previewUrl: item.previewUrl, durationSec: 30 } };
          }
        }
        const slug = targetUrl.split('/').filter(Boolean).pop().replace(/[-_]/g, ' ');
        const res = await fetchItunesDirect(slug, 1);
        return { kind: 'apple', track: res[0] || null };
      }
      throw new Error('Link não reconhecido.');
    }
    let response;
    try {
      response = await fetch(path, { headers: { Accept: 'application/json' } });
    } catch {
      throw new Error('Sem conexão com o servidor local do app. Verifique se ele ainda está rodando.');
    }
    if (!response.ok) throw new Error(await apiErrorText(response));
    return response.json();
  }

  function artworkImage(track) {
    const art = safeHttps(track && track.artwork);
    if (art) {
      return `<img class="material-cover" src="${esc(art)}" alt="" width="48" height="48" loading="lazy" referrerpolicy="no-referrer">`;
    }
    return `<span class="material-cover material-cover-empty" aria-hidden="true">${icon('music', { size: 20 })}</span>`;
  }

  function renderCurrentMaterial() {
    if (!materialCurrentEl) return;
    const material = activeMaterial;
    materialCurrentEl.innerHTML = `
      <span class="material-current-label">Em uso</span>
      <span class="material-current-main">${icon(material.icon || 'music', { size: 17 })}<strong>${esc(material.label)}</strong></span>
      <span class="material-current-note">${esc(material.note)}</span>
    `;
  }

  function previewResultsHTML(source) {
    const state = ui[source];
    if (state.loading) {
      return `<div class="source-loading" role="status"><span class="spinner"></span><span>Buscando no catálogo Apple Music…</span></div>`;
    }
    if (state.error) {
      return `<div class="inline-message is-error source-error" role="alert"><span class="inline-icon">${icon('alert', { size: 18 })}</span><div><strong>Não deu para carregar</strong><p>${esc(state.error)}</p></div></div>`;
    }
    if (!state.results.length) return '';
    const items = state.results.slice(0, 5).map((track, index) => {
      const busy = state.busyIndex === index;
      const inUse = activeMaterial.kind === 'external'
        && activeMaterial.source === source
        && activeMaterial.meta
        && activeMaterial.meta.trackId === track.id;
      const unavailable = !track.previewUrl;
      const disabled = unavailable || inUse || busy || state.busyIndex !== null;
      const label = inUse ? 'Em uso' : busy ? 'Carregando…' : unavailable ? 'Sem preview' : 'Usar';
      return `
        <div class="material-result">
          ${artworkImage(track)}
          <div class="material-result-copy">
            <strong>${esc(track.title || 'Faixa sem nome')}</strong>
            <span>${esc(track.artist || '')}</span>
            <small>${esc([track.album, track.year].filter(Boolean).join(' · '))}</small>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-preview-use="${source}" data-preview-index="${index}" ${disabled ? 'disabled' : ''}>${esc(label)}</button>
        </div>`;
    }).join('');
    return `<div class="material-results" aria-label="Previews encontrados no catálogo Apple Music">${items}</div>`;
  }

  function synthPanelHTML() {
    return `
      <div class="source-synth">
        <div class="segmented small" role="group" aria-label="Som sintético">
          <button type="button" class="segmented-btn" data-mode="musica">${icon('music', { size: 15 })} Música sintética</button>
          <button type="button" class="segmented-btn" data-mode="ruido">${icon('wave', { size: 15 })} Ruído rosa</button>
        </div>
        <p class="source-help">${icon('info', { size: 14 })} Música e ruído são gerados no navegador. Cada rodada usa uma faixa longa (20–25 s) com play/pause.</p>
      </div>`;
  }

  function applePanelHTML() {
    return `
      <form class="source-form search-form" data-source-form="apple" novalidate>
        <label class="sr-only" for="ear-apple-query">Buscar no Apple Music ou colar um link do Apple Music</label>
        <span class="search-icon" aria-hidden="true">${icon('search', { size: 18 })}</span>
        <input id="ear-apple-query" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="Nome da música ou link do Apple Music" value="${esc(ui.apple.query)}" required>
        <button type="submit" class="btn btn-primary"${ui.apple.loading ? ' disabled' : ''}>${ui.apple.loading ? '<span class="spinner"></span> Buscando' : `${icon('search', { size: 16 })} Buscar`}</button>
      </form>
      <p class="source-help">${icon('info', { size: 14 })} O treino usa o <strong>preview público de 30 s</strong> do catálogo Apple Music. A versão encontrada pode ser diferente da música completa.</p>
      ${previewResultsHTML('apple')}`;
  }

  function youtubePanelHTML() {
    const video = ui.youtube.video;
    return `
      <form class="source-form search-form" data-source-form="youtube" novalidate>
        <label class="sr-only" for="ear-youtube-query">Link de um vídeo do YouTube</label>
        <span class="search-icon" aria-hidden="true">${icon('youtube', { size: 18 })}</span>
        <input id="ear-youtube-query" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="Cole um link do YouTube" value="${esc(ui.youtube.query)}" required>
        <button type="submit" class="btn btn-primary"${ui.youtube.loading ? ' disabled' : ''}>${ui.youtube.loading ? '<span class="spinner"></span> Buscando' : `${icon('youtube', { size: 16 })} Localizar`}</button>
      </form>
      <p class="source-help">${icon('info', { size: 14 })} O app <strong>não baixa nem reproduz o áudio do YouTube</strong>. Ele lê o título e o canal do vídeo, procura a mesma música no catálogo Apple Music e usa o preview de 30 s.</p>
      ${video ? `<p class="source-video">${icon('youtube', { size: 16 })} <span><strong>${esc(video.title || 'Vídeo do YouTube')}</strong><small>${esc(video.author || '')}</small></span></p>` : ''}
      ${previewResultsHTML('youtube')}`;
  }

  function filePanelHTML() {
    return `
      <div class="source-file">
        <input class="source-file-input sr-only" id="ear-file-input" type="file" accept=".mp3,.flac,audio/mpeg,audio/flac,audio/x-flac">
        <label for="ear-file-input" class="btn btn-primary source-file-btn">${icon('fileMusic', { size: 17 })} Escolher MP3 ou FLAC</label>
        <p class="source-help">${icon('lock', { size: 14 })} O arquivo é decodificado no seu navegador e não sai do computador. Para músicas longas, o treino usa um trecho de até ${MATERIAL_MAX_SECONDS} s (a partir de cerca de 25% da música).</p>
      </div>
      ${ui.file.loading ? '<div class="source-loading" role="status"><span class="spinner"></span><span>Decodificando o arquivo…</span></div>' : ''}
      ${ui.file.error ? `<div class="inline-message is-error source-error" role="alert"><span class="inline-icon">${icon('alert', { size: 18 })}</span><div><strong>Arquivo não carregado</strong><p>${esc(ui.file.error)}</p></div></div>` : ''}`;
  }

  function renderSourcePanel() {
    if (!sourcePanelEl) return;
    sourcePanelEl.innerHTML = ui.panel === 'apple'
      ? applePanelHTML()
      : ui.panel === 'youtube'
        ? youtubePanelHTML()
        : ui.panel === 'file'
          ? filePanelHTML()
          : synthPanelHTML();
    syncMaterialUI();
  }

  function syncMaterialUI() {
    sourceTabButtons.forEach((button) => {
      const active = button.dataset.sourceTab === ui.panel;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    sourcePanelEl.querySelectorAll('[data-mode]').forEach((button) => {
      const active = activeMaterial.kind === 'synth' && activeMaterial.mode === button.dataset.mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    renderCurrentMaterial();
  }

  function setSourcePanel(panel) {
    if (!['synth', 'apple', 'youtube', 'file'].includes(panel) || ui.panel === panel) return;
    ui.panel = panel;
    renderSourcePanel();
  }

  function resetLabCache() {
    labCache = { materialId: null, base: null, variants: new Map() };
    labToken += 1;
  }

  function activateMaterial(material) {
    activeMaterial = material;
    resetLabCache();
    if (typeof stopAudio === 'function') stopAudio();
    if (typeof loadTrial === 'function' && (s.phase === 'listening' || s.phase === 'answered')) loadTrial();
    s.playToken += 1;
    stopPlayback({ reset: true });
    if (audio.ctx) audio.stopAll();
    labStatusEl.textContent = '';
    s.audioSelected = 'a';
    syncMaterialUI();
    if (s.phase === 'idle') renderChallenge();
    if (s.phase === 'listening' || s.phase === 'answered') {
      toast(`As próximas rodadas usarão: ${material.label}.`, 'info', 2800);
    } else if (s.phase === 'summary') {
      toast(`O próximo treino usará: ${material.label}.`, 'info', 2800);
    } else if (s.phase === 'idle') {
      toast(`Material do treino: ${material.label}.`, 'success', 2400);
    }
  }

  function activateSynthMode(mode) {
    if (!['musica', 'ruido'].includes(mode)) return;
    s.mode = mode;
    updateState((state) => { state.settings.earMode = mode; });
    if (activeMaterial.kind === 'synth' && activeMaterial.mode === mode) {
      syncMaterialUI();
      return;
    }
    activateMaterial(makeSynthMaterial(mode));
  }

  async function searchApple() {
    const query = ui.apple.query.trim();
    if (!query) {
      ui.apple.error = 'Digite o nome de uma música ou cole um link do Apple Music.';
      renderSourcePanel();
      return;
    }
    const request = ++ui.apple.request;
    ui.apple.loading = true;
    ui.apple.error = '';
    ui.apple.results = [];
    ui.apple.busyIndex = null;
    renderSourcePanel();
    try {
      let data;
      if (looksLikeUrl(query)) {
        const link = normalizeUrl(query);
        if (/youtube\.com|youtu\.be/i.test(link)) throw new Error('Esse link é do YouTube. Use a aba YouTube para localizar a música.');
        data = await apiGet(`/api/resolve?url=${encodeURIComponent(link)}`);
        if (data.kind !== 'apple') throw new Error('Esse link não parece ser do Apple Music.');
        ui.apple.results = data.track ? [data.track] : [];
      } else {
        data = await apiGet(`/api/search?q=${encodeURIComponent(query)}&limit=5`);
        ui.apple.results = data.results || [];
      }
      if (request !== ui.apple.request) return;
      if (!ui.apple.results.length) ui.apple.error = 'Nenhuma música encontrada no catálogo Apple Music. Tente outro nome ou use um arquivo local.';
    } catch (error) {
      if (request !== ui.apple.request) return;
      ui.apple.error = error.message || 'Não consegui buscar no Apple Music.';
    } finally {
      if (request !== ui.apple.request) return;
      ui.apple.loading = false;
      if (ui.panel === 'apple') renderSourcePanel();
    }
  }

  async function searchYoutube() {
    const query = ui.youtube.query.trim();
    if (!query) {
      ui.youtube.error = 'Cole um link de vídeo do YouTube.';
      renderSourcePanel();
      return;
    }
    const request = ++ui.youtube.request;
    ui.youtube.loading = true;
    ui.youtube.error = '';
    ui.youtube.results = [];
    ui.youtube.video = null;
    ui.youtube.busyIndex = null;
    renderSourcePanel();
    try {
      const link = normalizeUrl(query);
      if (!/youtube\.com|youtu\.be/i.test(link)) throw new Error('Cole um link de vídeo do YouTube.');
      const data = await apiGet(`/api/resolve?url=${encodeURIComponent(link)}`);
      if (data.kind !== 'youtube') throw new Error('Esse link não parece ser do YouTube.');
      if (request !== ui.youtube.request) return;
      ui.youtube.video = {
        title: data.title || '',
        author: data.author || '',
        videoId: data.videoId || '',
        url: data.url || link,
        thumbnail: data.thumbnail || '',
      };
      ui.youtube.results = data.results || [];
      if (!ui.youtube.results.length) throw new Error('Não encontrei uma correspondência no catálogo Apple Music. Use um MP3 ou FLAC local.');
    } catch (error) {
      if (request !== ui.youtube.request) return;
      ui.youtube.error = error.message || 'Não consegui localizar a música deste vídeo.';
    } finally {
      if (request !== ui.youtube.request) return;
      ui.youtube.loading = false;
      if (ui.panel === 'youtube') renderSourcePanel();
    }
  }

  async function decodePreview(previewUrl) {
    if (!safeHttps(previewUrl)) throw new Error('Este resultado não tem preview disponível.');
    await audio.init();
    const response = await fetch(previewUrl);
    if (!response.ok) throw new Error(await apiErrorText(response));
    const bytes = await response.arrayBuffer();
    const decoded = await audio.ctx.decodeAudioData(bytes);
    return prepareExternalBase(decoded, { maxSeconds: MATERIAL_MAX_SECONDS });
  }

  async function usePreview(source, index) {
    const state = ui[source];
    const track = state && state.results ? state.results[index] : null;
    if (!track || !track.previewUrl || state.busyIndex !== null) return;
    state.busyIndex = index;
    state.error = '';
    renderSourcePanel();
    try {
      const prepared = await decodePreview(track.previewUrl);
      if (!alive) return;
      const label = [track.title, track.artist].filter(Boolean).join(' — ') || 'Preview do Apple Music';
      const viaYoutube = source === 'youtube';
      const material = {
        kind: 'external',
        source,
        id: `external:${++materialCounter}`,
        icon: source === 'apple' ? 'apple' : 'youtube',
        label,
        note: `${fmtClock(prepared.durationSec)} · preview do Apple Music${viaYoutube ? ' (o áudio do YouTube não é usado)' : ''}`,
        base: prepared.buffer,
        durationSec: prepared.durationSec,
        startSec: prepared.startSec,
        sourceDuration: prepared.sourceDuration,
        meta: {
          trackId: track.id,
          previewUrl: track.previewUrl,
          title: track.title,
          artist: track.artist,
          album: track.album,
          artwork: track.artwork,
          videoTitle: viaYoutube ? (ui.youtube.video && ui.youtube.video.title) || '' : '',
        },
      };
      state.busyIndex = null;
      activateMaterial(material);
      if (ui.panel === source) renderSourcePanel();
    } catch (error) {
      console.error(error);
      if (!alive) return;
      state.busyIndex = null;
      state.error = error.message || 'Não consegui carregar o preview desta música.';
      if (ui.panel === source) renderSourcePanel();
    }
  }

  let fileLoadToken = 0;

  async function loadLocalFile(file) {
    if (!file) return;
    const isMp3OrFlac = /\.(mp3|flac)$/i.test(file.name || '')
      || ['audio/mpeg', 'audio/flac', 'audio/x-flac'].includes(file.type);
    if (!isMp3OrFlac) {
      ui.file.error = 'Escolha um arquivo MP3 ou FLAC.';
      renderSourcePanel();
      return;
    }
    if (file.size > 150 * 1024 * 1024) {
      ui.file.error = 'O arquivo é grande demais (limite de 150 MB).';
      renderSourcePanel();
      return;
    }
    const request = ++fileLoadToken;
    ui.file.loading = true;
    ui.file.error = '';
    renderSourcePanel();
    try {
      await audio.init();
      const bytes = await file.arrayBuffer();
      const decoded = await audio.ctx.decodeAudioData(bytes);
      if (!alive || request !== fileLoadToken) return;
      const prepared = prepareExternalBase(decoded, { maxSeconds: MATERIAL_MAX_SECONDS });
      const excerpt = prepared.startSec > 1
        ? ` · trecho ${fmtClock(prepared.startSec)}–${fmtClock(prepared.startSec + prepared.durationSec)}`
        : '';
      const material = {
        kind: 'external',
        source: 'file',
        id: `external:${++materialCounter}`,
        icon: 'fileMusic',
        label: file.name || 'Arquivo local',
        note: `${fmtClock(prepared.durationSec)} · arquivo local${excerpt}`,
        base: prepared.buffer,
        durationSec: prepared.durationSec,
        startSec: prepared.startSec,
        sourceDuration: prepared.sourceDuration,
        meta: { fileName: file.name || '', source: 'file' },
      };
      activateMaterial(material);
    } catch (error) {
      console.error(error);
      if (!alive || request !== fileLoadToken) return;
      ui.file.error = 'Não consegui decodificar o arquivo. Use um MP3 ou FLAC válido e menor que 150 MB.';
    } finally {
      if (request !== fileLoadToken) return;
      ui.file.loading = false;
      if (ui.panel === 'file') renderSourcePanel();
    }
  }

  function personalHTML() {
    const state = getState();
    const e = state.ear;
    const acc = e.trials ? Math.round((e.correct / e.trials) * 100) : 0;
    const degree = e.degree || { trials: 0, correct: 0 };
    const degreeAcc = degree.trials ? Math.round((degree.correct / degree.trials) * 100) : 0;
    return `
      <div class="personal-summary">
        <div><span class="personal-big">${fmtPercent(acc)}</span><small>precisão geral em ${fmtNumber(e.trials)} ${plural(e.trials, 'teste', 'testes')}</small></div>
        <div class="personal-best"><span>${icon('trophy', { size: 15 })} Melhor sequência</span><strong>${fmtNumber(e.bestStreak || 0)}</strong></div>
      </div>
      <div class="band-stats">
        ${BANDS.map((band) => {
          const item = e.byBand?.[band.id] || { trials: 0, correct: 0 };
          const value = bandAccuracy(item);
          return `<div class="band-stat">
            <div class="band-stat-head"><span><span class="band-dot" style="--band-color:${band.color}"></span>${esc(band.name)}</span><small>${item.trials ? `${fmtPercent(value)} · ${item.correct}/${item.trials}` : 'sem dados'}</small></div>
            <div class="progress slim"><span class="band-fill ${accuracyClass(value)}" style="width:${item.trials ? value : 0}%"></span></div>
          </div>`;
        }).join('')}
      </div>
      <div class="direction-stats">
        ${['boost', 'cut'].map((dir) => {
          const item = e.byDirection?.[dir] || { trials: 0, correct: 0 };
          const value = item.trials ? Math.round((item.correct / item.trials) * 100) : 0;
          return `<span>${icon(dir === 'boost' ? 'sparkles' : 'undo', { size: 14 })} ${directionWords(dir)}: <strong>${item.trials ? fmtPercent(value) : '—'}</strong></span>`;
        }).join('')}
      </div>
      ${degree.trials ? `<p class="personal-extra">${icon('target', { size: 14 })} Ouvido relativo: <strong>${fmtPercent(degreeAcc)}</strong> em ${fmtNumber(degree.trials)} ${plural(degree.trials, 'teste', 'teste')} de graus.</p>` : ''}
      <p class="personal-foot">${fmtNumber(e.sessions || 0)} ${plural(e.sessions || 0, 'sessão concluída', 'sessões concluídas')} · melhor placar ${fmtNumber(e.bestScore || 0)} pts</p>
    `;
  }

  function renderPersonal() {
    personalEl.innerHTML = personalHTML();
  }

  function currentTrialBandButtons(trial, answered) {
    return BANDS.map((band, index) => {
      const isSelected = s.selectedBand === band.id;
      const classes = ['band-option'];
      if (isSelected) classes.push('is-selected');
      if (answered) {
        if (band.id === trial.band.id) classes.push('is-correct');
        else if (isSelected) classes.push('is-wrong');
      }
      return `<button type="button" class="${classes.join(' ')}" data-band="${band.id}" ${answered ? 'disabled' : ''} aria-pressed="${isSelected}">
        <span class="band-option-index">${index + 1}</span>
        <span class="band-option-body"><strong>${esc(band.short)}</strong><small>${esc(band.range)}</small></span>
        <span class="band-option-mark">${answered && band.id === trial.band.id ? icon('check', { size: 16 }) : (isSelected && !answered ? icon('check', { size: 16 }) : '')}</span>
      </button>`;
    }).join('');
  }

  function directionButtons(answered, trial) {
    return [
      { id: 'boost', label: 'Realce', hint: 'a faixa ficou mais forte', icon: 'sparkles' },
      { id: 'cut', label: 'Corte', hint: 'a faixa ficou mais fraca', icon: 'undo' },
    ].map((dir) => {
      const isSelected = s.selectedDir === dir.id;
      const classes = ['dir-option'];
      if (isSelected) classes.push('is-selected');
      if (answered) {
        if (dir.id === trial.direction) classes.push('is-correct');
        else if (isSelected) classes.push('is-wrong');
      }
      return `<button type="button" class="${classes.join(' ')}" data-dir="${dir.id}" ${answered ? 'disabled' : ''} aria-pressed="${isSelected}">
        ${icon(dir.icon, { size: 18 })}
        <span><strong>${dir.label}</strong><small>${dir.hint}</small></span>
        ${answered && dir.id === trial.direction ? `<span class="dir-mark">${icon('check', { size: 16 })}</span>` : ''}
      </button>`;
    }).join('');
  }

  function feedbackHTML(trial) {
    const ok = trial && s.answers.length ? s.answers[s.answers.length - 1].correct : false;
    return `<div class="feedback ${ok ? 'is-correct' : 'is-wrong'}" role="status" aria-live="polite">
      <span class="feedback-icon">${icon(ok ? 'checkCircle' : 'alert', { size: 24 })}</span>
      <div class="feedback-body">
        <strong>${ok ? 'Você acertou!' : 'Quase! A resposta era outra.'}</strong>
        <p>A faixa alterada foi <strong>${esc(trial.band.name)}</strong>, com <strong>${directionLabel(trial.direction)}</strong> de ${formatDb(trial.db)} dB.</p>
        <p class="feedback-tip">${esc(trial.band.tip)}</p>
      </div>
      <button type="button" class="btn btn-primary feedback-next" data-action="next">${s.round >= s.total ? 'Ver resultado' : 'Próxima rodada'} ${icon('arrowRight', { size: 16 })}</button>
    </div>`;
  }

  function trialHTML() {
    const trial = s.trial;
    if (!trial) return '';
    const answered = s.phase === 'answered';
    const canVerify = Boolean(s.selectedBand && s.selectedDir);
    return `
      <p class="trial-material">${icon(trial.materialIcon || 'music', { size: 15 })} ${esc(trial.materialLabel || activeMaterial.label)} <small>${esc(trial.materialNote || activeMaterial.note)}</small></p>
      <div class="ab-grid" aria-label="Amostras de áudio">
        <button type="button" class="ab-card ${s.playing === 'a' ? 'is-playing' : ''} ${s.audioSelected === 'a' ? 'is-selected' : ''}" data-audio="a" aria-label="${s.playing === 'a' ? 'Pausar' : 'Ouvir'} amostra A, a referência" aria-pressed="${s.playing === 'a'}">
          <span class="ab-letter">A</span>
          <span class="ab-copy"><strong>Referência</strong><small>som original</small></span>
          <span class="ab-state">${icon(s.playing === 'a' ? 'pause' : 'play', { size: 22 })}</span>
        </button>
        <button type="button" class="ab-card ${s.playing === 'b' ? 'is-playing' : ''} ${s.audioSelected === 'b' ? 'is-selected' : ''}" data-audio="b" aria-label="${s.playing === 'b' ? 'Pausar' : 'Ouvir'} amostra B, a versão alterada" aria-pressed="${s.playing === 'b'}">
          <span class="ab-letter">B</span>
          <span class="ab-copy"><strong>Alterada</strong><small>uma faixa mudou</small></span>
          <span class="ab-state">${icon(s.playing === 'b' ? 'pause' : 'play', { size: 22 })}</span>
        </button>
      </div>
      <div class="ab-transport" aria-label="Controle de reprodução da amostra">
        <button type="button" class="transport-toggle" data-action="toggle-play" aria-label="${s.playing ? 'Pausar amostra selecionada' : 'Reproduzir amostra selecionada'}">${icon(s.playing ? 'pause' : 'play', { size: 20 })}</button>
        <div class="transport-main">
          <div class="transport-top">
            <span class="transport-label" data-transport-label>${(s.playing || s.audioSelected || 'a') === 'a' ? 'A · Referência' : 'B · Alterada'}</span>
            <span class="transport-time" data-transport-time>0:00 / ${fmtClock((s.playing || s.audioSelected || 'a') === 'a' ? trial.reference.duration : trial.altered.duration)}</span>
          </div>
          <div class="transport-bar" aria-hidden="true"><span data-transport-fill></span></div>
        </div>
      </div>
      <p class="ab-hint">${icon('info', { size: 14 })} As duas amostras têm a mesma intensidade percebida. A pista está no timbre.</p>
      <div class="answer-block">
        <p class="answer-title"><span>1</span> Qual faixa foi alterada?</p>
        <div class="band-options" role="group" aria-label="Escolha a faixa alterada">
          ${currentTrialBandButtons(trial, answered)}
        </div>
        <p class="answer-title"><span>2</span> O que aconteceu com ela?</p>
        <div class="dir-options" role="group" aria-label="Escolha realce ou corte">
          ${directionButtons(answered, trial)}
        </div>
        ${answered ? feedbackHTML(trial) : `<button type="button" class="btn btn-primary btn-lg verify-btn" data-action="verify" ${canVerify ? '' : 'disabled'}>Verificar resposta</button>`}
      </div>
      <p class="shortcut-hint">Atalhos: <kbd>A</kbd>/<kbd>B</kbd> tocam ou pausam · <kbd>1</kbd>–<kbd>5</kbd> escolhem a faixa · <kbd>R</kbd>/<kbd>C</kbd> escolhem a direção.</p>
    `;
  }

  function introHTML() {
    return `
      <div class="challenge-intro">
        <div class="intro-art" aria-hidden="true">
          <div class="intro-spectrum">
            <span style="--band-color:#ffb86b"></span><span style="--band-color:#ff8ca3"></span><span style="--band-color:#c79bff"></span><span style="--band-color:#7cc8ff"></span><span style="--band-color:#5feac5"></span>
          </div>
          <p class="intro-art-label">graves <span>→</span> agudos</p>
        </div>
        <div class="intro-copy">
          <p class="eyebrow">Treino de percepção</p>
          <h2>Ouça A. Ouça B. Encontre a diferença.</h2>
          <p>Em cada rodada, uma das cinco faixas recebe um realce ou um corte. Compare as amostras e escolha as duas respostas. O app ajusta a dificuldade em passos de 0,5 dB.</p>
          <ul class="intro-points">
            <li>${icon('check', { size: 15 })} 10 rodadas por sessão</li>
            <li>${icon('check', { size: 15 })} 5 faixas: graves, médios-graves, médios, médios-agudos e agudos</li>
            <li>${icon('check', { size: 15 })} play/pause e amostras longas (até 30 s)</li>
            <li>${icon('check', { size: 15 })} feedback imediato com uma dica de escuta</li>
          </ul>
          <p class="intro-material">${icon(activeMaterial.icon || 'music', { size: 15 })} Material atual: <strong>${esc(activeMaterial.label)}</strong><small>${esc(activeMaterial.note)}</small></p>
          <div class="intro-actions">
            <button type="button" class="btn btn-primary btn-lg" data-action="start">${icon('ear', { size: 19 })} Começar sessão</button>
            <span>Dificuldade inicial: <strong>${formatDb(s.db)} dB</strong></span>
          </div>
        </div>
      </div>
      ${s.error ? `<div class="inline-error" role="alert">${icon('alert', { size: 18 })}<span>${esc(s.error)}</span></div>` : ''}
    `;
  }

  function summaryHTML() {
    const accuracy = s.answers.length ? Math.round((s.correct / s.answers.length) * 100) : 0;
    const state = getState();
    let message = 'Cada acerto e cada erro afinaram seu ouvido um pouco mais. O importante é voltar amanhã.';
    if (accuracy >= 80) message = 'Excelente! Seu ouvido está lendo o espectro com precisão. A dificuldade vai subir nas próximas sessões.';
    else if (accuracy >= 50) message = 'Bom trabalho. Você já reconhece o caráter das faixas; agora é refinar a escuta.';
    return `
      <div class="summary-panel">
        <div class="summary-orb">${icon('trophy', { size: 30 })}</div>
        <p class="eyebrow">Sessão concluída</p>
        <h2>${s.correct} de ${s.total} acertos</h2>
        <p class="summary-lead">${message}</p>
        <div class="summary-stats">
          <div><span>Pontuação</span><strong>${fmtNumber(s.score)}</strong></div>
          <div><span>Precisão</span><strong>${fmtPercent(accuracy)}</strong></div>
          <div><span>Melhor sequência</span><strong>${s.bestSessionStreak}</strong></div>
          <div><span>Próxima dificuldade</span><strong>${formatDb(s.db)} dB</strong></div>
        </div>
        <div class="summary-actions">
          <button type="button" class="btn btn-primary btn-lg" data-action="start">${icon('rotate', { size: 18 })} Jogar de novo</button>
          <a class="btn btn-ghost" href="#/progresso">Ver meu ritmo</a>
        </div>
        <p class="summary-note">${icon('trophy', { size: 14 })} Melhor placar pessoal: <strong>${fmtNumber(state.ear.bestScore || 0)} pts</strong>.</p>
      </div>
    `;
  }

  function challengeHTML() {
    if (s.phase === 'idle') return introHTML();
    if (s.phase === 'summary') return summaryHTML();
    const level = levelForDb(s.db);
    const loading = s.phase === 'loading';
    const dots = Array.from({ length: s.total }, (_, i) => {
      const index = i;
      let cls = '';
      if (index < s.answers.length) cls = s.answers[index].correct ? 'is-correct' : 'is-wrong';
      else if (index === s.round - 1 && !loading && s.phase === 'listening') cls = 'is-current';
      return `<span class="round-dot ${cls}"></span>`;
    }).join('');
    return `
      <div class="challenge-head">
        <div>
          <p class="eyebrow">${loading ? 'Preparando o áudio' : s.phase === 'answered' ? 'Resultado da rodada' : 'Rodada em andamento'}</p>
          <p class="round-line"><strong>${s.round}</strong><span>/ ${s.total}</span><small>rodadas</small></p>
        </div>
        <div class="challenge-stats">
          <span class="stat-chip">${icon('target', { size: 15 })} Nível ${level} · ${formatDb(s.db)} dB</span>
          <span class="stat-chip">${icon('star', { size: 15 })} ${fmtNumber(s.score)} pts</span>
          <span class="stat-chip">${icon('checkCircle', { size: 15 })} ${s.correct} ${plural(s.correct, 'acerto', 'acertos')}</span>
        </div>
      </div>
      <div class="round-dots" aria-hidden="true">${dots}</div>
      ${loading ? `<div class="challenge-loading" role="status"><span class="spinner big"></span><p>Montando o som e aplicando a alteração…</p></div>` : trialHTML()}
    `;
  }

  function syncAudioUI() {
    if (!challengeEl) return;
    challengeEl.querySelectorAll('[data-audio]').forEach((button) => {
      const which = button.dataset.audio;
      const active = s.playing === which;
      const selected = s.audioSelected === which;
      button.classList.toggle('is-playing', active);
      button.classList.toggle('is-selected', selected);
      const stateEl = button.querySelector('.ab-state');
      if (stateEl) stateEl.innerHTML = icon(active ? 'pause' : 'play', { size: 22 });
      button.setAttribute('aria-label', `${active ? 'Pausar' : 'Ouvir'} amostra ${which.toUpperCase()}${which === 'a' ? ', a referência' : ', a versão alterada'}`);
      button.setAttribute('aria-pressed', String(active));
    });
    updateTransportProgress();
  }

  function updateTransportProgress() {
    if (!s.trial) return;
    const which = s.playing || s.audioSelected || 'a';
    const buffer = which === 'a' ? s.trial.reference : s.trial.altered;
    const duration = buffer ? buffer.duration : 0;
    let position = s.audioPausedAt || 0;
    if (playback && audio.ctx) {
      position = playback.offset + (audio.ctx.currentTime - playback.startedAt);
    }
    position = Math.max(0, Math.min(duration, position));
    const labelEl = challengeEl.querySelector('[data-transport-label]');
    if (labelEl) labelEl.textContent = which === 'a' ? 'A · Referência' : 'B · Alterada';
    const timeEl = challengeEl.querySelector('[data-transport-time]');
    if (timeEl) timeEl.textContent = `${fmtClock(position)} / ${fmtClock(duration)}`;
    const fill = challengeEl.querySelector('[data-transport-fill]');
    if (fill) fill.style.width = `${duration ? Math.min(100, (position / duration) * 100) : 0}%`;
    const toggle = challengeEl.querySelector('[data-action="toggle-play"]');
    if (toggle) {
      toggle.innerHTML = icon(s.playing ? 'pause' : 'play', { size: 20 });
      toggle.setAttribute('aria-label', s.playing ? 'Pausar amostra selecionada' : 'Reproduzir amostra selecionada');
      toggle.setAttribute('aria-pressed', String(Boolean(s.playing)));
    }
  }

  function renderChallenge() {
    challengeEl.innerHTML = challengeHTML();
    syncAudioUI();
    updateTransportProgress();
  }

  function syncSelectionUI() {
    if (s.phase !== 'listening') return;
    challengeEl.querySelectorAll('[data-band]').forEach((button) => {
      const selected = button.dataset.band === s.selectedBand;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
      const mark = button.querySelector('.band-option-mark');
      if (mark) mark.innerHTML = selected ? icon('check', { size: 16 }) : '';
    });
    challengeEl.querySelectorAll('[data-dir]').forEach((button) => {
      const selected = button.dataset.dir === s.selectedDir;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    const verify = challengeEl.querySelector('[data-action="verify"]');
    if (verify) verify.disabled = !(s.selectedBand && s.selectedDir);
  }

  function startProgressTimer() {
    if (progressTimer) return;
    progressTimer = window.setInterval(() => {
      if (!alive) return;
      updateTransportProgress();
    }, 100);
  }

  function stopProgressTimer() {
    if (progressTimer) {
      window.clearInterval(progressTimer);
      progressTimer = 0;
    }
  }

  async function startPlayback(which, { resume = false } = {}) {
    if (!s.trial || (s.phase !== 'listening' && s.phase !== 'answered')) return;
    if (which !== 'a' && which !== 'b') return;
    const request = ++playbackRequest;
    try {
      await audio.init();
    } catch {
      toast('Não consegui iniciar o áudio. Verifique o volume e as permissões do navegador.', 'error');
      return;
    }
    if (!alive || request !== playbackRequest) return;
    const buffer = which === 'a' ? s.trial.reference : s.trial.altered;
    const duration = buffer.duration;
    const offset = resume && s.audioSelected === which && s.audioPausedAt > 0
      ? Math.min(s.audioPausedAt, Math.max(0, duration - 0.01))
      : 0;
    if (playback) {
      audio.stopSource(playback.source);
      playback = null;
    }
    // Também interrompe o laboratório e qualquer outro som da página.
    if (audio.ctx) audio.stopAll();
    s.playToken += 1;
    const token = s.playToken;
    s.audioSelected = which;
    s.playing = which;
    s.audioPausedAt = offset;
    const source = audio.playBuffer(buffer, {
      offset,
      onEnded: () => {
        if (!alive || token !== s.playToken) return;
        playback = null;
        s.playing = null;
        s.audioPausedAt = 0;
        stopProgressTimer();
        syncAudioUI();
      },
    });
    playback = { which, buffer, source, offset, startedAt: audio.ctx.currentTime };
    startProgressTimer();
    syncAudioUI();
  }

  function pausePlayback() {
    if (!playback || !audio.ctx) return;
    const { which, buffer } = playback;
    const position = Math.max(0, Math.min(buffer.duration, playback.offset + (audio.ctx.currentTime - playback.startedAt)));
    playbackRequest += 1;
    s.playToken += 1;
    audio.stopSource(playback.source);
    playback = null;
    s.playing = null;
    s.audioSelected = which;
    s.audioPausedAt = Math.min(position, Math.max(0, buffer.duration - 0.01));
    stopProgressTimer();
    syncAudioUI();
  }

  function stopPlayback({ reset = false } = {}) {
    playbackRequest += 1;
    s.playToken += 1;
    if (playback) {
      audio.stopSource(playback.source);
      playback = null;
    }
    s.playing = null;
    if (reset) s.audioPausedAt = 0;
    stopProgressTimer();
    syncAudioUI();
  }

  function handleSample(which) {
    if (!s.trial || (s.phase !== 'listening' && s.phase !== 'answered')) return;
    if (s.playing === which) {
      pausePlayback();
      return;
    }
    const resume = !s.playing && s.audioSelected === which && s.audioPausedAt > 0.05;
    startPlayback(which, { resume });
  }

  function togglePlayback() {
    if (!s.trial || (s.phase !== 'listening' && s.phase !== 'answered')) return;
    if (s.playing) {
      pausePlayback();
      return;
    }
    const which = s.audioSelected || 'a';
    startPlayback(which, { resume: s.audioPausedAt > 0.05 });
  }

  function stopAudio() {
    stopPlayback({ reset: true });
    if (audio.ctx) audio.stopAll();
    s.audioSelected = 'a';
    s.audioPausedAt = 0;
    syncAudioUI();
  }

  async function loadTrial() {
    const generation = ++s.generation;
    stopAudio();
    s.phase = 'loading';
    s.trial = null;
    s.selectedBand = null;
    s.selectedDir = null;
    s.error = null;
    s.audioSelected = 'a';
    s.audioPausedAt = 0;
    renderChallenge();
    const band = BANDS[Math.floor(Math.random() * BANDS.length)];
    const direction = Math.random() < 0.5 ? 'boost' : 'cut';
    const material = activeMaterial;
    try {
      let pair;
      if (material.kind === 'synth') {
        pair = await buildEarPair({ kind: material.mode, bandId: band.id, direction, db: s.db, seed: randomSeed() });
      } else {
        pair = await buildEarPairFromBase(material.base, { bandId: band.id, direction, db: s.db });
      }
      if (!alive || generation !== s.generation) return;
      s.trial = {
        ...pair,
        band,
        direction,
        db: s.db,
        kind: material.kind === 'synth' ? material.mode : 'external',
        materialId: material.id,
        materialLabel: material.label,
        materialNote: material.note,
        materialIcon: material.icon,
      };
      s.phase = 'listening';
      s.selectedBand = null;
      s.selectedDir = null;
      renderChallenge();
    } catch (error) {
      console.error(error);
      if (!alive || generation !== s.generation) return;
      s.phase = 'idle';
      s.error = 'Não consegui preparar o áudio deste treino. Verifique se o navegador permite Web Audio e tente novamente.';
      renderChallenge();
      toast('Falha ao preparar o treino de ouvido.', 'error');
    }
  }

  function startSession() {
    if (s.phase === 'loading') return;
    stopAudio();
    s.phase = 'loading';
    s.round = 1;
    s.score = 0;
    s.correct = 0;
    s.answers = [];
    s.sessionStreak = 0;
    s.bestSessionStreak = 0;
    s.trial = null;
    s.selectedBand = null;
    s.selectedDir = null;
    s.error = null;
    const state = getState();
    s.db = normalizeDb(state.ear.difficultyDb);
    renderChallenge();
    loadTrial();
  }

  function selectBand(bandId) {
    if (s.phase !== 'listening' || !BAND_BY_ID[bandId]) return;
    s.selectedBand = bandId;
    syncSelectionUI();
  }

  function selectDir(dir) {
    if (s.phase !== 'listening' || !['boost', 'cut'].includes(dir)) return;
    s.selectedDir = dir;
    syncSelectionUI();
  }

  function verifyAnswer() {
    if (s.phase !== 'listening' || !s.trial || !s.selectedBand || !s.selectedDir) return;
    const trial = s.trial;
    const correct = s.selectedBand === trial.band.id && s.selectedDir === trial.direction;
    s.phase = 'answered';
    if (correct) {
      s.correct += 1;
      s.score += pointsForDb(trial.db);
      s.sessionStreak += 1;
      s.bestSessionStreak = Math.max(s.bestSessionStreak, s.sessionStreak);
    } else {
      s.sessionStreak = 0;
    }
    s.answers.push({ bandId: trial.band.id, direction: trial.direction, correct, bandName: trial.band.name });
    s.db = nextDifficulty(trial.db, correct);
    const sessionFinished = s.round >= s.total;
    updateState((state) => {
      const ear = state.ear;
      ear.trials += 1;
      ear.correct += correct ? 1 : 0;
      ear.streak = correct ? (ear.streak || 0) + 1 : 0;
      ear.bestStreak = Math.max(ear.bestStreak || 0, ear.streak);
      ear.difficultyDb = s.db;
      if (!ear.byBand[trial.band.id]) ear.byBand[trial.band.id] = { trials: 0, correct: 0 };
      ear.byBand[trial.band.id].trials += 1;
      if (correct) ear.byBand[trial.band.id].correct += 1;
      if (!ear.byDirection[trial.direction]) ear.byDirection[trial.direction] = { trials: 0, correct: 0 };
      ear.byDirection[trial.direction].trials += 1;
      if (correct) ear.byDirection[trial.direction].correct += 1;
      addActivity(state, 'ear');
      if (sessionFinished) {
        ear.sessions = (ear.sessions || 0) + 1;
        ear.bestScore = Math.max(ear.bestScore || 0, s.score);
      }
    });
    renderChallenge();
    renderPersonal();
    const next = challengeEl.querySelector('[data-action="next"]');
    if (next) next.focus({ preventScroll: true });
  }

  function nextRound() {
    if (s.phase !== 'answered') return;
    if (s.round >= s.total) {
      s.phase = 'summary';
      s.trial = null;
      stopAudio();
      renderChallenge();
      return;
    }
    s.round += 1;
    loadTrial();
  }

  async function setLabStatus(text) {
    labStatusEl.textContent = text || '';
  }

  function getLabBase() {
    if (labCache.mode === s.mode && labCache.base) return labCache.base;
    labCache = {
      mode: s.mode,
      base: s.mode === 'ruido' ? createNoiseBase(randomSeed()) : createMusicBase(randomSeed()),
      variants: new Map(),
    };
    return labCache.base;
  }

  async function playLab(bandId, direction) {
    const band = BAND_BY_ID[bandId];
    if (!band) return;
    const token = ++labToken;
    s.playToken += 1;
    s.playing = null;
    syncAudioUI();
    if (audio.ctx) audio.stopAll();
    await setLabStatus(`Preparando ${band.name.toLowerCase()}…`);
    try {
      await audio.init();
      const base = getLabBase();
      const key = `${s.mode}:${bandId}:${direction}`;
      let buffer = labCache.variants.get(key);
      if (!buffer) {
        buffer = await renderLabVariant(base, bandId, direction, EAR_RULES.labDb);
        labCache.variants.set(key, buffer);
      }
      if (!alive || token !== labToken) return;
      audio.stopAll();
      await setLabStatus(`${band.name}: ${directionLabel(direction)} de ${formatDb(EAR_RULES.labDb)} dB`);
      audio.playBuffer(buffer, {
        onEnded: () => { if (alive && token === labToken) setLabStatus(`${band.name}: ${directionLabel(direction)} de ${formatDb(EAR_RULES.labDb)} dB`); },
      });
    } catch (error) {
      console.error(error);
      if (alive) {
        await setLabStatus('');
        toast('Não consegui gerar o exemplo do laboratório.', 'error');
      }
    }
  }

  async function playLabReference() {
    const token = ++labToken;
    s.playToken += 1;
    s.playing = null;
    syncAudioUI();
    if (audio.ctx) audio.stopAll();
    try {
      await audio.init();
      const base = getLabBase();
      if (!alive || token !== labToken) return;
      audio.stopAll();
      await setLabStatus('Referência: som sem alteração');
      audio.playBuffer(base, { onEnded: () => { if (alive && token === labToken) setLabStatus('Referência: som sem alteração'); } });
    } catch (error) {
      console.error(error);
      if (alive) toast('Não consegui tocar a referência.', 'error');
    }
  }

  function setMode(mode) {
    if (!['musica', 'ruido'].includes(mode) || s.mode === mode) return;
    s.mode = mode;
    updateState((state) => { state.settings.earMode = mode; });
    labCache = { mode: null, base: null, variants: new Map() };
    labToken += 1;
    if (audio.ctx) audio.stopAll();
    s.playToken += 1;
    s.playing = null;
    labStatusEl.textContent = '';
    syncAudioUI();
    if (typeof syncModeUI === "function") if (typeof syncModeUI === "function") syncModeUI();
    if (s.phase === 'listening' || s.phase === 'answered' || s.phase === 'loading') {
      toast(`Próximas rodadas: ${modeLabel(mode)}.`, 'info', 2400);
    }
  }

  function playAB(which) {
    handleSample(which);
  }

  function syncModeUI() {
    syncMaterialUI();
  }

  sourcePanelEl.addEventListener('input', (event) => {
    const inp = event.target.closest('input');
    if (!inp) return;
    if (ui.panel === 'apple') ui.apple.query = inp.value;
    else if (ui.panel === 'youtube') ui.youtube.query = inp.value;
  });

  sourcePanelEl.addEventListener('submit', (event) => {
    event.preventDefault();
    if (ui.panel === 'apple') searchApple();
    else if (ui.panel === 'youtube') searchYoutube();
  });

  sourcePanelEl.addEventListener('change', (event) => {
    const input = event.target.closest('input[type="file"]');
    if (input && input.files && input.files[0]) loadLocalFile(input.files[0]);
  });

  function handleClick(event) {
    const srcBtn = event.target.closest('[data-source-tab]');
    if (srcBtn) { setSourcePanel(srcBtn.dataset.sourceTab); return; }
    const prevBtn = event.target.closest('[data-preview-use]');
    if (prevBtn) { usePreview(prevBtn.dataset.previewUse, Number(prevBtn.dataset.previewIndex)); return; }
    const pickFileBtn = event.target.closest('[data-action="pick-file"], [data-pick-file]');
    if (pickFileBtn) {
      const inp = sourcePanelEl.querySelector('input[type="file"]');
      if (inp) inp.click();
      return;
    }
    const target = event.target.closest('button, a');
    if (!target) return;
    if (target.dataset.action === 'start') {
      startSession();
      return;
    }
    if (target.dataset.action === 'next') {
      nextRound();
      return;
    }
    if (target.dataset.action === 'verify') {
      verifyAnswer();
      return;
    }
    if (target.dataset.audio) {
      playAB(target.dataset.audio);
      return;
    }
    if (target.dataset.band) {
      selectBand(target.dataset.band);
      return;
    }
    if (target.dataset.dir) {
      selectDir(target.dataset.dir);
      return;
    }
    if (target.dataset.mode) {
      setMode(target.dataset.mode);
      return;
    }
    if (target.dataset.action === 'lab-ref') {
      playLabReference();
      return;
    }
    if (target.dataset.labBand) {
      playLab(target.dataset.labBand, target.dataset.labDir);
    }
  }

  function handleKeydown(event) {
    if (!alive || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    const activeTag = (document.activeElement?.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(activeTag)) return;
    const key = event.key.toLowerCase();
    const isEnter = key === 'enter' || key === ' ';
    const onControl = ['button', 'a', 'summary'].includes(activeTag);
    if (isEnter && onControl) return;
    if (s.phase === 'listening' || s.phase === 'answered') {
      if (key === 'a') { event.preventDefault(); playAB('a'); return; }
      if (key === 'b') { event.preventDefault(); playAB('b'); return; }
    }
    if (s.phase === 'listening') {
      if (/^[1-5]$/.test(key)) {
        event.preventDefault();
        selectBand(BANDS[Number(key) - 1].id);
        return;
      }
      if (key === 'r') { event.preventDefault(); selectDir('boost'); return; }
      if (key === 'c') { event.preventDefault(); selectDir('cut'); return; }
      if (isEnter && s.selectedBand && s.selectedDir) {
        event.preventDefault();
        verifyAnswer();
      }
    } else if (s.phase === 'answered' && isEnter) {
      event.preventDefault();
      nextRound();
    }
  }

  page.addEventListener('click', handleClick);
  window.addEventListener('keydown', handleKeydown);

  if (typeof syncModeUI === "function") if (typeof syncModeUI === "function") syncModeUI();
  renderChallenge();
  renderPersonal();

  return () => {
    alive = false;
    labToken += 1;
    window.removeEventListener('keydown', handleKeydown);
    if (audio.ctx) audio.stopAll();
  };
}
