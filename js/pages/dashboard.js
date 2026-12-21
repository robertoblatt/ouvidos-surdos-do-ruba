import { icon, esc, greetingForNow, fmtNumber, fmtPercent, plural } from '../components.js';
import { getState, getStreak } from '../store.js';
import { THEORY_LESSONS, TIPS } from '../content.js';
import { formatDb, levelForDb } from '../earAudio.js';

function dayOfYear(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date - start) / 86400000);
}

function nextLessonFor(state) {
  const completed = state.theory.completed || {};
  return THEORY_LESSONS.find((lesson) => !completed[lesson.id]) || null;
}

export function renderDashboard(root) {
  const state = getState();
  const streak = getStreak(state);
  const completedCount = Object.keys(state.theory.completed || {}).length;
  const totalLessons = THEORY_LESSONS.length;
  const nextLesson = nextLessonFor(state);
  const theoryDone = completedCount >= totalLessons;
  const accuracy = state.ear.trials ? Math.round((state.ear.correct / state.ear.trials) * 100) : 0;
  const level = levelForDb(state.ear.difficultyDb || 6);
  const djRounds = (state.dj.camelot.rounds || 0) + (state.dj.bpm.rounds || 0) + (state.dj.key.rounds || 0);
  const theoryPercent = Math.round((completedCount / totalLessons) * 100);
  const earPercent = state.ear.trials ? Math.min(100, accuracy) : 0;
  const djPercent = Math.min(100, Math.round((djRounds / 30) * 100));
  const isNew = state.ear.trials === 0 && completedCount === 0 && !state.music.analyzed;
  const tip = TIPS[dayOfYear() % TIPS.length];
  const dateLabel = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const hour = new Date().getHours();
  const name = hour < 5 ? 'Boa madrugada' : greetingForNow();

  const theoryCard = theoryDone
    ? {
        title: 'Trilha concluída',
        description: 'Você passou por todas as aulas. Que tal revisar um tópico ou levar a teoria para a cabine?',
        cta: 'Rever aulas',
        href: '#/teoria',
        meta: `${totalLessons} de ${totalLessons} aulas`,
      }
    : {
        title: `Aula ${String(nextLesson.number).padStart(2, '0')} · ${esc(nextLesson.title)}`,
        description: 'Sua próxima parada recomendada. São poucos minutos para destravar o próximo conceito.',
        cta: `Continuar aula ${String(nextLesson.number).padStart(2, '0')}`,
        href: `#/teoria/${nextLesson.id}`,
        meta: `${completedCount} de ${totalLessons} aulas · ${nextLesson.minutes} min`,
      };

  root.innerHTML = `
    <div class="page dashboard-page">
      <header class="page-head dashboard-head">
        <div>
          <p class="eyebrow">${esc(dateLabel)}</p>
          <h1>${esc(name)}, tudo bem? <span class="wave-hello" aria-hidden="true">👋</span></h1>
          <p class="lead">Seu estúdio de bolso para ouvir melhor, entender harmonia e misturar com mais intenção.</p>
        </div>
        <div class="streak-pill" title="Dias seguidos com algum treino">
          ${icon('flame', { size: 18 })}
          <span><strong>${streak}</strong> ${plural(streak, 'dia', 'dias')} de sequência</span>
        </div>
      </header>

      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-copy">
          <p class="eyebrow light">Do primeiro semitom à cabine</p>
          <h2 id="hero-title">Treine o ouvido.<br><span class="grad">Entenda a música.</span><br>Misture com intenção.</h2>
          <p>Percepção auditiva em cinco faixas, teoria desde Dó maior, roda Camelot e uma análise honesta das músicas que você ouve no dia a dia.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#/ouvido">${icon('ear', { size: 18 })} ${isNew ? 'Começar pelo ouvido' : 'Treinar meu ouvido'}</a>
            <a class="btn btn-ghost-dark" href="#/teoria">${icon('book', { size: 18 })} ${theoryDone ? 'Rever teoria' : 'Ver trilha de teoria'}</a>
          </div>
          <p class="hero-note">${icon('info', { size: 14 })} O áudio dos treinos é sintetizado no seu navegador — sem baixar músicas.</p>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="vinyl">
            <span class="vinyl-ring r1"></span>
            <span class="vinyl-ring r2"></span>
            <span class="vinyl-ring r3"></span>
            <span class="vinyl-ring r4"></span>
            <div class="vinyl-center">${icon('wave', { size: 30 })}</div>
          </div>
          <span class="hero-chip chip-one"><span class="chip-dot"></span> 8B · Dó maior</span>
          <span class="hero-chip chip-two">${icon('music', { size: 13 })} 112 BPM</span>
          <span class="hero-chip chip-three">Lá menor</span>
          <div class="hero-eq"><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
        </div>
      </section>

      <section class="stats-grid" aria-label="Resumo do seu progresso">
        <article class="stat-card">
          <span class="stat-icon warm">${icon('flame', { size: 20 })}</span>
          <div><span class="stat-label">Sequência</span><strong class="stat-value">${streak} ${plural(streak, 'dia', 'dias')}</strong><span class="stat-sub">${streak ? 'Continue assim hoje' : 'Um treino já começa a sequência'}</span></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon violet">${icon('ear', { size: 20 })}</span>
          <div><span class="stat-label">Testes de ouvido</span><strong class="stat-value">${fmtNumber(state.ear.trials)}</strong><span class="stat-sub">${state.ear.trials ? `${fmtPercent(accuracy)} de acerto` : 'Ainda sem rodadas'}</span></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon teal">${icon('book', { size: 20 })}</span>
          <div><span class="stat-label">Teoria concluída</span><strong class="stat-value">${completedCount}/${totalLessons}</strong><span class="stat-sub">${theoryDone ? 'Trilha completa' : 'No seu ritmo'}</span></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon blue">${icon('search', { size: 20 })}</span>
          <div><span class="stat-label">Músicas analisadas</span><strong class="stat-value">${fmtNumber(state.music.analyzed)}</strong><span class="stat-sub">${state.music.analyzed ? 'Estimativas salvas aqui' : 'Busque uma música para começar'}</span></div>
        </article>
      </section>

      <section class="dashboard-section">
        <div class="section-head">
          <div>
            <p class="eyebrow">Sua trilha</p>
            <h2>Três habilidades, um só ouvido</h2>
          </div>
          <p class="section-sub">Você não precisa fazer tudo de uma vez. Escolha o que faz sentido agora.</p>
        </div>
        <div class="path-grid">
          <article class="path-card path-ear">
            <div class="path-top">
              <span class="path-icon">${icon('ear', { size: 24 })}</span>
              <span class="tag">Percepção</span>
            </div>
            <h3>Treino de faixas</h3>
            <p>Compare A e B, descubra qual das cinco faixas mudou e se foi realce ou corte. A dificuldade se adapta a você.</p>
            <div class="path-meta">
              <span>${icon('target', { size: 15 })} Nível ${level} · ${state.ear.trials ? `${formatDb(state.ear.difficultyDb)} dB` : 'começa em 6 dB'}</span>
              <span>${state.ear.trials ? `${fmtPercent(accuracy)} de acerto` : '10 rodadas por sessão'}</span>
            </div>
            <div class="progress" role="progressbar" aria-label="Precisão nos testes de ouvido" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${earPercent}"><span style="width:${earPercent}%"></span></div>
            <div class="path-foot">
              <a class="btn btn-primary btn-sm" href="#/ouvido">Abrir treino ${icon('arrowRight', { size: 16 })}</a>
              <span class="path-small">${fmtNumber(state.ear.trials)} ${plural(state.ear.trials, 'teste', 'testes')}</span>
            </div>
          </article>

          <article class="path-card path-theory">
            <div class="path-top">
              <span class="path-icon">${icon('book', { size: 24 })}</span>
              <span class="tag">Teoria</span>
            </div>
            <h3>Teoria musical do zero</h3>
            <p>Do semitom às progressões, passando por acordes, ciclo das quintas e diferentes escalas. Com exemplos em músicas reais.</p>
            <div class="path-meta">
              <span>${icon('book', { size: 15 })} ${theoryCard.meta}</span>
              <span>${theoryDone ? 'Tudo concluído' : 'Ordem recomendada'}</span>
            </div>
            <div class="progress" role="progressbar" aria-label="Progresso da trilha de teoria" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${theoryPercent}"><span style="width:${theoryPercent}%"></span></div>
            <div class="path-foot">
              <a class="btn btn-primary btn-sm" href="${theoryCard.href}">${esc(theoryCard.cta)} ${icon('arrowRight', { size: 16 })}</a>
              <span class="path-small">${completedCount}/${totalLessons} aulas</span>
            </div>
          </article>

          <article class="path-card path-dj">
            <div class="path-top">
              <span class="path-icon">${icon('disc', { size: 24 })}</span>
              <span class="tag">Cabine</span>
            </div>
            <h3>DJ &amp; mixagem</h3>
            <p>Roda Camelot, treino de BPM e de tonalidade para escolher a próxima faixa com mais consciência — dentro e fora da pista.</p>
            <div class="path-meta">
              <span>${icon('clock', { size: 15 })} ${djRounds} ${plural(djRounds, 'rodada', 'rodadas')} de treino</span>
              <span>Camelot · ritmo · tom</span>
            </div>
            <div class="progress" role="progressbar" aria-label="Atividade na cabine" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${djPercent}"><span style="width:${djPercent}%"></span></div>
            <div class="path-foot">
              <a class="btn btn-primary btn-sm" href="#/dj">Abrir a cabine ${icon('arrowRight', { size: 16 })}</a>
              <span class="path-small">${djRounds ? 'Continue treinando' : 'Comece pela roda Camelot'}</span>
            </div>
          </article>
        </div>
      </section>

      <section class="dashboard-lower">
        <article class="card next-card">
          <div class="card-head">
            <span class="mini-icon">${icon('sparkles', { size: 18 })}</span>
            <div>
              <p class="eyebrow">Quando você quiser ir além</p>
              <h3>Escute. Depois confira.</h3>
            </div>
          </div>
          <p>Procure uma música do seu jeito (ou cole um link do Apple Music/YouTube) e veja uma estimativa de BPM, tonalidade, energia e dançabilidade a partir do preview público.</p>
          <div class="quick-search">
            <a class="chip-btn" href="#/musicas?q=Get%20Lucky%20Daft%20Punk&auto=1">Get Lucky</a>
            <a class="chip-btn" href="#/musicas?q=Let%20It%20Be%20The%20Beatles&auto=1">Let It Be</a>
            <a class="chip-btn" href="#/musicas?q=Evid%C3%AAncias%20Chit%C3%A3ozinho%20%26%20Xoror%C3%B3&auto=1">Evidências</a>
            <a class="chip-btn" href="#/musicas">Buscar outra ${icon('arrowRight', { size: 14 })}</a>
          </div>
          <p class="tiny-note">${icon('info', { size: 14 })} Classificação <strong>estimativa</strong>: use como ponto de partida e confirme de ouvido.</p>
        </article>

        <article class="card tip-card">
          <div class="card-head">
            <span class="mini-icon warm">${icon('headphones', { size: 18 })}</span>
            <div>
              <p class="eyebrow">Dica do dia</p>
              <h3>Uma ideia para o seu treino</h3>
            </div>
          </div>
          <p class="tip-text">${esc(tip)}</p>
          <a class="text-link" href="#/ouvido">Ir para o treino de ouvido ${icon('arrowRight', { size: 15 })}</a>
        </article>
      </section>

      <footer class="page-footer">
        <span>${icon('lock', { size: 14 })} Seu progresso fica neste navegador.</span>
        <span>Feito para estudar com calma. Sem pressa, sem ranking.</span>
      </footer>
    </div>
  `;

  return () => {};
}
