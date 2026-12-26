document.addEventListener('DOMContentLoaded', function () {
  document.documentElement.classList.add('js');
  setYear();
  setupThemeToggle();
  setupNavigation();
  bindPageInteractions();
  setupActiveNavigation();
  handleInitialHash();
  window.addEventListener('hashchange', handleInitialHash);
});

function bindPageInteractions() {
  document.querySelectorAll('a[href^="#"]:not(.skip-link)').forEach(function (anchor) {
    anchor.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const selector = anchor.getAttribute('href');
      if (!selector || selector === '#') return;

      const target = document.querySelector(selector);
      if (target) {
        event.preventDefault();
        if (target.matches('details')) target.open = true;
        target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        if (window.location.hash !== selector) history.pushState(null, '', selector);
        focusDestination(target);
      }
    });
  });
}

function setupThemeToggle() {
  const toggle = document.getElementById('theme-toggle');
  if (!toggle) return;

  const root = document.documentElement;
  const themeColor = document.getElementById('theme-color');
  const systemPreference = window.matchMedia('(prefers-color-scheme: dark)');
  let hasSavedPreference = false;

  try {
    hasSavedPreference = Boolean(localStorage.getItem('portfolio-theme'));
  } catch (error) {
    hasSavedPreference = false;
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    const nextThemeLabel = isDark ? 'light' : 'dark';

    root.dataset.theme = isDark ? 'dark' : 'light';
    toggle.setAttribute('aria-pressed', String(isDark));
    toggle.setAttribute('aria-label', `Switch to ${nextThemeLabel} mode`);
    toggle.setAttribute('title', `Switch to ${nextThemeLabel} mode`);
    if (themeColor) themeColor.setAttribute('content', isDark ? '#101c29' : '#fafbf9');
  }

  applyTheme(root.dataset.theme || (systemPreference.matches ? 'dark' : 'light'));

  toggle.addEventListener('click', function () {
    const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    hasSavedPreference = true;

    try {
      localStorage.setItem('portfolio-theme', nextTheme);
    } catch (error) {
      // The selected theme still applies for the current page if storage is unavailable.
    }
  });

  systemPreference.addEventListener('change', function (event) {
    if (!hasSavedPreference) applyTheme(event.matches ? 'dark' : 'light');
  });
}

function setupNavigation() {
  const navToggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('primary-nav');

  function closeNav(returnFocus) {
    if (!navToggle || !nav) return;
    const wasOpen = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open navigation');
    nav.classList.remove('open');
    if (returnFocus && wasOpen) navToggle.focus();
  }

  if (navToggle && nav) {
    navToggle.addEventListener('click', function () {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Open navigation' : 'Close navigation');
      nav.classList.toggle('open', !isOpen);
      if (!isOpen) nav.querySelector('a')?.focus();
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeNav(false);
    });

    document.querySelector('.site-header').addEventListener('focusout', function () {
      window.requestAnimationFrame(function () {
        const focusStayedInHeader = document.querySelector('.site-header')?.contains(document.activeElement);
        if (navToggle.getAttribute('aria-expanded') === 'true' && !focusStayedInHeader) closeNav(false);
      });
    });

    document.addEventListener('click', function (event) {
      if (navToggle.getAttribute('aria-expanded') === 'true' && !event.target.closest('.site-header')) {
        closeNav(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeNav(true);
    });

    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    desktopQuery.addEventListener('change', function (event) {
      if (event.matches) closeNav(false);
    });
  }
}

function setupActiveNavigation() {
  const sections = Array.from(document.querySelectorAll('[data-nav] a[href^="#"]'), link => ({
    link, target: document.getElementById(link.hash.slice(1))
  })).filter(({target}) => target);
  const header = document.querySelector('.site-header');
  let current;
  let frame;

  function update() {
    frame = null;
    const cutoff = header.offsetHeight + window.innerHeight * 0.2;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const requested = sections.find(({link}) => link.hash === location.hash);
    const requestedTop = requested?.target.getBoundingClientRect().top;
    const active = atEnd
      ? (requestedTop >= header.offsetHeight ? requested : sections.at(-1))
      : sections.findLast(({target}) => target.getBoundingClientRect().top <= cutoff);
    if (active === current) return;
    current?.link.removeAttribute('aria-current');
    active?.link.setAttribute('aria-current', 'location');
    current = active;
  }

  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  window.addEventListener('scroll', scheduleUpdate, {passive: true});
  window.addEventListener('hashchange', scheduleUpdate);
  document.querySelector('[data-nav]').addEventListener('click', scheduleUpdate);
  window.addEventListener('resize', scheduleUpdate);
  document.addEventListener('toggle', scheduleUpdate, true);
  update();
}

function handleInitialHash() {
  if (!window.location.hash) return;
  let target;

  try {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const aliases = new Map([
      ['work-membership-alignment', 'work-ar-aging-reporting'],
      ['work-booth-space-selection', 'work']
    ]);
    target = document.getElementById(aliases.get(id) || id);
  } catch {
    return;
  }

  if (target) {
    if (target.matches('details')) target.open = true;
    window.requestAnimationFrame(function () {
      target.scrollIntoView({ behavior: 'auto', block: 'start' });
    });
  }
}

function focusDestination(section) {
  const destination = section.matches('h1, h2, h3, h4') ? section : section.querySelector('summary, h1, h2, h3, h4') || section;
  const hadTabindex = destination.hasAttribute('tabindex');

  if (!hadTabindex) destination.setAttribute('tabindex', '-1');
  destination.focus({ preventScroll: true });

  if (!hadTabindex) {
    destination.addEventListener('blur', function () {
      destination.removeAttribute('tabindex');
    }, { once: true });
  }
}

function scrollBehavior() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

function setYear() {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
}
