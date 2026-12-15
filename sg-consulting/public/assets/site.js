document.documentElement.classList.add('js');

const all = (s) => [...document.querySelectorAll(s)];
const byId = (id) => document.getElementById(id);

// Language toggle (EN/DE)
const LANG_KEY = 'sg-lang';
const STR = {
  en: {
    go: 'Go',
    notYet: 'Not yet',
    goConditions: 'Go, with conditions',
    allGood: 'Everything on this list is in place. Record the decision and the evidence behind it.',
    closeBefore: (list) => 'Close ' + list + ' before you commit to the date.',
    agreeOwner: (list) => 'Agree an owner and a deadline for ' + list + '.',
    join: (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]),
    blueApproved: 'Approved, applied and logged.',
    blueDeclined: 'Declined. Nothing changes.',
  },
  de: {
    go: 'Go',
    notYet: 'Noch nicht',
    goConditions: 'Go, mit Auflagen',
    allGood: 'Alles auf dieser Liste ist erledigt. Halten Sie die Entscheidung und die Belege dazu fest.',
    closeBefore: (list) => 'Schließen Sie ' + list + ' ab, bevor Sie sich auf den Termin festlegen.',
    agreeOwner: (list) => 'Vereinbaren Sie einen Verantwortlichen und eine Frist für ' + list + '.',
    join: (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1]),
    blueApproved: 'Freigegeben, umgesetzt und protokolliert.',
    blueDeclined: 'Abgelehnt. Nichts ändert sich.',
  },
};
let blueState = '';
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
  if (blueState) decide(blueState);
}

all('[data-lang]').forEach((btn) => btn.addEventListener('click', () => {
  const lang = btn.dataset.lang;
  setLangStorage(lang);
  applyLang(lang);
}));

// Scroll reveal
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) entry.target.classList.add('in'); });
  }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
  all('.reveal').forEach((el) => io.observe(el));
} else {
  all('.reveal').forEach((el) => el.classList.add('in'));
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

// Services: one panel at a time
all('[data-tab]').forEach((tab) => tab.addEventListener('click', () => {
  all('[data-tab]').forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
  all('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== tab.dataset.tab; });
}));

// Go-live check
const GATE_KEY = 'sg-golive-gates';
const readSaved = () => {
  try {
    const v = JSON.parse(localStorage.getItem(GATE_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
};
const writeSaved = (todos) => { try { localStorage.setItem(GATE_KEY, JSON.stringify(todos)); } catch {} };

function updateVerdict() {
  const s = STR[getLang()];
  const todoText = (g) => (getLang() === 'de' ? g.dataset.todoDe : g.dataset.todoEn);
  const open = all('.gate').filter((g) => g.getAttribute('aria-pressed') !== 'true');
  const critical = open.filter((g) => 'critical' in g.dataset);
  let verdict = s.go;
  let reason = s.allGood;
  if (critical.length) {
    verdict = s.notYet;
    reason = s.closeBefore(s.join(critical.map(todoText)));
  } else if (open.length) {
    verdict = s.goConditions;
    reason = s.agreeOwner(s.join(open.map(todoText)));
  }
  byId('verdict').textContent = verdict;
  byId('reason').textContent = reason;
}

const saved = readSaved();
all('.gate').forEach((gate) => {
  if (saved.includes(gate.dataset.todoId)) gate.setAttribute('aria-pressed', 'true');
  gate.addEventListener('click', () => {
    gate.setAttribute('aria-pressed', String(gate.getAttribute('aria-pressed') !== 'true'));
    writeSaved(all('.gate').filter((g) => g.getAttribute('aria-pressed') === 'true').map((g) => g.dataset.todoId));
    updateVerdict();
  });
});

// Blue example
const decide = (state) => {
  blueState = state;
  const s = STR[getLang()];
  const text = state === 'approved' ? s.blueApproved : state === 'declined' ? s.blueDeclined : '';
  byId('blue-outcome').textContent = text;
  byId('blue-pending').hidden = Boolean(text);
  byId('blue-decided').hidden = !text;
};
byId('blue-approve').addEventListener('click', () => decide('approved'));
byId('blue-decline').addEventListener('click', () => decide('declined'));
byId('blue-reset').addEventListener('click', () => decide(''));

applyLang(getLang());
