import { icon, esc, toast, fmtNumber, fmtPercent, fmtDuration, fmtDateTime, plural } from '../components.js';
import { getState, updateState, addActivity } from '../store.js';
import { compatibleKeys } from '../music.js';
import { analyzeAudioBuffer, keyConfidenceLabel } from '../dsp.js';

const QUICK_SEARCHES = [
  { label: 'Get Lucky', q: 'Get Lucky Daft Punk' },
  { label: 'Let It Be', q: 'Let It Be The Beatles' },
  { label: 'Evidências', q: 'Evidências Chitãozinho & Xororó' },
  { label: 'Zombie', q: 'Zombie The Cranberries' },
  { label: 'As It Was', q: 'As It Was Harry Styles' },
];

function safeHttps(url) {
  if (!url) return '';
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
}

function isLikelyUrl(text) {
  const value = String(text || '').trim();
  if (/^https?:\/\//i.test(value)) return true;
  return /^(music\.apple\.com|itunes\.apple\.com|(?:www\.|m\.|music\.)?youtube\.com|youtu\.be)\//i.test(value);
}

function normalizeLink(text) {
  const value = String(text || '').trim();
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value}`;
}

function proxyAudio(url) {
  return `/api/audio?url=${encodeURIComponent(url)}`;
}

function artworkHtml(track, className = 'track-cover') {
  const art = safeHttps(track.artwork);
  if (art) {
    return `<img class="${className}" src="${esc(art)}" alt="Capa de ${esc(track.title)}" width="72" height="72" loading="lazy" referrerpolicy="no-referrer">`;
  }
  return `<span class="${className} cover-placeholder" aria-hidden="true">${icon('music', { size: 24 })}</span>`;
}

function metaLine(track) {
  return [track.artist, track.album, track.year, track.genre].filter(Boolean).join(' · ');
}

async function readError(response) {
  try {
    const data = await response.json();
    if (data && data.error) return data.error;
  } catch {
    // sem JSON
  }
  return `O servidor respondeu com erro ${response.status}.`;
}

async function apiGet(path) {
  let response;
  try {
    response = await fetch(path, { headers: { Accept: 'application/json' } });
  } catch {
    throw new Error('Sem conexão com o servidor local do app. Verifique se ele ainda está rodando.');
  }
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

function analysisSourceNote(model) {
  if (model.youtube) {
    return 'A análise usa o preview da versão encontrada no catálogo Apple Music, não o áudio do YouTube. Pode ser outra versão, remix ou edição.';
  }
  return '';
}

function keyBlockHtml(analysis) {
  const key = analysis.key || {};
  const code = key.camelot || '—';
  const name = key.name || 'Tom não identificado';
  return `<div class="analysis-key-block">
    <span class="eyebrow">Tom estimado</span>
    <div class="analysis-key-line"><span class="camelot-code">${esc(code)}</span><div><strong>${esc(name)}</strong><small>Confiança ${esc(key.confidenceLabel || 'baixa')}${key.second && key.second.name ? ` · alternativa: ${esc(key.second.name)}` : ''}</small></div></div>
  </div>`;
}

function metersHtml(analysis) {
  const bpm = analysis.bpm || 0;
  return `<div class="analysis-numbers">
    <div class="analysis-number">
      <span class="eyebrow">BPM</span>
      <strong>${bpm || '—'}</strong>
      <small>Pulso ${esc(analysis.pulseLabel || 'fraco')}${bpm ? ' · estimado' : ''}</small>
    </div>
    <div class="analysis-number">
      <span class="eyebrow">Energia</span>
      <strong>${analysis.energy}<span>/100</span></strong>
      <div class="progress slim"><span class="fill-energy" style="width:${analysis.energy}%"></span></div>
      <small>${esc(analysis.energyLabel || 'média')} · heurística</small>
    </div>
    <div class="analysis-number">
      <span class="eyebrow">Dançabilidade</span>
      <strong>${analysis.danceability}<span>/100</span></strong>
      <div class="progress slim"><span class="fill-dance" style="width:${analysis.danceability}%"></span></div>
      <small>${esc(analysis.danceabilityLabel || 'média')} · heurística</small>
    </div>
  </div>`;
}

function compatHtml(analysis) {
  const code = analysis.key?.camelot;
  if (!code) return '';
  const compat = compatibleKeys(code);
  const chips = compat.strong
    .filter((item) => item.code !== code)
    .map((item) => `<a class="compat-chip" href="#/dj/camelot?key=${encodeURIComponent(item.code)}"><strong>${esc(item.code)}</strong><span>${esc(item.key.name)}</span><small>${esc(item.role)}</small></a>`)
    .join('');
  return `<div class="analysis-compat">
    <div class="compat-head"><span class="eyebrow">Próximos tons compatíveis</span><a class="text-link" href="#/dj/camelot?key=${encodeURIComponent(code)}">Abrir na roda ${icon('arrowRight', { size: 15 })}</a></div>
    <div class="compat-grid">${chips}</div>
  </div>`;
}

function analysisCardHtml(model) {
  const track = model.currentTrack;
  const analysis = model.analysis;
  if (!track || !analysis) return '';
  const apple = safeHttps(track.appleMusicUrl);
  const note = analysisSourceNote(model);
  return `<article class="analysis-card">
    <div class="analysis-head">
      ${artworkHtml(track, 'analysis-cover')}
      <div class="analysis-title">
        <p class="eyebrow">Análise estimativa</p>
        <h2>${esc(track.title)}</h2>
        <p>${esc(track.artist)}${track.album ? ` · <span class="muted">${esc(track.album)}</span>` : ''}</p>
        <p class="tiny-note">${icon('info', { size: 13 })} Estimativa automática, não é um laudo profissional.</p>
      </div>
      <div class="analysis-links">
        ${apple ? `<a class="btn btn-ghost btn-sm" href="${esc(apple)}" target="_blank" rel="noopener noreferrer">${icon('apple', { size: 14 })} Apple Music</a>` : ''}
        <a class="btn btn-primary btn-sm" href="#/dj/camelot?key=${encodeURIComponent(analysis.key?.camelot || '8B')}">${icon('disc', { size: 15 })} Ver no Camelot</a>
      </div>
    </div>
    ${track.previewUrl ? `<div class="analysis-audio"><span class="eyebrow">Prévia analisada</span><audio class="analysis-player" controls preload="metadata" src="${esc(proxyAudio(track.previewUrl))}"></audio></div>` : ''}
    <div class="analysis-core">
      ${keyBlockHtml(analysis)}
      ${metersHtml(analysis)}
    </div>
    ${compatHtml(analysis)}
    <div class="analysis-story">
      <p><strong>Leitura do app:</strong> ${esc(keyBlockReading(analysis))} A energia ficou <strong>${esc(analysis.energyLabel)}</strong> e a dançabilidade, <strong>${esc(analysis.danceabilityLabel)}</strong>.</p>
      <details class="mini-details">
        <summary>Ver detalhes técnicos ${icon('chevronDown', { size: 14 })}</summary>
        <dl class="analysis-facts">
          <div><dt>Duração analisada</dt><dd>${analysis.metrics.durationSec.toLocaleString('pt-BR')} s</dd></div>
          <div><dt>Pulso</dt><dd>${esc(analysis.pulseLabel)} (${fmtPercent(Math.round(analysis.pulseClarity * 100))})</dd></div>
          <div><dt>Loudness approx.</dt><dd>${analysis.metrics.loudnessDb.toLocaleString('pt-BR')} dBFS</dd></div>
          <div><dt>Centróide espectral</dt><dd>${fmtNumber(analysis.metrics.centroidHz)} Hz</dd></div>
          <div><dt>Taxa de ataques</dt><dd>${analysis.metrics.onsetRate.toLocaleString('pt-BR')} por segundo</dd></div>
          <div><dt>Confiança do tom</dt><dd>${esc(keyConfidenceLabel(analysis.key.margin))} (margem ${analysis.key.margin.toFixed(2)})</dd></div>
        </dl>
      </details>
    </div>
    ${note ? `<p class="source-note">${icon('youtube', { size: 14 })} ${esc(note)}</p>` : ''}
    <p class="analysis-disclaimer">${icon('alert', { size: 15 })} BPM, tonalidade, energia e dançabilidade são estimativas calculadas a partir de um preview público. Tons relativos (maior/menor) compartilham as mesmas notas e podem ser confundidos; versões diferentes, modulações ou mixagens muito dinâmicas também alteram o resultado. Confirme de ouvido.</p>
  </article>`;
}

function keyBlockReading(analysis) {
  const key = analysis.key || {};
  const code = key.camelot ? ` (Camelot ${key.camelot})` : '';
  const bpm = analysis.bpm ? `, com cerca de ${analysis.bpm} BPM` : '';
  return `a música parece estar em ${key.name || 'um tom não identificado'}${code}${bpm}.`;
}

function analysisLoadingHtml(track) {
  return `<article class="analysis-card is-loading" role="status">
    <div class="analysis-head">
      ${artworkHtml(track, 'analysis-cover')}
      <div class="analysis-title">
        <p class="eyebrow">Analisando</p>
        <h2>${esc(track.title)}</h2>
        <p>${esc(track.artist)}</p>
      </div>
      <div class="analysis-links"><span class="source-badge">${icon('wave', { size: 14 })} preview + DSP</span></div>
    </div>
    <div class="analysis-loading">
      <span class="spinner big" aria-hidden="true"></span>
      <div><strong>Ouvindo o preview com algoritmos…</strong><p>Extraindo pulso, croma e características de energia. Em geral leva de 1 a 3 segundos.</p></div>
    </div>
  </article>`;
}

function analysisErrorHtml(track, message) {
  return `<article class="analysis-card is-error">
    <div class="analysis-head">
      ${artworkHtml(track, 'analysis-cover')}
      <div class="analysis-title">
        <p class="eyebrow">Não deu para analisar</p>
        <h2>${esc(track.title)}</h2>
        <p>${esc(track.artist)}</p>
      </div>
    </div>
    <div class="inline-message is-error">
      <span class="inline-icon">${icon('alert', { size: 19 })}</span>
      <div><strong>O que aconteceu?</strong><p>${esc(message)}</p></div>
    </div>
    <div class="analysis-links">
      <button type="button" class="btn btn-primary btn-sm" data-action="retry-analysis">${icon('rotate', { size: 15 })} Tentar de novo</button>
      <button type="button" class="btn btn-ghost btn-sm" data-action="clear-analysis">Fechar</button>
    </div>
  </article>`;
}

export function renderMusic(root, _ctx, _param, query = {}) {
  document.title = 'Músicas · Teoria Musical';
  const initialQuery = (query.q || '').toString();

  root.innerHTML = `
    <div class="page music-page">
      <header class="page-head music-head">
        <div>
          <p class="eyebrow">Músicas &amp; streaming</p>
          <h1>Qual é o BPM e o tom dessa música?</h1>
          <p class="lead">Busque pelo nome ou cole um link do Apple Music ou do YouTube. O app procura um preview público, ouve o trecho com algoritmos e devolve uma leitura <strong>estimativa</strong> de BPM, tonalidade, energia e dançabilidade.</p>
        </div>
        <div class="estimate-badge">
          ${icon('info', { size: 19 })}
          <span><strong>Classificação estimativa</strong><small>Não é laudo nem substitui seu ouvido.</small></span>
        </div>
      </header>

      <div class="callout callout-warning estimate-banner">
        <span class="callout-emoji" aria-hidden="true">${icon('wave', { size: 19 })}</span>
        <p>O resultado depende do <strong>preview</strong> (em geral, 30 segundos) e da versão encontrada no catálogo. Energia e dançabilidade são <strong>heurísticas subjetivas</strong>. Use como ponto de partida e confirme de ouvido — principalmente antes de confiar em uma transição.</p>
      </div>

      <section class="music-search card" aria-labelledby="search-heading">
        <div class="search-top">
          <div>
            <p class="eyebrow">Buscar ou colar link</p>
            <h2 id="search-heading">O que você quer ouvir melhor?</h2>
          </div>
          <span class="search-provider">${icon('apple', { size: 15 })} catálogo Apple Music · YouTube</span>
        </div>
        <form class="search-form" id="music-search-form" novalidate>
          <label class="sr-only" for="music-query">Nome da música, artista ou link</label>
          <span class="search-icon" aria-hidden="true">${icon('search', { size: 19 })}</span>
          <input id="music-query" name="q" type="search" inputmode="text" autocomplete="off" spellcheck="false" placeholder="Ex.: Daft Punk – Get Lucky, ou cole um link do Apple Music / YouTube" value="${esc(initialQuery)}" required>
          <button class="btn btn-primary" type="submit">${icon('wave', { size: 17 })} Analisar</button>
        </form>
        <p class="search-hint">${icon('link', { size: 14 })} Links do Apple Music funcionam melhor quando incluem a faixa (<code>?i=...</code>). Do YouTube, o app usa título e artista para localizar uma versão no catálogo — o áudio do vídeo não é baixado.</p>
        <div class="quick-searches" aria-label="Buscas rápidas">
          <span>Experimente:</span>
          ${QUICK_SEARCHES.map((item) => `<button type="button" class="chip-btn" data-quick-search="${esc(item.q)}">${esc(item.label)}</button>`).join('')}
        </div>
      </section>

      <div id="music-analysis" class="music-analysis" hidden></div>
      <div id="music-results" class="music-results" hidden></div>

      <section id="music-recent-section" class="music-recent" hidden>
        <div class="section-head compact">
          <div><p class="eyebrow">Histórico local</p><h2>Últimas análises</h2></div>
          <p class="section-sub">Ficam salvas apenas neste navegador.</p>
        </div>
        <div class="recent-grid" id="music-recent"></div>
      </section>

      <details class="method-details card">
        <summary>Como a estimativa é feita — e quais são os limites ${icon('chevronDown', { size: 16 })}</summary>
        <div class="method-grid">
          <section><h3>${icon('chart', { size: 17 })} BPM e pulso</h3><p>O preview é convertido para mono em 22.050 Hz. Um fluxo espectral com ênfase em graves/médios detecta ataques; a autocorrelação desse envelope sugere o período da batida, com um prior suave para a faixa típica de 90–130 BPM.</p></section>
          <section><h3>${icon('target', { size: 17 })} Tonalidade</h3><p>O croma (energia por classe de altura) é comparado aos perfis maiores e menores de Krumhansl-Schmuckler. O maior grau de correlação vira o tom estimado; a margem para o segundo colocado indica a confiança.</p></section>
          <section><h3>${icon('flame', { size: 17 })} Energia e dançabilidade</h3><p>Combinamos loudness, brilho espectral, proporção de agudos/graves, densidade de ataques, BPM e clareza de pulso. São heurísticas para comparar músicas entre si — não uma medida objetiva de “qualidade” ou de sucesso na pista.</p></section>
          <section><h3>${icon('link', { size: 17 })} De onde vêm os dados</h3><p>Busca, capas e previews: catálogo público do Apple Music (iTunes Search API). Links do YouTube: título, canal e miniatura via oEmbed; em seguida procuramos uma faixa equivalente no catálogo. O áudio do YouTube não é baixado.</p></section>
        </div>
        <p class="method-limit">${icon('info', { size: 15 })} Sem preview disponível, não há análise. Previews podem ser edits, remixes ou trechos diferentes do que você ouve em outro serviço. Em músicas com modulação ou batidas irregulares, BPM e tom podem variar ao longo da faixa.</p>
      </details>

      <footer class="page-footer">
        <span>${icon('lock', { size: 14 })} Seu histórico fica neste navegador; as buscas vão para Apple/YouTube via servidor local.</span>
        <span>Feito para estudar — ouça e tire suas próprias conclusões.</span>
      </footer>
    </div>
  `;

  const page = root.querySelector('.music-page');
  const form = page.querySelector('#music-search-form');
  const input = page.querySelector('#music-query');
  const analysisEl = page.querySelector('#music-analysis');
  const resultsEl = page.querySelector('#music-results');
  const recentSection = page.querySelector('#music-recent-section');
  const recentEl = page.querySelector('#music-recent');

  const model = {
    results: [],
    resultsMode: 'search',
    resultsLoading: false,
    resultsLoadingLabel: 'Buscando no catálogo Apple Music…',
    resultsError: null,
    resultsHeading: '',
    resultsNote: '',
    resultsVisible: false,
    youtube: null,
    currentTrack: null,
    analysis: null,
    analysisStatus: 'idle',
    analysisError: null,
  };

  let searchGen = 0;
  let analysisGen = 0;
  let alive = true;

  function scrollToElement(el, onlyIfNeeded = true) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const inView = rect.top >= 0 && rect.top < window.innerHeight * 0.72;
    if (onlyIfNeeded && inView) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  function renderAnalysis() {
    if (!model.currentTrack) {
      analysisEl.hidden = true;
      analysisEl.innerHTML = '';
      return;
    }
    analysisEl.hidden = false;
    if (model.analysisStatus === 'loading') {
      analysisEl.innerHTML = analysisLoadingHtml(model.currentTrack);
    } else if (model.analysisStatus === 'error') {
      analysisEl.innerHTML = analysisErrorHtml(model.currentTrack, model.analysisError || 'Tente novamente.');
    } else if (model.analysisStatus === 'done' && model.analysis) {
      analysisEl.innerHTML = analysisCardHtml(model);
    }
  }

  function youtubeCardHtml(yt) {
    const url = safeHttps(yt.url);
    const thumb = safeHttps(yt.thumbnail);
    return `<article class="youtube-card">
      <a class="youtube-thumb" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir vídeo no YouTube: ${esc(yt.title)}">
        ${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
        <span class="youtube-play">${icon('play', { size: 22 })}</span>
      </a>
      <div class="youtube-body">
        <p class="eyebrow">${icon('youtube', { size: 14 })} link do YouTube</p>
        <h3>${esc(yt.title)}</h3>
        <p class="muted">${esc(yt.author || '')}</p>
        <p class="tiny-note">${icon('search', { size: 14 })} Usamos título e canal para procurar uma faixa equivalente no catálogo Apple Music. O áudio do vídeo não é analisado.</p>
        <div class="youtube-actions">
          <a class="btn btn-ghost btn-sm" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon('external', { size: 14 })} Abrir no YouTube</a>
        </div>
      </div>
    </article>`;
  }

  function resultCardHtml(track, index) {
    const art = safeHttps(track.artwork);
    const apple = safeHttps(track.appleMusicUrl);
    const preview = Boolean(track.previewUrl);
    const extra = [track.year, track.genre, track.durationMs ? fmtDuration(track.durationMs) : ''].filter(Boolean).join(' · ');
    return `<article class="track-card">
      ${artworkHtml(track, 'track-cover')}
      <div class="track-body">
        <h3>${esc(track.title)}</h3>
        <p class="track-artist">${esc(track.artist)}</p>
        <p class="track-meta">${esc([track.album, extra].filter(Boolean).join(' · '))}</p>
        <div class="track-tags">
          ${preview ? `<span class="badge is-ok">${icon('wave', { size: 12 })} preview disponível</span>` : `<span class="badge is-muted">sem preview</span>`}
          ${track.explicit ? `<span class="badge is-muted">explícito</span>` : ''}
        </div>
      </div>
      <div class="track-actions">
        <button type="button" class="btn btn-primary btn-sm" data-analyze-index="${index}" ${preview ? '' : 'disabled'}>${icon('wave', { size: 15 })} Analisar</button>
        ${apple ? `<a class="text-link small" href="${esc(apple)}" target="_blank" rel="noopener noreferrer">Abrir no Apple Music ${icon('external', { size: 13 })}</a>` : ''}
      </div>
    </article>`;
  }

  function resultsListHtml() {
    if (!model.results.length) {
      return `<div class="empty-state">
        <span class="empty-icon">${icon('search', { size: 26 })}</span>
        <h3>Nenhuma faixa encontrada</h3>
        <p>Tente incluir o artista, usar menos palavras ou conferir a ortografia. Também vale colar o link direto do Apple Music ou do YouTube.</p>
      </div>`;
    }
    return `<div class="track-grid">${model.results.map((track, index) => resultCardHtml(track, index)).join('')}</div>`;
  }

  function renderResults() {
    if (!model.resultsVisible) {
      resultsEl.hidden = true;
      resultsEl.innerHTML = '';
      return;
    }
    resultsEl.hidden = false;
    let html = '';
    if (model.youtube) html += youtubeCardHtml(model.youtube);
    if (model.resultsLoading) {
      html += `<div class="results-loading" role="status"><span class="spinner big" aria-hidden="true"></span><div><strong>${esc(model.resultsLoadingLabel)}</strong><p>Buscando metadados públicos. Isso pode levar alguns segundos.</p></div></div>`;
      resultsEl.innerHTML = html;
      return;
    }
    if (model.resultsError) {
      html += `<div class="inline-message is-error"><span class="inline-icon">${icon('alert', { size: 19 })}</span><div><strong>Não deu para concluir a busca</strong><p>${esc(model.resultsError)}</p></div></div>`;
      resultsEl.innerHTML = html;
      return;
    }
    if (model.resultsHeading) {
      html += `<div class="results-head"><div><p class="eyebrow">Resultados</p><h2>${esc(model.resultsHeading)}</h2>${model.resultsNote ? `<p>${esc(model.resultsNote)}</p>` : ''}</div><span class="source-badge">${icon('apple', { size: 14 })} catálogo Apple Music</span></div>`;
    }
    html += resultsListHtml();
    resultsEl.innerHTML = html;
  }

  function renderRecent() {
    const recent = getState().music.recent || [];
    if (!recent.length) {
      recentSection.hidden = true;
      recentEl.innerHTML = '';
      return;
    }
    recentSection.hidden = false;
    recentEl.innerHTML = recent.map((entry, index) => {
      const analysis = entry.analysis || {};
      const key = analysis.key || {};
      const art = artworkHtml(entry, 'recent-cover');
      return `<article class="recent-card">
        ${art}
        <div class="recent-body">
          <strong>${esc(entry.title || 'Faixa')}</strong>
          <span>${esc(entry.artist || '')}</span>
          <div class="recent-tags">
            <span class="mini-tag">${key.camelot ? `${esc(key.camelot)} · ${esc(key.name || '')}` : 'tom —'}</span>
            <span class="mini-tag">${analysis.bpm ? `${analysis.bpm} BPM` : 'BPM —'}</span>
            <span class="mini-tag">Energia ${analysis.energy ?? '—'}</span>
            <span class="mini-tag">Dance ${analysis.danceability ?? '—'}</span>
          </div>
          <small>${esc(fmtDateTime(entry.analyzedAt || analysis.analyzedAt))}</small>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-show-recent="${index}">Ver análise</button>
      </article>`;
    }).join('');
  }

  function resetSearchState() {
    model.results = [];
    model.youtube = null;
    model.resultsError = null;
    model.resultsLoading = false;
    model.resultsVisible = false;
    model.currentTrack = null;
    model.analysis = null;
    model.analysisStatus = 'idle';
    model.analysisError = null;
    analysisGen += 1;
  }

  function setBusyForm(busy) {
    const button = form.querySelector('button[type="submit"]');
    if (!button) return;
    button.disabled = busy;
    button.innerHTML = busy ? '<span class="spinner" aria-hidden="true"></span> Buscando…' : `${icon('wave', { size: 17 })} Analisar`;
    input.readOnly = false;
  }

  async function analyzeTrack(track, { userInitiated = true, sourceNote = '' } = {}) {
    if (!track || !track.previewUrl) {
      toast('Essa faixa não tem preview disponível para análise.', 'error');
      return;
    }
    const myGen = ++analysisGen;
    model.currentTrack = track;
    model.analysis = null;
    model.analysisStatus = 'loading';
    model.analysisError = null;
    if (sourceNote) model.sourceNote = sourceNote;
    renderAnalysis();
    if (userInitiated) scrollToElement(analysisEl);
    try {
      const response = await fetch(proxyAudio(track.previewUrl));
      if (!response.ok) throw new Error(await readError(response));
      const arrayBuffer = await response.arrayBuffer();
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) throw new Error('Web Audio API indisponível neste navegador.');
      const ctx = new Ctor();
      let decoded;
      try {
        decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
      } finally {
        try { await ctx.close(); } catch { /* noop */ }
      }
      if (!alive || myGen !== analysisGen) return;
      const analysis = await analyzeAudioBuffer(decoded);
      if (!alive || myGen !== analysisGen) return;
      model.analysis = analysis;
      model.analysisStatus = 'done';
      saveRecent(track, analysis);
      renderAnalysis();
      renderRecent();
    } catch (error) {
      console.error(error);
      if (!alive || myGen !== analysisGen) return;
      model.analysisStatus = 'error';
      model.analysisError = error?.message || 'Falha inesperada durante a análise.';
      renderAnalysis();
      toast('Não foi possível analisar essa faixa.', 'error');
    }
  }

  function saveRecent(track, analysis) {
    const key = track.id ? `itunes:${track.id}` : `manual:${track.title}|${track.artist}`;
    const entry = {
      key,
      id: track.id || null,
      title: track.title,
      artist: track.artist,
      album: track.album || '',
      artwork: track.artwork || '',
      previewUrl: track.previewUrl || null,
      appleMusicUrl: track.appleMusicUrl || null,
      analysis,
      analyzedAt: new Date().toISOString(),
    };
    updateState((state) => {
      const previous = (state.music.recent || []).filter((item) => item.key !== key);
      state.music.recent = [entry, ...previous].slice(0, 8);
      state.music.analyzed = (state.music.analyzed || 0) + 1;
      addActivity(state, 'music');
    });
  }

  async function runSearch(rawQuery, { fromAuto = false } = {}) {
    const query = String(rawQuery || '').trim();
    if (!query) {
      toast('Digite o nome de uma música, artista ou um link.', 'info');
      input.focus();
      return;
    }
    input.value = query;
    const myGen = ++searchGen;
    analysisGen += 1;
    resetSearchState();
    renderAnalysis();
    setBusyForm(true);
    model.resultsVisible = true;
    model.resultsLoading = true;
    model.resultsLoadingLabel = isLikelyUrl(query) ? 'Abrindo o link e procurando uma prévia…' : 'Buscando no catálogo Apple Music…';
    renderResults();
    if (!fromAuto) scrollToElement(resultsEl, false);

    try {
      if (isLikelyUrl(query)) {
        const data = await apiGet(`/api/resolve?url=${encodeURIComponent(normalizeLink(query))}`);
        if (!alive || myGen !== searchGen) return;
        model.resultsLoading = false;
        if (data.kind === 'apple' && data.track) {
          model.youtube = null;
          model.results = [data.track];
          model.resultsMode = 'apple';
          model.resultsHeading = 'Faixa encontrada no link do Apple Music';
          model.resultsNote = data.fallbackCountry ? 'A faixa foi localizada no catálogo dos EUA.' : 'A análise começa automaticamente.';
          renderResults();
          setBusyForm(false);
          await analyzeTrack(data.track, { userInitiated: false });
        } else if (data.kind === 'youtube') {
          model.youtube = {
            videoId: data.videoId,
            url: data.url,
            thumbnail: data.thumbnail,
            title: data.title,
            author: data.author,
            query: data.query,
          };
          model.results = data.results || [];
          model.resultsMode = 'youtube';
          model.resultsHeading = 'Correspondências no catálogo Apple Music';
          model.resultsNote = `A partir de “${data.title}”. Selecione uma versão ou use a que analisamos automaticamente.`;
          model.resultsError = null;
          renderResults();
          setBusyForm(false);
          const best = model.results.find((track) => track.previewUrl);
          if (best) {
            await analyzeTrack(best, { userInitiated: false });
          } else {
            model.resultsError = 'Encontrei o vídeo, mas não achei uma faixa correspondente com preview no catálogo. Tente buscar pelo nome da música e do artista.';
            renderResults();
          }
        } else {
          model.resultsLoading = false;
          model.resultsError = 'O servidor devolveu um link que o app ainda não sabe interpretar.';
          renderResults();
          setBusyForm(false);
        }
      } else {
        const data = await apiGet(`/api/search?q=${encodeURIComponent(query)}&limit=12`);
        if (!alive || myGen !== searchGen) return;
        model.resultsLoading = false;
        model.youtube = null;
        model.results = data.results || [];
        model.resultsMode = 'search';
        model.resultsHeading = `Resultados para “${query}”`;
        model.resultsNote = data.fallbackCountry
          ? 'O catálogo brasileiro não retornou resultados; mostrando o catálogo dos EUA.'
          : data.count
            ? `${data.count} ${plural(data.count, 'faixa encontrada', 'faixas encontradas')} no catálogo. Escolha uma para analisar.`
            : 'Nenhuma faixa encontrada.';
        renderResults();
        setBusyForm(false);
        if (!model.results.length) {
          model.resultsError = 'Nenhuma faixa foi encontrada para essa busca. Tente incluir o artista ou conferir a ortografia.';
          renderResults();
        }
      }
    } catch (error) {
      console.error(error);
      if (!alive || myGen !== searchGen) return;
      model.resultsLoading = false;
      model.resultsError = error?.message || 'A busca falhou. Tente novamente.';
      renderResults();
      setBusyForm(false);
      toast('A busca não foi concluída.', 'error');
    }
  }

  function showRecent(index) {
    const recent = getState().music.recent || [];
    const entry = recent[index];
    if (!entry) return;
    analysisGen += 1;
    model.currentTrack = entry;
    model.analysis = entry.analysis;
    model.analysisStatus = 'done';
    model.analysisError = null;
    model.youtube = null;
    renderAnalysis();
    scrollToElement(analysisEl);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    runSearch(input.value);
  });

  page.addEventListener('click', (event) => {
    const quick = event.target.closest('[data-quick-search]');
    if (quick) {
      runSearch(quick.dataset.quickSearch);
      return;
    }
    const analyze = event.target.closest('[data-analyze-index]');
    if (analyze) {
      const track = model.results[Number(analyze.dataset.analyzeIndex)];
      if (track) analyzeTrack(track);
      return;
    }
    const retry = event.target.closest('[data-action="retry-analysis"]');
    if (retry) {
      if (model.currentTrack) analyzeTrack(model.currentTrack);
      return;
    }
    const clear = event.target.closest('[data-action="clear-analysis"]');
    if (clear) {
      analysisGen += 1;
      model.currentTrack = null;
      model.analysis = null;
      model.analysisStatus = 'idle';
      model.analysisError = null;
      renderAnalysis();
      return;
    }
    const recentButton = event.target.closest('[data-show-recent]');
    if (recentButton) showRecent(Number(recentButton.dataset.showRecent));
  });

  renderRecent();
  renderResults();
  renderAnalysis();

  if (initialQuery && (query.auto === '1' || query.auto === 'true')) {
    // Dispara depois de montar a página, para que o usuário veja o estado de carregamento.
    window.setTimeout(() => { if (alive) runSearch(initialQuery, { fromAuto: true }); }, 30);
  }

  return () => {
    alive = false;
    searchGen += 1;
    analysisGen += 1;
  };
}
