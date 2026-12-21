import { audio } from './audio.js';
import { icon, esc, closeModal, openModal, toast, fmtNumber } from './components.js';
import {
  getState,
  updateState,
  applyTheme,
  getStoredTheme,
  STATE_EVENT,
  THEME_EVENT,
  resetState,
} from './store.js';
import { THEORY_LESSONS } from './content.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderEar } from './pages/ear.js';
import { renderTheory } from './pages/theory.js';
import { renderDj } from './pages/dj.js';
import { renderMusic } from './pages/music.js';
import { renderProgress } from './pages/progress.js';

const ROUTES = {
  inicio: { label: 'Início', title: 'Início', icon: 'home', group: 'Aprender', render: renderDashboard },
  ouvido: { label: 'Percepção auditiva', title: 'Percepção auditiva', icon: 'ear', group: 'Aprender', render: renderEar },
  eq: { label: 'Equalização & Alvos', title: 'Equalização & Curvas-Alvo', icon: 'sliders', group: 'Aprender', render: null }, // To be implemented
  teoria: { label: 'Teoria musical', title: 'Teoria musical', icon: 'book', group: 'Aprender', render: renderTheory },
  dj: { label: 'DJ & mixagem', title: 'DJ & mixagem', icon: 'disc', group: 'Praticar', render: renderDj },
  musicas: { label: 'Músicas', title: 'Músicas', icon: 'search', group: 'Praticar', render: renderMusic },
  progresso: { label: 'Meu ritmo', title: 'Meu ritmo', icon: 'chart', group: 'Você', render: renderProgress },
};

const GROUP_ORDER = ['Aprender', 'Praticar', 'Você'];

const main = document.getElementById('conteudo');
const sidebarHost = document.getElementById('sidebar-host');
const sidebarScrim = document.getElementById('sidebar-scrim');
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const mobileThemeBtn = document.getElementById('mobile-theme-btn');
const mobileTopbar = document.getElementById('mobile-topbar');

let currentCleanup = null;
let currentView = 'inicio';
let navOpen = false;
let deferredInstallPrompt = null;
let firstRoute = true;

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function currentTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function parseRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart = ''] = raw.split('?');
  let segments = pathPart.split('/').filter(Boolean);
  segments = segments.map((segment) => {
    try { return decodeURIComponent(segment); } catch { return segment; }
  });
  let view = segments[0] || 'inicio';
  const param = segments[1] || '';
  const query = {};
  const params = new URLSearchParams(queryPart);
  params.forEach((value, key) => { query[key] = value; });
  if (!ROUTES[view]) {
    view = 'inicio';
    try { window.history.replaceState(null, '', '#/inicio'); } catch { /* noop */ }
  }
  return { view, param, query };
}

function setMobileNav(open) {
  navOpen = open;
  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.classList.toggle('is-open', open);
  if (sidebarScrim) sidebarScrim.hidden = !open;
  mobileMenuBtn?.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('nav-open', open);
  if (open) {
    const firstLink = sidebar?.querySelector('a, button');
    if (firstLink) firstLink.focus({ preventScroll: true });
  }
}

function closeMobileNav() {
  if (!navOpen) return;
  setMobileNav(false);
  mobileMenuBtn?.focus({ preventScroll: true });
}

function theoryProgress(state) {
  const completed = Object.keys(state.theory.completed || {}).length;
  const total = THEORY_LESSONS.length;
  const percent = Math.round((completed / total) * 100);
  const nextLesson = THEORY_LESSONS.find((lesson) => !state.theory.completed?.[lesson.id]) || null;
  return { completed, total, percent, nextLesson };
}

function navHtml() {
  const items = Object.entries(ROUTES);
  return GROUP_ORDER.map((group) => {
    const groupItems = items.filter(([, route]) => route.group === group);
    if (!groupItems.length) return '';
    return `<div class="nav-group">
      <p class="nav-label">${group}</p>
      ${groupItems.map(([view, route]) => `<a class="nav-link ${currentView === view ? 'is-active' : ''}" href="#/${view}" ${currentView === view ? 'aria-current="page"' : ''}>${icon(route.icon, { size: 19 })}<span class="nav-text"><strong>${esc(route.label)}</strong>${view === 'teoria' || view === 'dj' || view === 'musicas' ? `<small>${view === 'teoria' ? 'Do zero à harmonia' : view === 'dj' ? 'Camelot, BPM e tom' : 'BPM, tom e energia'}</small>` : ''}</span></a>`).join('')}
    </div>`;
  }).join('');
}

function sidebarHtml() {
  const state = getState();
  const theme = currentTheme();
  const progress = theoryProgress(state);
  const lessonCard = progress.nextLesson
    ? `<strong>${String(progress.nextLesson.number).padStart(2, '0')} · ${esc(progress.nextLesson.title)}</strong>
       <div class="progress slim" role="progressbar" aria-label="Progresso na trilha de teoria" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}"><span style="width:${progress.percent}%"></span></div>
       <a class="sidebar-card-link" href="#/teoria/${progress.nextLesson.id}">Continuar trilha ${icon('arrowRight', { size: 15 })}</a>`
    : `<strong>Trilha concluída ${icon('checkCircle', { size: 16 })}</strong>
       <p class="sidebar-card-text">Todas as aulas foram concluídas. Que tal revisar um tema ou aplicar na cabine?</p>
       <a class="sidebar-card-link" href="#/teoria">Rever aulas ${icon('arrowRight', { size: 15 })}</a>`;
  const standalone = isStandalone();
  return `<aside class="sidebar ${navOpen ? 'is-open' : ''}" id="sidebar" aria-label="Navegação principal">
    <div class="sidebar-top">
      <a class="brand" href="#/inicio" aria-label="Ouvidos Surdos do Ruba — início">
        <img src="./assets/ruba-orelhudo.jpg" alt="" width="42" height="42">
        <span class="brand-text"><strong>Ouvidos Surdos do Ruba</strong><small>percepção · equalização · cabine</small></span>
      </a>
      <button class="icon-btn sidebar-close" id="sidebar-close" type="button" aria-label="Fechar menu">${icon('x', { size: 20 })}</button>
    </div>
    <nav class="nav" aria-label="Navegação do app">${navHtml()}</nav>
    <div class="sidebar-card">
      <div class="sidebar-card-head"><span class="eyebrow">Próxima aula</span><span>${progress.completed}/${progress.total}</span></div>
      ${lessonCard}
    </div>
    <div class="sidebar-footer">
      <button type="button" class="side-btn side-btn-primary" data-action="install" ${standalone ? 'disabled' : ''}>${icon(standalone ? 'checkCircle' : 'download', { size: 17 })}<span>${standalone ? 'App instalado' : 'Instalar app no desktop'}</span></button>
      <div class="side-btn-row">
        <button type="button" class="side-btn" data-action="toggle-theme">${icon(theme === 'dark' ? 'sun' : 'moon', { size: 16 })}<span>${theme === 'dark' ? 'Tema claro' : 'Tema escuro'}</span></button>
        <button type="button" class="side-btn" data-action="about">${icon('info', { size: 16 })}<span>Sobre</span></button>
      </div>
      <p class="sidebar-note">${icon('lock', { size: 13 })} Seu progresso fica só neste navegador. Análises de músicas são estimativas.</p>
    </div>
  </aside>`;
}

function syncMobileThemeButton() {
  if (!mobileThemeBtn) return;
  const theme = currentTheme();
  mobileThemeBtn.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon', { size: 20 });
  mobileThemeBtn.setAttribute('aria-label', theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro');
}

function renderSidebar() {
  if (!sidebarHost) return;
  sidebarHost.innerHTML = sidebarHtml();
  syncMobileThemeButton();
  if (navOpen) {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.classList.add('is-open');
  }
}

function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  updateState((state) => { state.settings.theme = next; }, { silent: true });
}

function themeChanged() {
  renderSidebar();
}

function openInstallHelp() {
  openModal({
    eyebrow: 'Aplicativo instalável',
    title: 'Leve o Teoria Musical para o desktop',
    html: `
      <p>Este app é um <strong>PWA</strong> (aplicativo web progressivo). No Chrome, Chromium, Brave ou Edge ele pode ser instalado e abrir em uma janela própria, como um aplicativo.</p>
      <ol class="modal-steps">
        <li>Olhe para a barra de endereço do navegador e procure o ícone de <strong>instalar aplicativo</strong> (um monitor com uma seta) ou abra o menu de três pontos.</li>
        <li>Escolha <strong>“Instalar Teoria Musical”</strong> ou “Salvar e compartilhar → Instalar página como app”.</li>
        <li>Confirme. O app aparece na grade de aplicativos do sistema e pode ser fixado no dock.</li>
      </ol>
      <p class="muted">Se você abriu esta janela pelo atalho “Teoria Musical” do GNOME, o servidor local já está rodando. O PWA instalado usa o mesmo servidor local; por isso, se o computador reiniciar, abra primeiro o atalho do app ou rode o script de inicialização.</p>
      <div class="callout callout-tip"><p>Em navegadores sem instalação de PWA (como o Firefox para desktop), use normalmente pelo navegador ou pelo atalho do sistema. O app funciona igual.</p></div>
      <p class="tiny-note">${icon('info', { size: 14 })} Nada do seu progresso sai deste computador. A instalação só cria um atalho para abrir o app em janela própria.</p>
    `,
    actions: [{ label: 'Entendi', variant: 'btn-primary', onClick: () => true }],
  });
}

function openAbout() {
  openModal({
    eyebrow: 'Sobre o projeto',
    title: 'Teoria Musical',
    html: `
      <p>Um app local em português para treinar <strong>percepção auditiva</strong>, aprender <strong>teoria musical</strong> na ordem certa e levar isso para a <strong>cabine de DJ</strong>.</p>
      <div class="about-grid">
        <section>
          <h3>${icon('wave', { size: 17 })} O que é</h3>
          <ul>
            <li>Treino de 5 faixas no espírito do <em>Harman How to Listen</em>, com estímulos sintéticos originais.</li>
            <li>Nove aulas de teoria, do semitom às progressões, com laboratórios interativos e desafios.</li>
            <li>Roda Camelot, desafios de BPM e de tom, e um analisador de músicas com estimativas de BPM, tonalidade, energia e dançabilidade.</li>
          </ul>
        </section>
        <section>
          <h3>${icon('info', { size: 17 })} O que não é</h3>
          <ul>
            <li>Não é um substituto de ouvido treinado nem de uma análise profissional.</li>
            <li>BPM, tom, energia e dançabilidade são <strong>estimativas heurísticas</strong> a partir de previews públicos.</li>
            <li>Não baixa áudios do YouTube. O link do YouTube serve para localizar título e artista; a análise usa um preview do catálogo Apple Music.</li>
            <li>Não usa gravações das músicas citadas nas aulas: os exemplos sonoros são sintetizados.</li>
          </ul>
        </section>
        <section>
          <h3>${icon('lock', { size: 17 })} Privacidade</h3>
          <ul>
            <li>Progresso, tema, volume e histórico ficam no <code>localStorage</code> deste navegador.</li>
            <li>Buscas de músicas e metadados vão para o catálogo Apple Music e para o YouTube por meio do servidor local.</li>
            <li>O servidor local escuta apenas em <code>127.0.0.1</code>.</li>
          </ul>
        </section>
        <section>
          <h3>${icon('link', { size: 17 })} Fontes e licenças</h3>
          <ul>
            <li>Catálogo e previews: Apple Music / iTunes Search API. Metadados de vídeo: YouTube oEmbed.</li>
            <li>Fontes Sora e DM Sans sob SIL Open Font License; ícones próprios.</li>
            <li>O Harman How to Listen original foi instalado separadamente, via Wine, com guia em PT-BR na pasta do projeto.</li>
          </ul>
        </section>
      </div>
      <p class="tiny-note">Feito para estudar com calma. E-mails, contas e anúncios: nenhum.</p>
    `,
    actions: [{ label: 'Fechar', variant: 'btn-primary', onClick: () => true }],
  });
}

async function handleInstallClick() {
  if (isStandalone()) {
    toast('Você já está usando o app instalado.', 'info');
    return;
  }
  if (deferredInstallPrompt) {
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        toast('App instalado! Ele já deve aparecer na grade de aplicativos do sistema.', 'success', 4600);
        renderSidebar();
      }
    } catch {
      openInstallHelp();
    }
    return;
  }
  openInstallHelp();
}

function readingTime() {
  return '';
}

function renderRoute() {
  closeModal();
  closeMobileNav();
  if (currentCleanup) {
    try { currentCleanup(); } catch (error) { console.error('Falha ao limpar a página anterior:', error); }
    currentCleanup = null;
  }
  if (audio.ctx) audio.stopAll();

  const route = parseRoute();
  currentView = route.view;
  const definition = ROUTES[route.view];
  document.title = `${definition.title} · Teoria Musical`;
  renderSidebar();

  try {
    if (route.view === 'teoria') {
      currentCleanup = renderTheory(main, { navigate: navigateTo }, route.param, route.query);
    } else if (route.view === 'dj') {
      currentCleanup = renderDj(main, { navigate: navigateTo }, route.param, route.query);
    } else if (route.view === 'musicas') {
      currentCleanup = renderMusic(main, { navigate: navigateTo }, route.param, route.query);
    } else {
      currentCleanup = definition.render(main, { navigate: navigateTo }, route.param, route.query);
    }
  } catch (error) {
    console.error('Erro ao renderizar a página:', error);
    main.innerHTML = `<div class="page"><div class="notfound-card"><span class="notfound-code">Ops</span><h1>Algo saiu do tom</h1><p>Não consegui montar esta página. Tente recarregar ou voltar ao início.</p><a class="btn btn-primary" href="#/inicio">${icon('home', { size: 16 })} Voltar ao início</a></div></div>`;
    currentCleanup = null;
  }

  window.scrollTo(0, 0);
  if (!firstRoute) {
    try { main.focus({ preventScroll: true }); } catch { /* noop */ }
  }
  firstRoute = false;
}

function navigateTo(hash) {
  if (!hash) return;
  const next = hash.startsWith('#') ? hash : `#/${hash.replace(/^\/+/, '')}`;
  if (window.location.hash === next) renderRoute();
  else window.location.hash = next;
}

function updateInstallAvailability() {
  // O botão continua disponível; se não houver prompt, abrimos instruções.
}

function bootstrap() {
  const theme = getStoredTheme();
  applyTheme(theme, { notify: false });
  updateState((state) => { state.settings.theme = theme; }, { silent: true });
  audio.setVolume(getState().settings.volume ?? 0.8);

  // Navegação lateral (delegação: o HTML do menu é redesenhado quando o estado muda).
  sidebarHost?.addEventListener('click', (event) => {
    const close = event.target.closest('#sidebar-close');
    if (close) {
      closeMobileNav();
      return;
    }
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'toggle-theme') {
      toggleTheme();
      return;
    }
    if (action === 'about') {
      openAbout();
      return;
    }
    if (action === 'install') {
      handleInstallClick();
      return;
    }
    if (event.target.closest('a')) closeMobileNav();
  });

  mobileMenuBtn?.addEventListener('click', () => {
    setMobileNav(!navOpen);
  });
  sidebarScrim?.addEventListener('click', closeMobileNav);
  mobileThemeBtn?.addEventListener('click', toggleTheme);

  window.addEventListener('hashchange', renderRoute);
  window.addEventListener(STATE_EVENT, renderSidebar);
  window.addEventListener(THEME_EVENT, themeChanged);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navOpen) closeMobileNav();
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 980 && navOpen) setMobileNav(false);
  });

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    updateInstallAvailability();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    toast('Teoria Musical instalado. Bom estudo!', 'success', 4000);
    renderSidebar();
  });

  window.addEventListener('online', () => toast('Conexão restabelecida. Buscas de músicas voltam a funcionar.', 'success'));
  window.addEventListener('offline', () => toast('Você está offline. Teoria e treino de ouvido continuam; buscas de músicas precisam de internet.', 'info', 5200));

  // O contexto de áudio só é criado depois de um gesto real do usuário.
  const unlock = () => {
    audio.init().catch(() => {});
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock);

  const route = parseRoute();
  currentView = route.view;
  renderSidebar();
  renderRoute();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((error) => {
        console.warn('Service worker não registrado:', error);
      });
    });
  }
}

bootstrap();
