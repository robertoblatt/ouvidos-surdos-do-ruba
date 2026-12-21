import { audio } from '../audio.js';
import { icon, esc, toast, confirmDialog, fmtNumber, fmtPercent, plural, fmtDateTime } from '../components.js';
import {
  getState,
  updateState,
  resetState,
  getStreak,
  lastNDays,
  applyTheme,
  getStoredTheme,
  THEME_EVENT,
  totalActivityForDay,
  dateKeyLocal,
} from '../store.js';
import { EAR_RULES, formatDb, levelForDb } from '../earAudio.js';
import { THEORY_LESSONS } from '../content.js';

function totalDjRounds(state) {
  return (state.dj.camelot?.rounds || 0) + (state.dj.bpm?.rounds || 0) + (state.dj.key?.rounds || 0);
}

function currentTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function achievements(state, streak) {
  const completed = Object.keys(state.theory.completed || {}).length;
  const activities = Object.values(state.activity || {}).reduce((sum, entry) => sum + totalActivityForDay(entry), 0);
  const bpmRounds = state.dj.bpm?.rounds || 0;
  const keyRounds = state.dj.key?.rounds || 0;
  return [
    {
      id: 'primeiro-passo',
      icon: 'sparkles',
      title: 'Primeiro passo',
      description: 'Concluir a primeira atividade — um teste, uma aula, uma análise ou uma rodada na cabine.',
      unlocked: activities > 0,
    },
    {
      id: 'ouvido-em-treino',
      icon: 'ear',
      title: 'Ouvido em treino',
      description: 'Completar 20 testes no treino de cinco faixas.',
      progress: `${fmtNumber(Math.min(state.ear.trials, 20))}/20`,
      unlocked: state.ear.trials >= 20,
    },
    {
      id: 'teoria-base',
      icon: 'book',
      title: 'Base firme',
      description: 'Concluir 3 aulas da trilha de teoria.',
      progress: `${Math.min(completed, 3)}/3`,
      unlocked: completed >= 3,
    },
    {
      id: 'teoria-completa',
      icon: 'trophy',
      title: 'Trilha completa',
      description: 'Concluir as 9 aulas de teoria.',
      progress: `${completed}/${THEORY_LESSONS.length}`,
      unlocked: completed >= THEORY_LESSONS.length,
    },
    {
      id: 'cabine',
      icon: 'disc',
      title: 'Pegando o pulso',
      description: 'Concluir 10 rodadas entre o desafio de BPM e o desafio de tom.',
      progress: `${Math.min(bpmRounds + keyRounds, 10)}/10`,
      unlocked: bpmRounds + keyRounds >= 10,
    },
    {
      id: 'cacador',
      icon: 'search',
      title: 'Caçador de músicas',
      description: 'Analisar 5 músicas no estimador de BPM e tonalidade.',
      progress: `${Math.min(state.music.analyzed || 0, 5)}/5`,
      unlocked: (state.music.analyzed || 0) >= 5,
    },
    {
      id: 'sequencia',
      icon: 'flame',
      title: 'Ritmo de estudo',
      description: 'Manter uma sequência de 7 dias de prática.',
      progress: `${Math.min(streak, 7)}/7`,
      unlocked: streak >= 7,
    },
  ];
}

export function renderProgress(root) {
  let currentCleanup = () => {};

  function pageHtml() {
    const state = getState();
    const streak = getStreak(state);
    const completedCount = Object.keys(state.theory.completed || {}).length;
    const totalLessons = THEORY_LESSONS.length;
    const theoryPercent = Math.round((completedCount / totalLessons) * 100);
    const earAccuracy = state.ear.trials ? Math.round((state.ear.correct / state.ear.trials) * 100) : 0;
    const bpmRounds = state.dj.bpm?.rounds || 0;
    const bpmAccuracy = bpmRounds ? Math.round((state.dj.bpm.correct / bpmRounds) * 100) : 0;
    const keyRounds = state.dj.key?.rounds || 0;
    const keyAccuracy = keyRounds ? Math.round((state.dj.key.correct / keyRounds) * 100) : 0;
    const djRounds = totalDjRounds(state);
    const days = lastNDays(state, 7);
    const totals = days.map((day) => totalActivityForDay(day.entry));
    const maxTotal = Math.max(1, ...totals);
    const weekTotal = totals.reduce((sum, value) => sum + value, 0);
    const badges = achievements(state, streak);
    const unlocked = badges.filter((badge) => badge.unlocked).length;
    const theme = currentTheme();
    const volumePct = Math.round((state.settings.volume ?? 0.8) * 100);
    const degree = state.ear.degree || { trials: 0, correct: 0 };
    const degreeAcc = degree.trials ? Math.round((degree.correct / degree.trials) * 100) : 0;
    const weekLabels = days.map((day) => {
      const weekday = day.date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
      return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}`;
    });

    return `<div class="page progress-page">
      <header class="page-head">
        <div>
          <p class="eyebrow">Meu ritmo</p>
          <h1>Seu progresso, sem cobrança</h1>
          <p class="lead">Tudo o que você pratica fica salvo neste navegador. Use esta página para enxergar constância, descobrir pontos fracos e ajustar o volume.</p>
        </div>
        <div class="streak-pill" title="Dias seguidos com alguma atividade">
          ${icon('flame', { size: 18 })}<span><strong>${streak}</strong> ${plural(streak, 'dia', 'dias')} de sequência</span>
        </div>
      </header>

      <div class="progress-top">
        <section class="card week-card" aria-labelledby="week-title">
          <div class="dj-card-head">
            <div><p class="eyebrow">Constância</p><h2 id="week-title">Últimos 7 dias</h2></div>
            <span class="source-badge">${icon('flame', { size: 14 })} ${weekTotal} ${plural(weekTotal, 'atividade', 'atividades')}</span>
          </div>
          <div class="week-chart" role="img" aria-label="Atividade dos últimos 7 dias: ${days.map((day, i) => `${weekLabels[i]}, ${totals[i]} ${plural(totals[i], 'atividade', 'atividades')}`).join('; ')}.">
            ${days.map((day, index) => {
              const height = totals[index] ? Math.max(8, Math.round((totals[index] / maxTotal) * 100)) : 4;
              const isToday = dateKeyLocal(day.date) === dateKeyLocal();
              return `<div class="week-col ${isToday ? 'is-today' : ''}" title="${esc(weekLabels[index])}: ${totals[index]} ${plural(totals[index], 'atividade', 'atividades')}">
                <span class="week-value">${totals[index] || ''}</span>
                <div class="week-bar"><span style="height:${height}%"></span></div>
                <small>${esc(weekLabels[index])}</small>
              </div>`;
            }).join('')}
          </div>
          <p class="muted small">A barra de hoje cresce a cada atividade concluída: testes de ouvido, aulas, rodadas na cabine e músicas analisadas.</p>
        </section>

        <section class="card snapshot-card" aria-labelledby="snapshot-title">
          <div class="dj-card-head"><div><p class="eyebrow">Resumo</p><h2 id="snapshot-title">Seu retrato de agora</h2></div></div>
          <div class="snapshot-grid">
            <div><span>${icon('ear', { size: 16 })} Ouvido</span><strong>${fmtNumber(state.ear.trials)}</strong><small>testes · ${fmtNumber(state.ear.trials ? earAccuracy : 0)}% de acerto</small></div>
            <div><span>${icon('book', { size: 16 })} Teoria</span><strong>${completedCount}/${totalLessons}</strong><small>aulas concluídas</small></div>
            <div><span>${icon('disc', { size: 16 })} Cabine</span><strong>${fmtNumber(djRounds)}</strong><small>rodadas de treino</small></div>
            <div><span>${icon('search', { size: 16 })} Músicas</span><strong>${fmtNumber(state.music.analyzed || 0)}</strong><small>análises feitas</small></div>
          </div>
          <div class="snapshot-progress">
            <div class="snapshot-line"><span>Trilha de teoria</span><strong>${theoryPercent}%</strong></div>
            <div class="progress slim"><span style="width:${theoryPercent}%"></span></div>
          </div>
          <p class="tiny-note">${icon('info', { size: 14 })} A precisão nos testes de ouvido é calculada sobre todas as tentativas; o nível atual é <strong>${levelForDb(state.ear.difficultyDb)}</strong> (${formatDb(state.ear.difficultyDb)} dB).</p>
        </section>
      </div>

      <section class="progress-section" aria-labelledby="pillars-title">
        <div class="section-head">
          <div><p class="eyebrow">Por habilidade</p><h2 id="pillars-title">Onde você está em cada frente</h2></div>
          <p class="section-sub">Números não são nota. São bússolas.</p>
        </div>
        <div class="pillar-grid">
          <article class="pillar-card">
            <span class="pillar-icon ear">${icon('ear', { size: 22 })}</span>
            <h3>Percepção auditiva</h3>
            <div class="pillar-main"><strong>${fmtNumber(state.ear.trials ? earAccuracy : 0)}%</strong><span>de acerto em ${fmtNumber(state.ear.trials)} ${plural(state.ear.trials, 'teste', 'testes')}</span></div>
            <div class="progress slim"><span style="width:${state.ear.trials ? earAccuracy : 0}%"></span></div>
            <p class="pillar-detail">${icon('target', { size: 14 })} Nível ${levelForDb(state.ear.difficultyDb)} · ${formatDb(state.ear.difficultyDb)} dB · melhor sequência ${fmtNumber(state.ear.bestStreak || 0)}</p>
            ${degree.trials ? `<p class="pillar-detail">${icon('music', { size: 14 })} Laboratório de graus: ${fmtPercent(degreeAcc)} em ${fmtNumber(degree.trials)} ${plural(degree.trials, 'nota', 'notas')}</p>` : ''}
            <a class="btn btn-primary btn-sm" href="#/ouvido">Treinar ouvido ${icon('arrowRight', { size: 15 })}</a>
          </article>
          <article class="pillar-card">
            <span class="pillar-icon theory">${icon('book', { size: 22 })}</span>
            <h3>Teoria musical</h3>
            <div class="pillar-main"><strong>${completedCount}/${totalLessons}</strong><span>aulas concluídas</span></div>
            <div class="progress slim"><span style="width:${theoryPercent}%"></span></div>
            <p class="pillar-detail">${icon('sparkles', { size: 14 })} ${completedCount === 0 ? 'Comece pela aula 01: tons e semitons.' : completedCount >= totalLessons ? 'Trilha completa. Agora é revisar e aplicar.' : 'Continue de onde parou — cada aula é uma peça.'}</p>
            <a class="btn btn-primary btn-sm" href="#/teoria">${completedCount >= totalLessons ? 'Rever aulas' : 'Continuar trilha'} ${icon('arrowRight', { size: 15 })}</a>
          </article>
          <article class="pillar-card">
            <span class="pillar-icon dj">${icon('disc', { size: 22 })}</span>
            <h3>Cabine &amp; ritmo</h3>
            <div class="pillar-main"><strong>${fmtNumber(djRounds)}</strong><span>rodadas treinadas</span></div>
            <div class="progress slim"><span style="width:${Math.min(100, Math.round((djRounds / 30) * 100))}%"></span></div>
            <p class="pillar-detail">${icon('wave', { size: 14 })} BPM: ${fmtNumber(bpmRounds)} ${plural(bpmRounds, 'rodada', 'rodadas')}${bpmRounds ? ` · ${fmtPercent(bpmAccuracy)} de acerto` : ''}</p>
            <p class="pillar-detail">${icon('ear', { size: 14 })} Tom: ${fmtNumber(keyRounds)} ${plural(keyRounds, 'rodada', 'rodadas')}${keyRounds ? ` · ${fmtPercent(keyAccuracy)} de acerto` : ''}</p>
            <a class="btn btn-primary btn-sm" href="#/dj">Abrir a cabine ${icon('arrowRight', { size: 15 })}</a>
          </article>
          <article class="pillar-card">
            <span class="pillar-icon music">${icon('search', { size: 22 })}</span>
            <h3>Músicas analisadas</h3>
            <div class="pillar-main"><strong>${fmtNumber(state.music.analyzed || 0)}</strong><span>${plural(state.music.analyzed || 0, 'análise estimativa', 'análises estimativas')}</span></div>
            <div class="progress slim"><span style="width:${Math.min(100, Math.round(((state.music.analyzed || 0) / 10) * 100))}%"></span></div>
            <p class="pillar-detail">${icon('info', { size: 14 })} BPM, tom, energia e dançabilidade são estimativas a partir de previews — sempre confirme de ouvido.</p>
            <a class="btn btn-primary btn-sm" href="#/musicas">Analisar uma música ${icon('arrowRight', { size: 15 })}</a>
          </article>
        </div>
      </section>

      <section class="progress-section" aria-labelledby="badges-title">
        <div class="section-head">
          <div><p class="eyebrow">Conquistas</p><h2 id="badges-title">${unlocked} de ${badges.length} ${plural(badges.length, 'selo', 'selos')}</h2></div>
          <p class="section-sub">Objetivos gentis para manter o hábito.</p>
        </div>
        <div class="badge-grid">
          ${badges.map((badge) => `<article class="achievement ${badge.unlocked ? 'is-unlocked' : ''}">
            <span class="achievement-icon">${icon(badge.unlocked ? badge.icon : 'lock', { size: 22 })}</span>
            <div><h3>${esc(badge.title)}</h3><p>${esc(badge.description)}</p><small>${badge.unlocked ? `${icon('check', { size: 13 })} Conquistado` : `${badge.progress ? `Progresso ${badge.progress}` : 'Ainda bloqueado'}`}</small></div>
          </article>`).join('')}
        </div>
      </section>

      <section class="card settings-card" aria-labelledby="settings-title">
        <div class="settings-head">
          <div><p class="eyebrow">Ajustes</p><h2 id="settings-title">Deixe do seu jeito</h2></div>
          <span class="source-badge">${icon('lock', { size: 14 })} salvo localmente</span>
        </div>
        <div class="settings-grid">
          <div class="setting-block">
            <h3>Aparência</h3>
            <p class="muted small">Escolha o tema do app. O botão do menu também alterna entre claro e escuro.</p>
            <div class="segmented" role="group" aria-label="Tema do app">
              <button type="button" class="segmented-btn ${theme === 'dark' ? 'is-active' : ''}" data-theme-choice="dark" aria-pressed="${theme === 'dark'}">${icon('moon', { size: 15 })} Escuro</button>
              <button type="button" class="segmented-btn ${theme === 'light' ? 'is-active' : ''}" data-theme-choice="light" aria-pressed="${theme === 'light'}">${icon('sun', { size: 15 })} Claro</button>
            </div>
          </div>
          <div class="setting-block">
            <h3>Volume dos exemplos</h3>
            <p class="muted small">Vale para escalas, acordes, progressões e grooves. Os previews de músicas usam o player do card.</p>
            <div class="volume-row">
              ${icon('volume', { size: 18 })}
              <input type="range" id="volume-slider" min="0" max="1" step="0.05" value="${(state.settings.volume ?? 0.8).toFixed(2)}" aria-label="Volume dos exemplos">
              <output id="volume-value" for="volume-slider">${volumePct}%</output>
            </div>
          </div>
          <div class="setting-block setting-reset">
            <h3>Recomeçar do zero</h3>
            <p class="muted small">Apaga progresso, histórico de análises, conquistas e estatísticas. O tema e o volume são mantidos.</p>
            <button type="button" class="btn btn-danger-outline btn-sm" data-reset-progress>${icon('trash', { size: 15 })} Zerar meu progresso</button>
          </div>
        </div>
      </section>

      <footer class="page-footer">
        <span>${icon('lock', { size: 14 })} Nenhum dado sai deste navegador, a não ser as buscas de músicas.</span>
        <span>Seu progresso é seu. Sem ranking, sem comparação.</span>
      </footer>
    </div>`;
  }

  function mount() {
    currentCleanup();
    root.innerHTML = pageHtml();
    const page = root.querySelector('.progress-page');
    let pageAlive = true;

    function syncThemeButtons() {
      if (!pageAlive) return;
      const theme = currentTheme();
      page.querySelectorAll('[data-theme-choice]').forEach((button) => {
        const active = button.dataset.themeChoice === theme;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
    }

    const handleThemeEvent = () => syncThemeButtons();
    window.addEventListener(THEME_EVENT, handleThemeEvent);

    const handleClick = async (event) => {
      const themeButton = event.target.closest('[data-theme-choice]');
      if (themeButton) {
        const theme = themeButton.dataset.themeChoice;
        if (theme === currentTheme()) return;
        applyTheme(theme);
        updateState((state) => { state.settings.theme = theme; }, { silent: true });
        syncThemeButtons();
        return;
      }
      const resetButton = event.target.closest('[data-reset-progress]');
      if (resetButton) {
        const ok = await confirmDialog({
          title: 'Zerar todo o progresso?',
          html: '<p>Isso apaga testes, aulas concluídas, conquistas, histórico de análises e estatísticas da cabine. <strong>Não há como desfazer.</strong></p><p>Tema, volume e modo de estímulo do treino serão mantidos.</p>',
          confirmLabel: 'Zerar progresso',
          cancelLabel: 'Cancelar',
          danger: true,
        });
        if (!ok || !pageAlive) return;
        const previousSettings = { ...getState().settings };
        resetState();
        updateState((state) => {
          state.settings = { ...state.settings, ...previousSettings };
        }, { silent: true });
        applyTheme(previousSettings.theme === 'light' ? 'light' : 'dark');
        audio.setVolume(previousSettings.volume ?? 0.8);
        toast('Progresso zerado. Um novo começo.', 'success');
        mount();
      }
    };

    const handleInput = (event) => {
      const slider = event.target.closest('#volume-slider');
      if (!slider) return;
      const value = Number(slider.value);
      const output = page.querySelector('#volume-value');
      if (output) output.textContent = `${Math.round(value * 100)}%`;
      audio.setVolume(value);
      updateState((state) => { state.settings.volume = value; }, { silent: true });
    };

    page.addEventListener('click', handleClick);
    page.addEventListener('input', handleInput);

    currentCleanup = () => {
      pageAlive = false;
      window.removeEventListener(THEME_EVENT, handleThemeEvent);
      page.removeEventListener('click', handleClick);
      page.removeEventListener('input', handleInput);
    };
  }

  document.title = 'Meu ritmo · Teoria Musical';
  mount();
  return () => currentCleanup();
}
