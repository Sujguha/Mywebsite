document.documentElement.classList.add('js');

const all = (s) => [...document.querySelectorAll(s)];
const byId = (id) => document.getElementById(id);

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
const join = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const GATE_KEY = 'sg-golive-gates';
const readSaved = () => {
  try {
    const v = JSON.parse(localStorage.getItem(GATE_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
};
const writeSaved = (todos) => { try { localStorage.setItem(GATE_KEY, JSON.stringify(todos)); } catch {} };

function updateVerdict() {
  const open = all('.gate').filter((g) => g.getAttribute('aria-pressed') !== 'true');
  const critical = open.filter((g) => 'critical' in g.dataset);
  let verdict = 'Go';
  let reason = 'Everything on this list is in place. Record the decision and the evidence behind it.';
  if (critical.length) {
    verdict = 'Not yet';
    reason = 'Close ' + join(critical.map((g) => g.dataset.todo)) + ' before you commit to the date.';
  } else if (open.length) {
    verdict = 'Go, with conditions';
    reason = 'Agree an owner and a deadline for ' + join(open.map((g) => g.dataset.todo)) + '.';
  }
  byId('verdict').textContent = verdict;
  byId('reason').textContent = reason;
}

const saved = readSaved();
all('.gate').forEach((gate) => {
  if (saved.includes(gate.dataset.todo)) gate.setAttribute('aria-pressed', 'true');
  gate.addEventListener('click', () => {
    gate.setAttribute('aria-pressed', String(gate.getAttribute('aria-pressed') !== 'true'));
    writeSaved(all('.gate').filter((g) => g.getAttribute('aria-pressed') === 'true').map((g) => g.dataset.todo));
    updateVerdict();
  });
});
updateVerdict();

// Blue example
const decide = (text) => {
  byId('blue-outcome').textContent = text;
  byId('blue-pending').hidden = Boolean(text);
  byId('blue-decided').hidden = !text;
};
byId('blue-approve').addEventListener('click', () => decide('Approved, applied and logged.'));
byId('blue-decline').addEventListener('click', () => decide('Declined. Nothing changes.'));
byId('blue-reset').addEventListener('click', () => decide(''));
