// Navbar, menu mobile, link ativo, timecode da Hero e animações de entrada.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- Navbar ---------------- */
const navbar = document.getElementById('navbar');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

function onScroll() {
  navbar?.classList.toggle('scrolled', window.scrollY > 40);
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

function setMenu(open) {
  navLinks?.classList.toggle('open', open);
  navToggle?.classList.toggle('active', open);
  navToggle?.setAttribute('aria-expanded', String(open));
  navToggle?.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}

navToggle?.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
navLinks?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setMenu(false);
});

/* ---------------- Link ativo ---------------- */
const linkById = new Map(
  Array.from(navLinks?.querySelectorAll('a[href^="#"]') || []).map((a) => [a.getAttribute('href').slice(1), a]),
);

if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      linkById.forEach((a) => a.classList.remove('is-active'));
      linkById.get(entry.target.id)?.classList.add('is-active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });

  document.querySelectorAll('section[id]').forEach((section) => sectionObserver.observe(section));
}

/* ---------------- Timecode da Hero (24 fps) ---------------- */
const timecodeEl = document.getElementById('heroTimecode');

if (timecodeEl && !reduceMotion) {
  const start = performance.now();
  const pad = (n) => String(n).padStart(2, '0');
  let lastFrame = -1;

  const tick = (now) => {
    const totalFrames = Math.floor(((now - start) / 1000) * 24);
    if (totalFrames !== lastFrame) {
      lastFrame = totalFrames;
      const ff = totalFrames % 24;
      const totalSeconds = Math.floor(totalFrames / 24);
      const ss = totalSeconds % 60;
      const mm = Math.floor(totalSeconds / 60) % 60;
      const hh = Math.floor(totalSeconds / 3600);
      timecodeEl.textContent = `${pad(hh)}:${pad(mm)}:${pad(ss)}:${pad(ff)}`;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------------- Reveal no scroll ---------------- */
const revealEls = document.querySelectorAll('[data-reveal]');

document.querySelectorAll('[data-reveal-stagger]').forEach((group) => {
  group.querySelectorAll(':scope > [data-reveal]').forEach((child, i) => child.style.setProperty('--i', i));
});

function reveal(el) {
  el.classList.add('is-visible');
  const delay = Number(el.style.getPropertyValue('--i') || 0) * 60;
  setTimeout(() => el.classList.add('reveal-done'), 900 + delay);
}

function revealAll() {
  revealEls.forEach(reveal);
}

if (reduceMotion || !('IntersectionObserver' in window)) {
  revealAll();
} else {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      reveal(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

  revealEls.forEach((el) => revealObserver.observe(el));
}

// Hero entra assim que a página carrega
requestAnimationFrame(() => document.body.classList.add('is-loaded'));
