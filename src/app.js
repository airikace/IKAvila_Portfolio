const LS_THEME = 'portfolio_theme';

const projectData = [
  {
    id: 'pindotcoding',
    title: 'PindotCoding',
    description: 'An innovative, gamified web-based learning system designed to transform programming education for beginners. ',
    category: 'Web',
    tags: ['2D', 'C++', 'game', 'programming',],
    links: { demo: '#', repo: '#' }
  },

];

function $(sel, root = document) {
  return root.querySelector(sel);
}

function setTheme(theme) {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  const icon = $('#themeToggle .theme-icon');
  if (icon) icon.textContent = theme === 'light' ? '☀️' : '🌙';
}

function initTheme() {
  const saved = localStorage.getItem(LS_THEME);
  const systemPrefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
  const theme = saved || (systemPrefersLight ? 'light' : 'dark');
  setTheme(theme);

  $('#themeToggle')?.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'light' ? 'dark' : 'light';
    localStorage.setItem(LS_THEME, next);
    setTheme(next);
  });
}

function initYear() {
  const el = $('#year');
  if (el) el.textContent = String(new Date().getFullYear());
}

function initMobileNav() {
  const nav = $('.nav');
  const toggle = $('.nav-toggle');
  if (!nav || !toggle) return;

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  document.querySelector('.site-header')?.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    if (target.closest('.nav-toggle')) return;
    if (!target.closest('.nav')) {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
}

function initSmoothScrollAndActiveSections() {
  const links = document.querySelectorAll('a.nav-link');

  links.forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      e.preventDefault();

      const target = document.querySelector(href);
      if (!target) return;

      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.pushState(null, '', href);

      setActiveLink(a);
    });
  });

  function setActiveLink(active) {
    links.forEach((l) => l.classList.toggle('is-active', l === active));
  }

  const sections = ['home', 'about', 'projects', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const obs = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((x) => x.isIntersecting)
        .sort((a, b) => (b.intersectionRatio || 0) - (a.intersectionRatio || 0))[0];
      if (!visible) return;
      const id = visible.target.id;
      const link = document.querySelector(`a.nav-link[data-section="${id}"]`);
      if (link) setActiveLink(link);
    },
    { root: null, threshold: [0.2, 0.35, 0.5], rootMargin: '-20% 0px -60% 0px' }
  );

  sections.forEach((s) => obs.observe(s));
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '<', '>': '>', '"': '"', "'": '&#039;' }[m]));
}

function renderProjects({ category, query }) {
  const grid = $('#projectGrid');
  const empty = $('#projectEmpty');
  if (!grid) return;

  const q = (query || '').trim().toLowerCase();

  const filtered = projectData.filter((p) => {
    const inCat = category === 'all' ? true : p.category === category;
    if (!inCat) return false;
    if (!q) return true;
    const hay = [p.title, p.description, p.category, ...(p.tags || [])].join(' ').toLowerCase();
    return hay.includes(q);
  });

  grid.innerHTML = '';

  if (filtered.length === 0) {
    if (empty) empty.hidden = false;
    return;
  }
  if (empty) empty.hidden = true;

  const frag = document.createDocumentFragment();
  filtered.forEach((p) => {
    const el = document.createElement('article');
    el.className = 'project';
    el.innerHTML = `
      <h3>${escapeHtml(p.title)}</h3>
      <p>${escapeHtml(p.description)}</p>
      <div class="project-meta">
        <span class="tag">${escapeHtml(p.category)}</span>
        ${(p.tags || []).slice(0, 3).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
      </div>
      <div class="project-links">
        <a class="small-link" href="${escapeHtml(p.links.demo || '#')}" target="_blank" rel="noreferrer">Live</a>
        <a class="small-link" href="${escapeHtml(p.links.repo || '#')}" target="_blank" rel="noreferrer">Repo</a>
      </div>
    `;
    frag.appendChild(el);
  });
  grid.appendChild(frag);
}

function initProjectsFiltering() {
  let category = 'all';
  const search = $('#projectSearch');

  const segBtns = document.querySelectorAll('.seg-btn');
  segBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      category = btn.dataset.category || 'all';
      segBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderProjects({ category, query: search?.value });
    });
  });

  search?.addEventListener('input', () => {
    renderProjects({ category, query: search.value });
  });

  renderProjects({ category, query: '' });
}

function initContactForm() {
  const form = $('#contactForm');
  const status = $('#formStatus');


  const setErr = (name, msg) => {
    const err = $(`.field-error[data-for="${name}"]`);
    if (!err) return;
    // Ensure we never accidentally render a numbered/bulleted message into the inline error fields
    // (this form uses textContent, so plain text only).
    err.textContent = msg || '';
  };

  const clearErrs = () => {
    ['name', 'email', 'subject', 'message'].forEach(setErr);
  };

  const validate = (data) => {
    const errs = {};
    if (!data.name || data.name.trim().length < 2) errs.name = 'Please enter your name.';
    if (!data.email || !/^\S+@\S+\.\S+$/.test(data.email)) errs.email = 'Enter a valid email address.';

    // Subject and message are optional (per your request).
    return errs;
  };

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!status) return;

    clearErrs();
    status.textContent = '';

    const data = Object.fromEntries(new FormData(form).entries());
    const errs = validate(data);
    if (Object.keys(errs).length) {
      Object.entries(errs).forEach(([k, v]) => setErr(k, v));
      status.textContent = 'Fix the highlighted fields.';
      return;
    }

    const submitBtn = $('#submitBtn');
    submitBtn?.setAttribute('disabled', 'true');
    submitBtn?.setAttribute('aria-busy', 'true');

    status.textContent = 'Sending…';

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          subject: data.subject || '',
          message: data.message || ''
        })
      });

      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        // body.error is expected to be a plain string message
        status.textContent = body?.error || 'Failed to send message.';
        return;
      }

      status.textContent = 'Message sent! I’ll get back to you soon.';
      form.reset();
    } catch {
      status.textContent = 'Network error. Please try again.';
    } finally {
      submitBtn?.removeAttribute('disabled');
      submitBtn?.removeAttribute('aria-busy');
    }
  });
}

initTheme();
initYear();
initMobileNav();
initSmoothScrollAndActiveSections();
initProjectsFiltering();
initContactForm();
