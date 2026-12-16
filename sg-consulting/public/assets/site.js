document.documentElement.classList.add('js');

const all = (s) => [...document.querySelectorAll(s)];
const byId = (id) => document.getElementById(id);

// Language toggle (EN/DE)
const LANG_KEY = 'sg-lang';
const STR = {
  en: {
    join: (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]),
    noGoBadge: 'NO-GO · HIGH EXPOSURE',
    condGoBadge: 'CONDITIONAL GO',
    readyBadge: 'GO · CLEARED FOR CUTOVER',
    noGoTitle: 'Not ready for cutover',
    condGoTitle: 'Core gates passed — minor gaps',
    readyTitle: 'Ready for Go/No-Go sign-off',
    noGoReason: (list) => `Complete ${list} before committing to the release weekend.`,
    condGoReason: (list) => `Mandatory testing and cutover controls are met. Close ${list} before final authorization.`,
    readyReason: 'All mandatory gates, rehearsals, and hypercare controls are verified. Document sign-off evidence for audit.',
    briefTitle: (count) => `SG Consulting — Go/No-Go Readiness Check (${count})`,
    briefStatus: (badge) => `Status: ${badge}`,
    kpiSynced: 'SYNCHRONIZED',
    kpiBlocked: 'GATE BLOCKED',
    kpiDrift0: '0 UNOWNED',
    kpiDrift4: '4 UNOWNED',
    kpiAuditGood: '100% LOGGED',
    kpiAuditBad: 'FRAGMENTED',
    blueApproved: 'APPROVED · LOGGED TO AUDIT TRAIL',
    blueDeclined: 'HELD · GATE REMAINS LOCKED',
  },
  de: {
    join: (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1]),
    noGoBadge: 'NO-GO · HOHES RISIKO',
    condGoBadge: 'BEDINGTES GO',
    readyBadge: 'GO · FREIGEGEBEN FÜR CUTOVER',
    noGoTitle: 'Noch nicht bereit für den Cutover',
    condGoTitle: 'Kernkriterien erfüllt — kleinere Lücken',
    readyTitle: 'Bereit für die Go/No-Go-Freigabe',
    noGoReason: (list) => `Schließen Sie ${list} ab, bevor Sie sich auf das Release-Wochenende festlegen.`,
    condGoReason: (list) => `Die verpflichtenden Test- und Cutover-Kontrollen sind erfüllt. Schließen Sie ${list} vor der endgültigen Freigabe ab.`,
    readyReason: 'Alle verpflichtenden Gates, Proben und Hypercare-Kontrollen sind bestätigt. Dokumentieren Sie die Freigabenachweise für das Audit.',
    briefTitle: (count) => `SG Consulting — Go/No-Go-Bereitschaftscheck (${count})`,
    briefStatus: (badge) => `Status: ${badge}`,
    kpiSynced: 'SYNCHRONISIERT',
    kpiBlocked: 'GATE BLOCKIERT',
    kpiDrift0: '0 OHNE EIGENTÜMER',
    kpiDrift4: '4 OHNE EIGENTÜMER',
    kpiAuditGood: '100 % PROTOKOLLIERT',
    kpiAuditBad: 'FRAGMENTIERT',
    blueApproved: 'FREIGEGEBEN · IM AUDIT-TRAIL PROTOKOLLIERT',
    blueDeclined: 'ZURÜCKGESTELLT · GATE BLEIBT GESPERRT',
  },
};
let blueState = '';
let govMode = true;
const getLang = () => { try { return localStorage.getItem(LANG_KEY) === 'de' ? 'de' : 'en'; } catch { return 'en'; } };
const setLangStorage = (lang) => { try { localStorage.setItem(LANG_KEY, lang); } catch {} };

function applyLang(lang) {
  document.documentElement.lang = lang;
  all('.i18n-en').forEach((el) => { el.hidden = lang !== 'en'; });
  all('.i18n-de').forEach((el) => { el.hidden = lang !== 'de'; });
  all('[data-aria-de]').forEach((el) => {
    const val = lang === 'de' ? el.dataset.ariaDe : el.dataset.ariaEn;
    if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', val);
    else if (el.hasAttribute('alt')) el.setAttribute('alt', val);
  });
  const titleAttr = lang === 'de' ? 'titleDe' : 'titleEn';
  if (document.documentElement.dataset[titleAttr]) document.title = document.documentElement.dataset[titleAttr];
  all('[data-lang]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang)));
  updateVerdict();
  renderTelemetry();
  if (blueState) decide(blueState);
}

all('[data-lang]').forEach((btn) => btn.addEventListener('click', () => {
  const lang = btn.dataset.lang;
  setLangStorage(lang);
  applyLang(lang);
}));

// Scroll progress bar
const progressBar = byId('scroll-progress');
if (progressBar) {
  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    progressBar.style.width = `${pct}%`;
  }, { passive: true });
}

// Scroll reveal
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); } });
  }, { threshold: 0.12 });
  all('.reveal').forEach((el) => io.observe(el));
} else {
  all('.reveal').forEach((el) => el.classList.add('is-visible'));
}

// Scrollspy nav
const navLinks = all('nav a[href^="#"]:not(.btn)');
const spySections = navLinks.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
if ('IntersectionObserver' in window && spySections.length) {
  const intersecting = new Set();
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) intersecting.add(entry.target.id);
      else intersecting.delete(entry.target.id);
    });
    navLinks.forEach((a) => a.classList.remove('active-link'));
    if (intersecting.size) {
      const activeId = spySections.find((s) => intersecting.has(s.id))?.id;
      const link = navLinks.find((a) => a.getAttribute('href') === '#' + activeId);
      if (link) link.classList.add('active-link');
    }
  }, { threshold: 0, rootMargin: '-40% 0px -55% 0px' });
  spySections.forEach((s) => spy.observe(s));
}

// Hero telemetry mode toggle (With SG Governance / Unstructured)
const modeGoverned = byId('mode-governed');
const modeUngoverned = byId('mode-ungoverned');
const telemetryPaths = [
  { el: byId('p1'), gov: 'M 115 44 C 230 44, 270 84, 404 84 L 525 84', ungov: 'M 115 44 C 210 10, 290 130, 385 60' },
  { el: byId('p2'), gov: 'M 115 90 C 230 90, 270 112, 404 112 L 525 112', ungov: 'M 115 90 C 200 140, 280 40, 370 120' },
  { el: byId('p3'), gov: 'M 115 136 C 230 136, 270 140, 404 140 L 525 140', ungov: 'M 115 136 C 220 90, 310 210, 392 175' },
  { el: byId('p4'), gov: 'M 115 182 C 230 182, 270 168, 404 168 L 525 168', ungov: 'M 115 182 C 200 240, 290 120, 360 205' },
  { el: byId('p5'), gov: 'M 115 228 C 230 228, 270 196, 404 196 L 525 196', ungov: 'M 115 228 C 230 170, 310 275, 388 245' },
  { el: byId('p6'), gov: 'M 115 274 C 230 274, 270 224, 404 224 L 525 224', ungov: 'M 115 274 C 210 295, 290 215, 375 278' },
].filter((p) => p.el);
const packetDots = all('.packet-dot');
const gateBar = byId('gate-bar');
const gateNodes = byId('gate-nodes');
const kpiStatus = byId('kpi-status');
const kpiDrift = byId('kpi-drift');
const kpiAudit = byId('kpi-audit');

function renderTelemetry() {
  const s = STR[getLang()];
  if (modeGoverned) modeGoverned.classList.toggle('active', govMode);
  if (modeUngoverned) modeUngoverned.classList.toggle('active', !govMode);
  telemetryPaths.forEach((p) => {
    p.el.setAttribute('d', govMode ? p.gov : p.ungov);
    p.el.setAttribute('stroke', govMode ? '#9CC9B6' : '#F59E0B');
  });
  packetDots.forEach((dot, i) => dot.setAttribute('fill', govMode ? '#DDF0A0' : (i % 2 === 1 ? '#F59E0B' : '#9CC9B6')));
  if (gateBar) {
    gateBar.setAttribute('fill', govMode ? '#DDF0A0' : '#F59E0B');
    gateBar.classList.toggle('blocked', !govMode);
  }
  if (gateNodes) gateNodes.style.opacity = govMode ? '1' : '0';
  if (kpiStatus) { kpiStatus.textContent = govMode ? s.kpiSynced : s.kpiBlocked; kpiStatus.classList.toggle('warn', !govMode); }
  if (kpiDrift) { kpiDrift.textContent = govMode ? s.kpiDrift0 : s.kpiDrift4; kpiDrift.classList.toggle('warn', !govMode); }
  if (kpiAudit) { kpiAudit.textContent = govMode ? s.kpiAuditGood : s.kpiAuditBad; kpiAudit.classList.toggle('warn', !govMode); }
}

if (modeGoverned) modeGoverned.addEventListener('click', () => { govMode = true; renderTelemetry(); });
if (modeUngoverned) modeUngoverned.addEventListener('click', () => { govMode = false; renderTelemetry(); });

// Mission-control Go/No-Go console
const gateButtons = all('.gate-btn');
const ringProgress = byId('ring-progress');
const ringCount = byId('ring-count');
const verdictBadge = byId('verdict-badge');
const verdictEl = byId('verdict');
const reasonEl = byId('reason');
const readoutPanel = byId('readout-panel');
const copyBtn = byId('copy-brief');
const copyConfirm = byId('copy-confirm');
const circumference = 2 * Math.PI * 32;

const GATE_KEY = 'sg-golive-gates';
const readSaved = () => {
  try {
    const v = JSON.parse(localStorage.getItem(GATE_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
};
const writeSaved = (todos) => { try { localStorage.setItem(GATE_KEY, JSON.stringify(todos)); } catch {} };

function updateVerdict() {
  if (!ringCount) return;
  const s = STR[getLang()];
  const todoText = (g) => (getLang() === 'de' ? g.dataset.todoDe : g.dataset.todoEn);
  const checked = gateButtons.filter((b) => b.getAttribute('aria-pressed') === 'true');
  const open = gateButtons.filter((b) => b.getAttribute('aria-pressed') !== 'true');
  const openCrit = open.filter((b) => b.dataset.critical === 'true');
  const count = checked.length;

  ringCount.textContent = `${count}/${gateButtons.length}`;
  if (ringProgress) ringProgress.style.strokeDashoffset = String(circumference - (count / gateButtons.length) * circumference);

  if (open.length === 0) {
    if (ringProgress) ringProgress.style.stroke = '#DDF0A0';
    verdictBadge.textContent = s.readyBadge;
    verdictBadge.classList.add('ready');
    if (readoutPanel) readoutPanel.classList.add('cleared');
    verdictEl.textContent = s.readyTitle;
    reasonEl.textContent = s.readyReason;
  } else if (openCrit.length === 0) {
    if (ringProgress) ringProgress.style.stroke = '#DDF0A0';
    verdictBadge.textContent = s.condGoBadge;
    verdictBadge.classList.add('ready');
    if (readoutPanel) readoutPanel.classList.remove('cleared');
    verdictEl.textContent = s.condGoTitle;
    reasonEl.textContent = s.condGoReason(s.join(open.map(todoText)));
  } else {
    if (ringProgress) ringProgress.style.stroke = '#F59E0B';
    verdictBadge.textContent = s.noGoBadge;
    verdictBadge.classList.remove('ready');
    if (readoutPanel) readoutPanel.classList.remove('cleared');
    verdictEl.textContent = s.noGoTitle;
    reasonEl.textContent = s.noGoReason(s.join(openCrit.map(todoText)));
  }
}

const saved = readSaved();
gateButtons.forEach((gate) => {
  if (saved.includes(gate.dataset.todoId)) gate.setAttribute('aria-pressed', 'true');
  gate.addEventListener('click', () => {
    gate.setAttribute('aria-pressed', String(gate.getAttribute('aria-pressed') !== 'true'));
    writeSaved(gateButtons.filter((g) => g.getAttribute('aria-pressed') === 'true').map((g) => g.dataset.todoId));
    updateVerdict();
  });
});

if (copyBtn) {
  copyBtn.addEventListener('click', () => {
    const s = STR[getLang()];
    const lines = gateButtons.map((b) => {
      const ok = b.getAttribute('aria-pressed') === 'true' ? '[x]' : '[ ]';
      const label = (getLang() === 'de' ? b.querySelector('.i18n-de') : b.querySelector('.i18n-en'))?.textContent || '';
      return `${ok} ${label}`;
    });
    const summary = `${s.briefTitle(ringCount.textContent)}\n${s.briefStatus(verdictBadge.textContent)}\n\n${lines.join('\n')}`;
    navigator.clipboard.writeText(summary).then(() => {
      if (copyConfirm) {
        copyConfirm.style.display = 'inline';
        setTimeout(() => { copyConfirm.style.display = 'none'; }, 2400);
      }
    });
  });
}

// Blue interactive proposal card
const decide = (state) => {
  blueState = state;
  const s = STR[getLang()];
  const text = state === 'approved' ? s.blueApproved : state === 'declined' ? s.blueDeclined : '';
  const outcome = byId('blue-outcome');
  const pending = byId('blue-pending');
  const decided = byId('blue-decided');
  if (outcome) outcome.textContent = text;
  if (pending) pending.hidden = Boolean(text);
  if (decided) decided.hidden = !text;
};
byId('blue-approve')?.addEventListener('click', () => decide('approved'));
byId('blue-decline')?.addEventListener('click', () => decide('declined'));
byId('blue-reset')?.addEventListener('click', () => decide(''));

applyLang(getLang());
