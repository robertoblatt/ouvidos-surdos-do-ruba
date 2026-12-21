/**
 * Componentes/utilitários de interface compartilhados.
 */

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function plural(n, singular, pluralForm) {
  return n === 1 ? singular : pluralForm;
}

export function fmtNumber(n) {
  return Number(n || 0).toLocaleString('pt-BR');
}

export function fmtPercent(value, digits = 0) {
  return `${Number(value || 0).toLocaleString('pt-BR', { maximumFractionDigits: digits })}%`;
}

export function fmtDuration(ms) {
  const total = Math.round((Number(ms) || 0) / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function fmtDate(iso, opts = { day: '2-digit', month: 'short' }) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('pt-BR', opts);
}

export function fmtDateTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

const ICONS = {
  home: '<path d="M3 10.8 12 3l9 7.8"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  ear: '<path d="M6.5 8.5a5.5 5.5 0 0 1 11 0c0 3.1-2.5 4.2-3.2 6.6-.7 2.4-2.1 4.4-4.6 4.4-1.9 0-3.2-1.1-3.8-2.6"/><path d="M9.3 8.7a2.7 2.7 0 0 1 5.4 0c0 1.7-1.3 2.3-2 3.3-.4.6-.7 1.3-1 2"/><path d="M9.5 17.3c.6.8 1.3 1.1 2.2 1.1"/>',
  book: '<path d="M3.5 5.5c2.8-.7 5.5-.4 8.5 1.1 3-1.5 5.7-1.8 8.5-1.1v13c-2.8-.7-5.5-.4-8.5 1.1-3-1.5-5.7-1.8-8.5-1.1z"/><path d="M12 6.6v13"/>',
  disc: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M12 3.5v6.5M20.5 12H14M12 20.5V14M3.5 12H10"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="m16 16 4.5 4.5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
  moon: '<path d="M20 15.5A8.3 8.3 0 0 1 8.5 4a8.5 8.5 0 1 0 11.5 11.5z"/>',
  download: '<path d="M12 3v12"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4 20h16"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 7.6v.2"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/><path d="M12 14.2v2.6"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="2.6"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  check: '<path d="m4.5 12.5 5 5L19.5 7"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  arrowRight: '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
  arrowLeft: '<path d="M20 12H5"/><path d="m11 6-6 6 6 6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  headphones: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4.5" height="7" rx="2"/><rect x="16.5" y="13" width="4.5" height="7" rx="2"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  fileMusic: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9.2 17.5v-5l5-1.1v5"/><circle cx="7.6" cy="17.8" r="1.3"/><circle cx="12.8" cy="16.7" r="1.3"/>',
  sparkles: '<path d="m12 3 1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/><path d="m5 14 .7 1.8L7.5 16.5l-1.8.7L5 19l-.7-1.8L2.5 16.5l1.8-.7z"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.2"/><path d="M6 10h.1M9.5 10h.1M13 10h.1M16.5 10h.1M6 13.8h.1M9.5 13.8h.1M13 13.8h.1M16.5 13.8h.1"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.8-4L3 9"/><path d="M3 4v5h5"/><path d="M4 13a8 8 0 0 0 14.8 4L21 15"/><path d="M21 20v-5h-5"/>',
  volume: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a7.8 7.8 0 0 1 0 11"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 13v5.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H11"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.6 2.6 0 1 1 4 2.2c-1 .7-1.6 1.2-1.6 2.3"/><path d="M12 17.2v.2"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5v2a3 3 0 0 0 3 3M16 6h3.5v2a3 3 0 0 1-3 3"/><path d="M12 13v4M8.5 20h7M10 17h4"/>',
  flame: '<path d="M12 3c1 4-2 5-2 8a2.8 2.8 0 0 0 5.6 0c0-1.4-.6-2.4-1.4-3.3 2.8 1.2 4.8 3.7 4.8 6.8a7 7 0 0 1-14 0c0-3.8 2.8-6.8 7-11.5z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
  next: '<path d="m5 5 9 7-9 7z" fill="currentColor" stroke="none"/><path d="M18 5v14"/>',
  prev: '<path d="m19 5-9 7 9 7z" fill="currentColor" stroke="none"/><path d="M6 5v14"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m7.7 12.3 2.9 2.9 5.7-6"/>',
  alert: '<path d="M12 3 2.5 20h19z"/><path d="M12 9v5M12 17.2v.2"/>',
  rotate: '<path d="M4 12a8 8 0 1 0 2.4-5.7L3 9.5"/><path d="M3 4.5v5h5"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3A4.5 4.5 0 0 0 13 4.6l-1.6 1.6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3A4.5 4.5 0 0 0 11 19.4l1.6-1.6"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7 7.4 20h9.2l.9-13"/><path d="M10 11v5M14 11v5"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  star: '<path d="m12 3 2.7 5.7 6.3.8-4.6 4.4 1.2 6.2L12 17.2 6.4 20l1.2-6.2L3 9.5l6.3-.8z"/>',
  sliders: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  undo: '<path d="M9 7 4 12l5 5"/><path d="M4 12h9a6 6 0 0 1 6 6v1"/>',
  wave: '<path d="M3 12h2M7 8v8M11 4v16M15 7v10M19 10v4M21 12h0"/>',
  youtube: '<path d="M21 8.3a2.7 2.7 0 0 0-1.9-1.9C17.5 6 12 6 12 6s-5.5 0-7.1.4A2.7 2.7 0 0 0 3 8.3 28 28 0 0 0 2.6 12 28 28 0 0 0 3 15.7a2.7 2.7 0 0 0 1.9 1.9C6.5 18 12 18 12 18s5.5 0 7.1-.4a2.7 2.7 0 0 0 1.9-1.9A28 28 0 0 0 21.4 12 28 28 0 0 0 21 8.3z"/><path d="m10 9 5 3-5 3z"/>',
  apple: '<path d="M15.8 12.6c0-2.2 1.8-3.3 1.9-3.4-1-1.5-2.6-1.7-3.2-1.8-1.4-.1-2.6.8-3.3.8-.7 0-1.7-.8-2.8-.8-1.5 0-2.8.9-3.6 2.2-1.5 2.7-.4 6.7 1.1 8.9.7 1.1 1.6 2.3 2.8 2.2 1.1 0 1.6-.7 2.9-.7 1.3 0 1.7.7 2.9.7 1.2 0 2-1.1 2.7-2.2.8-1.3 1.2-2.5 1.2-2.6-.1 0-2.6-1-2.6-3.3z"/><path d="M13.7 5.7c.6-.8 1-1.9.9-3-1 0-2.2.7-2.9 1.5-.6.7-1 1.8-.9 2.9 1.1.1 2.2-.6 2.9-1.4z" fill="currentColor" stroke="none"/>',
};

export function icon(name, { size = 20, className = '', strokeWidth = 1.8 } = {}) {
  const path = ICONS[name] || ICONS.info;
  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
}

export function toast(message, type = 'info', duration = 3400) {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    root.className = 'toast-root';
    root.setAttribute('role', 'status');
    root.setAttribute('aria-live', 'polite');
    document.body.appendChild(root);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  const iconName = type === 'error' ? 'alert' : type === 'success' ? 'checkCircle' : 'info';
  el.innerHTML = `${icon(iconName, { size: 18 })}<span></span>`;
  el.querySelector('span').textContent = message;
  root.appendChild(el);
  window.setTimeout(() => {
    el.classList.add('is-leaving');
    window.setTimeout(() => el.remove(), 280);
  }, duration);
}

function ensureModal() {
  let dialog = document.getElementById('app-modal');
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.id = 'app-modal';
  dialog.className = 'modal';
  dialog.innerHTML = `<div class="modal-card">
    <button class="modal-close" data-modal-close aria-label="Fechar">${icon('x', { size: 20 })}</button>
    <div class="modal-body"></div>
  </div>`;
  document.body.appendChild(dialog);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
    if (event.target.closest('[data-modal-close]')) dialog.close();
  });
  return dialog;
}

export function openModal({ eyebrow = '', title = '', html = '', actions = [] }) {
  const dialog = ensureModal();
  const body = dialog.querySelector('.modal-body');
  const actionsHtml = actions.length
    ? `<div class="modal-actions">${actions.map((a, i) => `<button class="btn ${a.variant || 'btn-ghost'}" data-modal-action="${i}" type="button">${a.icon ? icon(a.icon, { size: 17 }) : ''}${esc(a.label)}</button>`).join('')}</div>`
    : '';
  body.innerHTML = `<div class="modal-head">${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}${title ? `<h2>${esc(title)}</h2>` : ''}</div><div class="modal-content">${html}</div>${actionsHtml}`;
  body.querySelectorAll('[data-modal-action]').forEach((button) => {
    button.addEventListener('click', async () => {
      const action = actions[Number(button.dataset.modalAction)];
      if (action) {
        let keepOpen = false;
        if (action.onClick) keepOpen = (await action.onClick(dialog)) === false;
        if (!keepOpen) dialog.close();
      }
    });
  });
  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
  return dialog;
}

export function closeModal() {
  const dialog = document.getElementById('app-modal');
  if (dialog && dialog.open) dialog.close();
}

export function confirmDialog({ title, html, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false }) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const dialog = openModal({
      eyebrow: 'Confirmação',
      title,
      html,
      actions: [
        {
          label: cancelLabel,
          variant: 'btn-ghost',
          onClick: () => finish(false),
        },
        {
          label: confirmLabel,
          variant: danger ? 'btn-danger' : 'btn-primary',
          onClick: () => finish(true),
        },
      ],
    });
    dialog.addEventListener('close', () => finish(false), { once: true });
  });
}

export function progressRing(percent, { size = 72, stroke = 7, label = '', id = '' } = {}) {
  const value = clamp(Number(percent) || 0, 0, 100);
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - value / 100);
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
      <circle class="ring-track" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}"/>
      <circle class="ring-value" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    </svg>
    <span class="ring-label"${id ? ` id="${id}"` : ''}>${label}</span>
  </div>`;
}

export function greetingForNow(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return 'Boa madrugada';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function searchLinks(title, artist) {
  const q = encodeURIComponent(`${title} ${artist}`.trim());
  return {
    apple: `https://music.apple.com/br/search?term=${q}`,
    youtube: `https://www.youtube.com/results?search_query=${q}`,
    app: `#/musicas?q=${q}&auto=1`,
  };
}

export function setButtonLoading(button, loading, loadingLabel = 'Aguarde…') {
  if (!button) return;
  if (loading) {
    button.dataset.label = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner" aria-hidden="true"></span>${esc(loadingLabel)}`;
  } else {
    button.disabled = false;
    if (button.dataset.label) {
      button.innerHTML = button.dataset.label;
      delete button.dataset.label;
    }
  }
}
