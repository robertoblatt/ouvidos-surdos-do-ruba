import { audio } from '../audio.js';
import { icon, esc, toast, fmtNumber, fmtPercent, plural, searchLinks } from '../components.js';
import { getState, updateState, addActivity } from '../store.js';
import { THEORY_LESSONS, THEORY_BY_ID, nextLessonId, prevLessonId } from '../content.js';
import { SCALES, rootByPc, chordMidi, progressionChords } from '../music.js';
import { mountTheoryWidgets } from './theoryWidgets.js';

const PASS_RATIO = 0.6;

const GROUPS = [
  {
    id: 'fundamentos',
    title: 'Fundamentos',
    note: 'O alfabeto da música: tons, semitons, escalas e intervalos.',
    ids: ['tons-e-semitons', 'escala-maior', 'escalas-menores', 'intervalos'],
  },
  {
    id: 'harmonia',
    title: 'Harmonia na prática',
    note: 'Como os sons se organizam em acordes e progressões que contam histórias.',
    ids: ['acordes', 'progressoes'],
  },
  {
    id: 'visao',
    title: 'Mapa e ouvido',
    note: 'O ciclo das quintas, a percepção de notas e outras cores para explorar.',
    ids: ['ciclo-das-quintas', 'perceber-notas', 'outras-escalas'],
  },
];

function passMarkFor(lesson) {
  return Math.ceil(lesson.quiz.length * PASS_RATIO);
}

function bestScoreOf(state, lessonId) {
  const best = state.theory.bestScores?.[lessonId];
  if (best && typeof best.percent === 'number') return best;
  const completed = state.theory.completed?.[lessonId];
  if (completed && typeof completed.bestPercent === 'number') {
    return { correct: null, total: null, percent: completed.bestPercent };
  }
  return null;
}

function summarizeProgress(state) {
  const completedCount = Object.keys(state.theory.completed || {}).length;
  const total = THEORY_LESSONS.length;
  const percent = Math.round((completedCount / total) * 100);
  const nextLesson = THEORY_LESSONS.find((lesson) => !state.theory.completed?.[lesson.id]) || null;
  return { completedCount, total, percent, nextLesson };
}

/* ------------------------------------------------------------------ */
/* Visão geral da trilha                                               */
/* ------------------------------------------------------------------ */

function renderOverview(root) {
  document.title = 'Teoria musical · Teoria Musical';
  const state = getState();
  const { completedCount, total, percent, nextLesson } = summarizeProgress(state);
  const nextHref = nextLesson ? `#/teoria/${nextLesson.id}` : '#/progresso';
  const nextLabel = nextLesson
    ? `${completedCount ? 'Continuar' : 'Começar'} aula ${String(nextLesson.number).padStart(2, '0')}`
    : 'Ver meu ritmo';

  const groupsHtml = GROUPS.map((group) => {
    const lessons = group.ids.map((id) => THEORY_BY_ID[id]).filter(Boolean);
    if (!lessons.length) return '';
    return `<section class="lesson-group" aria-labelledby="grupo-${group.id}">
      <div class="group-head">
        <div>
          <h2 id="grupo-${group.id}">${esc(group.title)}</h2>
          <p>${esc(group.note)}</p>
        </div>
      </div>
      <div class="lesson-list">
        ${lessons.map((lesson) => {
          const completed = Boolean(state.theory.completed?.[lesson.id]);
          const recommended = nextLesson && nextLesson.id === lesson.id;
          const best = bestScoreOf(state, lesson.id);
          const status = completed ? { label: 'Concluída', cls: 'is-done', iconName: 'checkCircle' } : recommended ? { label: 'Recomendada agora', cls: 'is-next', iconName: 'sparkles' } : null;
          const cta = completed ? 'Revisar aula' : recommended ? 'Começar agora' : 'Abrir aula';
          return `<a class="lesson-card ${completed ? 'is-done' : ''} ${recommended ? 'is-next' : ''}" href="#/teoria/${lesson.id}">
            <span class="lesson-number" aria-hidden="true">${String(lesson.number).padStart(2, '0')}</span>
            <span class="lesson-card-body">
              <span class="lesson-card-meta">
                ${status ? `<span class="status-inline ${status.cls}">${icon(status.iconName, { size: 14 })} ${status.label}</span>` : ''}
                <span>${lesson.minutes} min · ${esc(lesson.level)}</span>
                ${best ? `<span>${icon('trophy', { size: 14 })} Melhor desafio: ${fmtPercent(best.percent)}</span>` : ''}
              </span>
              <strong class="lesson-card-title">${esc(lesson.title)}</strong>
              <span class="lesson-card-summary">${esc(lesson.summary)}</span>
              <span class="lesson-card-cta">${cta} ${icon('arrowRight', { size: 16 })}</span>
            </span>
          </a>`;
        }).join('')}
      </div>
    </section>`;
  }).join('');

  root.innerHTML = `
    <div class="page theory-page">
      <header class="page-head theory-head">
        <div>
          <p class="eyebrow">Trilha de teoria</p>
          <h1>Do zero à música que você ouve</h1>
          <p class="lead">Nove aulas curtas e na ordem certa para quem está começando — ou quer preencher lacunas sem decorar tabelas soltas. Cada aula mistura explicação, laboratório com áudio e um desafio.</p>
        </div>
        <div class="theory-summary">
          <div class="theory-summary-top">
            <span class="eyebrow">Seu avanço</span>
            <strong>${completedCount}<span>/${total}</span></strong>
          </div>
          <div class="progress" role="progressbar" aria-label="Aulas de teoria concluídas" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div>
          <span class="theory-summary-caption">${completedCount === 0 ? 'Comece pela aula 01 — sem pré-requisitos.' : nextLesson ? `Próxima parada: ${esc(nextLesson.title)}` : 'Todas as aulas concluídas. Que tal revisar?'}</span>
          <a class="btn btn-primary btn-sm" href="${nextHref}">${icon(nextLesson ? 'play' : 'chart', { size: 15 })} ${nextLabel}</a>
        </div>
      </header>

      <div class="theory-guide card">
        <span class="mini-icon">${icon('sparkles', { size: 18 })}</span>
        <div>
          <strong>Como aproveitar</strong>
          <p>Leia, ouça e mexa nos laboratórios sem pressa. Depois faça o desafio da aula. A ordem sugerida constrói cada ideia em cima da anterior, mas você pode abrir qualquer aula quando quiser.</p>
        </div>
      </div>

      <div class="theory-groups">${groupsHtml}</div>

      <footer class="page-footer">
        <span>${icon('headphones', { size: 14 })} Todos os exemplos sonoros são sintetizados pelo app.</span>
        <span>As músicas citadas são referências de escuta — nenhuma gravação é usada aqui.</span>
      </footer>
    </div>
  `;
  return () => {};
}

/* ------------------------------------------------------------------ */
/* Página de uma aula                                                  */
/* ------------------------------------------------------------------ */

function renderLesson(root, lessonId) {
  const lesson = THEORY_BY_ID[lessonId];
  if (!lesson) {
    document.title = 'Aula não encontrada · Teoria Musical';
    root.innerHTML = `
      <div class="page notfound-page">
        <div class="notfound-card">
          <span class="notfound-code">404</span>
          <h1>Essa aula não existe</h1>
          <p>O endereço pode estar errado, mas a trilha está aqui do lado.</p>
          <a class="btn btn-primary" href="#/teoria">${icon('arrowLeft', { size: 16 })} Voltar para a trilha</a>
        </div>
      </div>`;
    return () => {};
  }
  document.title = `${lesson.title} · Teoria Musical`;
  const state = getState();
  const completed = Boolean(state.theory.completed?.[lesson.id]);
  const prevId = prevLessonId(lesson.id);
  const nextId = nextLessonId(lesson.id);
  const prevLesson = prevId ? THEORY_BY_ID[prevId] : null;
  const nextLesson = nextId ? THEORY_BY_ID[nextId] : null;
  const mark = passMarkFor(lesson);
  const best = bestScoreOf(state, lesson.id);

  root.innerHTML = `
    <div class="page lesson-page">
      <div class="breadcrumb">
        <a class="text-link" href="#/teoria">${icon('arrowLeft', { size: 15 })} Teoria musical</a>
        <span class="crumb-sep">/</span>
        <span>Aula ${String(lesson.number).padStart(2, '0')}</span>
      </div>

      <header class="lesson-head">
        <div class="lesson-head-copy">
          <p class="eyebrow">Aula ${String(lesson.number).padStart(2, '0')} de ${THEORY_LESSONS.length} · ${esc(lesson.level)}</p>
          <h1>${esc(lesson.title)}</h1>
          <p class="lead">${esc(lesson.subtitle)}</p>
          <div class="lesson-head-meta">
            <span id="lesson-status-badge" class="status-pill ${completed ? 'is-done' : ''}">${icon(completed ? 'checkCircle' : 'book', { size: 14 })} ${completed ? 'Aula concluída' : 'Aula aberta'}</span>
            <span class="meta-chip">${icon('clock', { size: 14 })} ${lesson.minutes} min</span>
            <span class="meta-chip">${icon('target', { size: 14 })} ${lesson.quiz.length} ${plural(lesson.quiz.length, 'pergunta', 'perguntas')} no desafio</span>
          </div>
        </div>
        <div class="lesson-head-art" aria-hidden="true">
          <span class="lesson-big-number">${String(lesson.number).padStart(2, '0')}</span>
          <div class="lesson-mini-bars"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
        </div>
      </header>

      <div class="lesson-layout">
        <div class="lesson-content">
          <section class="objectives card">
            <p class="eyebrow">Ao final desta aula</p>
            <ul>
              ${lesson.objectives.map((item) => `<li>${icon('check', { size: 15 })}<span>${esc(item)}</span></li>`).join('')}
            </ul>
          </section>

          ${lesson.sections.map((section, index) => `
            <section class="lesson-section" id="${esc(section.id)}">
              <h2>${esc(section.title)}</h2>
              ${section.html || ''}
              ${section.widget ? `<div class="widget-slot" data-widget-index="${index}"></div>` : ''}
            </section>
          `).join('')}

          <section class="lesson-songs" aria-labelledby="songs-title">
            <div class="section-head compact">
              <div>
                <p class="eyebrow">Ouça na prática</p>
                <h2 id="songs-title">Exemplos em músicas reais</h2>
              </div>
              <p class="section-sub">Referências para ouvir no seu streaming favorito. Abra uma delas aqui ou busque no app.</p>
            </div>
            <div class="song-list">
              ${lesson.songs.map((song) => {
                const links = searchLinks(song.title, song.artist);
                return `<article class="song-card">
                  <div class="song-art" aria-hidden="true">${icon('music', { size: 20 })}</div>
                  <div class="song-body">
                    <h3>${esc(song.title)}</h3>
                    <p class="song-artist">${esc(song.artist)}</p>
                    <p class="song-why">${esc(song.why)}</p>
                    <div class="song-actions">
                      <a class="btn btn-primary btn-xs" href="${links.app}">${icon('search', { size: 14 })} Buscar no app</a>
                      <a class="btn btn-ghost btn-xs" href="${links.apple}" target="_blank" rel="noopener noreferrer">${icon('apple', { size: 14 })} Apple Music</a>
                      <a class="btn btn-ghost btn-xs" href="${links.youtube}" target="_blank" rel="noopener noreferrer">${icon('youtube', { size: 14 })} YouTube</a>
                    </div>
                  </div>
                </article>`;
              }).join('')}
            </div>
            <p class="tiny-note">${icon('info', { size: 14 })} As gravações não são reproduzidas dentro do app. Os exemplos de áudio das aulas são versões sintetizadas originais.</p>
          </section>

          <section class="lesson-quiz" id="desafio" aria-labelledby="quiz-title">
            <div class="section-head compact">
              <div>
                <p class="eyebrow">Hora de testar</p>
                <h2 id="quiz-title">Desafio da aula</h2>
              </div>
              <p class="section-sub">${lesson.quiz.length} ${plural(lesson.quiz.length, 'pergunta', 'perguntas')} · acerte pelo menos ${mark} para concluir.</p>
            </div>
            <div id="lesson-quiz"></div>
          </section>

          <nav class="lesson-nav" aria-label="Navegação entre aulas">
            ${prevLesson ? `<a class="lesson-nav-link prev" href="#/teoria/${prevLesson.id}"><span>${icon('arrowLeft', { size: 16 })} Aula anterior</span><strong>${esc(prevLesson.title)}</strong></a>` : `<a class="lesson-nav-link prev" href="#/teoria"><span>${icon('arrowLeft', { size: 16 })} Voltar</span><strong>Trilha de teoria</strong></a>`}
            ${nextLesson ? `<a class="lesson-nav-link next" href="#/teoria/${nextLesson.id}"><span>Próxima aula ${icon('arrowRight', { size: 16 })}</span><strong>${esc(nextLesson.title)}</strong></a>` : `<a class="lesson-nav-link next" href="#/progresso"><span>Fim da trilha ${icon('arrowRight', { size: 16 })}</span><strong>Ver meu ritmo</strong></a>`}
          </nav>
        </div>

        <aside class="lesson-aside" aria-label="Nesta aula">
          <div class="aside-card">
            <p class="eyebrow">Nesta aula</p>
            <h3>${esc(lesson.title)}</h3>
            <ol class="aside-index">
              ${lesson.sections.map((section) => `<li><button type="button" class="aside-jump" data-scroll-to="${esc(section.id)}">${esc(section.title)}</button></li>`).join('')}
              <li><button type="button" class="aside-jump" data-scroll-to="desafio">Desafio da aula</button></li>
            </ol>
            <a class="text-link back-link" href="#/teoria">${icon('arrowLeft', { size: 15 })} Ver todas as aulas</a>
          </div>
          <div class="aside-card aside-accent">
            <span class="mini-icon">${icon('trophy', { size: 18 })}</span>
            <p class="eyebrow">Seu desafio</p>
            <h3>${lesson.quiz.length} ${plural(lesson.quiz.length, 'pergunta', 'perguntas')}</h3>
            <p id="lesson-quiz-meta">${best ? `Melhor resultado: ${fmtPercent(best.percent)}` : 'Ainda sem tentativa.'}</p>
            <button type="button" class="btn btn-primary btn-sm" data-scroll-to="desafio">Ir para o desafio ${icon('arrowRight', { size: 15 })}</button>
          </div>
        </aside>
      </div>

      <footer class="page-footer">
        <span>${icon('book', { size: 14 })} Aula ${String(lesson.number).padStart(2, '0')} de ${THEORY_LESSONS.length}</span>
        <span>${icon('lock', { size: 14 })} Seu progresso fica salvo só neste navegador.</span>
      </footer>
    </div>
  `;

  const page = root.querySelector('.lesson-page');
  const quizEl = page.querySelector('#lesson-quiz');
  const widgetCleanup = mountTheoryWidgets(page, lesson);

  /* ---------------------------------------------------------------- */
  /* Desafio                                                           */
  /* ---------------------------------------------------------------- */

  const quizState = {
    index: 0,
    answers: [],
    selected: null,
    revealed: false,
    finished: false,
    passed: false,
    score: 0,
  };

  function currentQuestion() {
    return lesson.quiz[quizState.index];
  }

  function refreshLessonMeta() {
    const st = getState();
    const nowCompleted = Boolean(st.theory.completed?.[lesson.id]);
    const nowBest = bestScoreOf(st, lesson.id);
    const badge = page.querySelector('#lesson-status-badge');
    if (badge) {
      badge.className = `status-pill ${nowCompleted ? 'is-done' : ''}`;
      badge.innerHTML = `${icon(nowCompleted ? 'checkCircle' : 'book', { size: 14 })} ${nowCompleted ? 'Aula concluída' : 'Aula aberta'}`;
    }
    const meta = page.querySelector('#lesson-quiz-meta');
    if (meta) meta.textContent = nowBest ? `Melhor resultado: ${fmtPercent(nowBest.percent)}` : 'Ainda sem tentativa.';
  }

  function optionsHtml(question) {
    return question.options.map((option, index) => {
      const cls = ['quiz-option'];
      if (quizState.revealed) {
        if (index === question.answer) cls.push('is-correct');
        else if (index === quizState.selected) cls.push('is-wrong');
      }
      return `<button type="button" class="${cls.join(' ')}" data-quiz-option="${index}" ${quizState.revealed ? 'disabled' : ''}>
        <span class="quiz-option-letter">${String.fromCharCode(65 + index)}</span>
        <span>${esc(option)}</span>
        ${quizState.revealed && index === question.answer ? `<span class="quiz-mark">${icon('check', { size: 17 })}</span>` : ''}
        ${quizState.revealed && index === quizState.selected && index !== question.answer ? `<span class="quiz-mark wrong">${icon('x', { size: 17 })}</span>` : ''}
      </button>`;
    }).join('');
  }

  function quizFeedbackHtml(question) {
    const wasCorrect = quizState.selected === question.answer;
    return `<div class="quiz-feedback ${wasCorrect ? 'is-correct' : 'is-wrong'}" role="status" aria-live="polite">
      <span class="feedback-icon">${icon(wasCorrect ? 'checkCircle' : 'alert', { size: 22 })}</span>
      <div>
        <strong>${wasCorrect ? 'Resposta certa.' : 'Não foi essa.'}</strong>
        <p>${esc(question.explain)}</p>
      </div>
      <button type="button" class="btn btn-primary quiz-next" data-quiz-next>${quizState.index >= lesson.quiz.length - 1 ? 'Ver resultado' : 'Próxima pergunta'} ${icon('arrowRight', { size: 16 })}</button>
    </div>`;
  }

  function questionHtml(question) {
    const soundButton = question.sound
      ? `<button type="button" class="btn btn-ghost btn-sm quiz-sound" data-quiz-sound>${icon('volume', { size: 16 })} Ouvir exemplo</button>`
      : '';
    return `<div class="quiz-card">
      <div class="quiz-top">
        <span class="quiz-count">Pergunta ${quizState.index + 1} de ${lesson.quiz.length}</span>
        <div class="progress slim" role="progressbar" aria-label="Progresso do desafio" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((quizState.index / lesson.quiz.length) * 100)}"><span style="width:${Math.round((quizState.index / lesson.quiz.length) * 100)}%"></span></div>
      </div>
      <p class="quiz-prompt">${esc(question.prompt)}</p>
      ${soundButton}
      <div class="quiz-options" role="group" aria-label="Alternativas">
        ${optionsHtml(question)}
      </div>
      ${quizState.revealed ? quizFeedbackHtml(question) : `<p class="quiz-hint">Escolha uma alternativa para ver o feedback.</p>`}
    </div>`;
  }

  function summaryHtml() {
    const stateNow = getState();
    const total = lesson.quiz.length;
    const percent = Math.round((quizState.score / total) * 100);
    const passedNow = quizState.passed;
    const completedNow = Boolean(stateNow.theory.completed?.[lesson.id]);
    const best = bestScoreOf(stateNow, lesson.id);
    const mark = passMarkFor(lesson);
    let title = passedNow ? 'Aula concluída!' : completedNow ? 'Aula já concluída' : 'Quase lá';
    let message;
    if (passedNow) {
      message = nextLesson
        ? `Você acertou ${quizState.score} de ${total} e liberou o próximo passo da trilha.`
        : `Você acertou ${quizState.score} de ${total}. A trilha inteira está concluída — agora é revisar e seguir treinando o ouvido.`;
    } else if (completedNow) {
      message = `Nesta tentativa você acertou ${quizState.score} de ${total}. Como a aula já estava concluída, seu melhor resultado continua valendo.`;
    } else {
      message = `Você acertou ${quizState.score} de ${total}. Para concluir, precisa de pelo menos ${mark} ${plural(mark, 'acerto', 'acertos')}. Releia a explicação e tente de novo.`;
    }
    return `<div class="quiz-summary ${passedNow ? 'is-passed' : 'is-not-passed'}" role="status" aria-live="polite">
      <div class="quiz-summary-icon">${icon(passedNow ? 'trophy' : 'target', { size: 28 })}</div>
      <p class="eyebrow">Resultado do desafio</p>
      <h3>${title}</h3>
      <p class="quiz-summary-message">${message}</p>
      <div class="quiz-summary-stats">
        <div><span>Acertos</span><strong>${quizState.score}/${total}</strong></div>
        <div><span>Precisão</span><strong>${fmtPercent(percent)}</strong></div>
        <div><span>Melhor resultado</span><strong>${best ? fmtPercent(best.percent) : '—'}</strong></div>
      </div>
      <div class="quiz-summary-actions">
        <button type="button" class="btn btn-primary" data-quiz-action="retry">${icon('rotate', { size: 16 })} Tentar novamente</button>
        ${completedNow && nextLesson ? `<a class="btn btn-primary" href="#/teoria/${nextLesson.id}">${icon('arrowRight', { size: 16 })} Próxima aula</a>` : ''}
        ${completedNow && !nextLesson ? `<a class="btn btn-primary" href="#/progresso">${icon('chart', { size: 16 })} Ver meu ritmo</a>` : ''}
        <a class="btn btn-ghost" href="#/teoria">Voltar à trilha</a>
      </div>
      <p class="quiz-summary-note">${icon('info', { size: 14 })} Você pode refazer o desafio quantas vezes quiser; a nota que conta é a melhor.</p>
    </div>`;
  }

  function renderQuiz() {
    quizEl.innerHTML = quizState.finished ? summaryHtml() : questionHtml(currentQuestion());
  }

  function finishQuiz() {
    const total = lesson.quiz.length;
    const correct = quizState.answers.filter((answer) => answer?.correct).length;
    quizState.score = correct;
    const percent = Math.round((correct / total) * 100);
    const passed = correct >= passMarkFor(lesson);
    quizState.passed = passed;
    quizState.finished = true;
    updateState((st) => {
      const theory = st.theory;
      theory.attempts[lesson.id] = (theory.attempts[lesson.id] || 0) + 1;
      const previousBest = theory.bestScores[lesson.id] || { correct: 0, total, percent: 0 };
      const best = {
        correct: Math.max(previousBest.correct || 0, correct),
        total,
        percent: Math.max(previousBest.percent || 0, percent),
      };
      theory.bestScores[lesson.id] = best;
      const previousCompleted = theory.completed[lesson.id];
      if (passed) {
        theory.completed[lesson.id] = {
          completedAt: previousCompleted?.completedAt || new Date().toISOString(),
          bestPercent: best.percent,
          attempts: theory.attempts[lesson.id],
        };
      } else if (previousCompleted) {
        theory.completed[lesson.id] = {
          ...previousCompleted,
          bestPercent: best.percent,
          attempts: theory.attempts[lesson.id],
        };
      }
      theory.lastLessonId = lesson.id;
      addActivity(st, 'theory');
    });
    renderQuiz();
    refreshLessonMeta();
  }

  function resetQuiz() {
    quizState.index = 0;
    quizState.answers = [];
    quizState.selected = null;
    quizState.revealed = false;
    quizState.finished = false;
    quizState.passed = false;
    quizState.score = 0;
    if (audio.ctx) audio.stopAll();
    renderQuiz();
  }

  function answerQuiz(optionIndex) {
    if (quizState.revealed || quizState.finished) return;
    const question = currentQuestion();
    if (optionIndex < 0 || optionIndex >= question.options.length) return;
    quizState.selected = optionIndex;
    quizState.revealed = true;
    quizState.answers[quizState.index] = { selected: optionIndex, correct: optionIndex === question.answer };
    quizState.score = quizState.answers.filter((answer) => answer?.correct).length;
    renderQuiz();
    const next = quizEl.querySelector('[data-quiz-next]');
    if (next) next.focus({ preventScroll: true });
  }

  function nextQuizQuestion() {
    if (!quizState.revealed || quizState.finished) return;
    if (quizState.index >= lesson.quiz.length - 1) {
      finishQuiz();
      return;
    }
    quizState.index += 1;
    quizState.selected = null;
    quizState.revealed = false;
    if (audio.ctx) audio.stopAll();
    renderQuiz();
  }

  async function playQuizSound(sound) {
    if (!sound) return;
    try {
      await audio.init();
    } catch (error) {
      console.error(error);
      toast('Não consegui iniciar o áudio do exemplo.', 'error');
      return;
    }
    audio.stopAll();
    const rootPc = sound.rootPc || 0;
    switch (sound.kind) {
      case 'scale': {
        const scale = SCALES[sound.scaleId] || SCALES.major;
        const start = 60 + rootPc;
        audio.playSequence(scale.intervals.map((semi) => start + semi), { step: 0.24, noteDuration: 0.32, gain: 0.08 });
        break;
      }
      case 'interval': {
        const rootMidi = sound.rootMidi ?? 60;
        const target = rootMidi + (sound.semitones || 0);
        if (sound.mode === 'melodic') {
          audio.playSequence([rootMidi, target], { step: 0.6, noteDuration: 0.95, gain: 0.1, release: 0.25 });
        } else {
          audio.playChord([rootMidi, target], { duration: 1.6, gain: 0.1, strum: 0.006, release: 0.35, decayFactor: 0.8 });
        }
        break;
      }
      case 'chord': {
        const midi = chordMidi(rootPc, sound.quality || 'major', 48);
        if (sound.arpeggio) audio.playArpeggio(midi, { step: 0.17, noteDuration: 0.42, gain: 0.085 });
        else audio.playChord(midi, { duration: 1.8, gain: 0.067, strum: 0.024, release: 0.35, decayFactor: 0.75 });
        break;
      }
      case 'progression': {
        const chords = progressionChords(sound.progressionId, rootByPc(rootPc));
        const sequence = chords.map((chord) => [36 + chord.rootPc, ...chord.midi]);
        audio.playChordProgression(sequence, { chordDuration: 0.95, gap: 0.05, when: 0.06, gain: 0.058 });
        break;
      }
      case 'degree': {
        const scale = SCALES[sound.scaleId || 'major'] || SCALES.major;
        const degree = Number.isInteger(sound.degree) ? sound.degree : 0;
        const rootMidi = 60 + rootPc;
        audio.playChord([rootMidi, rootMidi + 4, rootMidi + 7], { when: 0.03, duration: 0.85, gain: 0.055, release: 0.3, decayFactor: 0.75, strum: 0.012 });
        audio.playKey(72 + rootPc + scale.intervals[degree], { when: 1.08, duration: 1.15, gain: 0.105, release: 0.4, decayFactor: 0.6 });
        break;
      }
      default:
        break;
    }
  }

  page.addEventListener('click', (event) => {
    const scrollTarget = event.target.closest('[data-scroll-to]');
    if (scrollTarget) {
      const target = page.querySelector(`#${CSS.escape(scrollTarget.dataset.scrollTo)}`);
      if (target) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
      return;
    }
    const soundButton = event.target.closest('[data-quiz-sound]');
    if (soundButton) {
      const question = currentQuestion();
      if (question?.sound) playQuizSound(question.sound);
      return;
    }
    const option = event.target.closest('[data-quiz-option]');
    if (option) {
      answerQuiz(Number(option.dataset.quizOption));
      return;
    }
    const next = event.target.closest('[data-quiz-next]');
    if (next) {
      nextQuizQuestion();
      return;
    }
    const retry = event.target.closest('[data-quiz-action="retry"]');
    if (retry) resetQuiz();
  });

  renderQuiz();

  return () => {
    try { widgetCleanup(); } catch { /* noop */ }
    if (audio.ctx) audio.stopAll();
  };
}

export function renderTheory(root, _ctx, lessonId) {
  return lessonId ? renderLesson(root, lessonId) : renderOverview(root);
}
