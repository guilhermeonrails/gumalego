// Navegação, cenas guiadas pelo scroll (estilo Apple), timecode e animações de entrada.
//
// Cada <section data-scene="nome"> é uma cena: ela é mais alta que a tela e o conteúdo
// fica preso (sticky). O progresso do scroll dentro da cena vira a variável CSS --p (0 → 1)
// e, quando preciso, um "handler" abaixo troca classes (capítulo ativo, palavras acesas…).

const root = document.documentElement;
root.classList.add('ready');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scenesOn = () => root.classList.contains('scenes');
const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));

/* ============================================================
   NAVBAR
   ============================================================ */
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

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

// Link ativo conforme a seção no meio da tela
const linkById = new Map(
  Array.from(navLinks?.querySelectorAll('a[href^="#"]') || []).map((a) => [a.getAttribute('href').slice(1), a]),
);

if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      linkById.forEach((a) => {
        a.classList.remove('is-active');
        a.removeAttribute('aria-current');
      });
      const link = linkById.get(entry.target.id);
      link?.classList.add('is-active');
      link?.setAttribute('aria-current', 'true');
    });
  }, { rootMargin: '-50% 0px -50% 0px' });

  document.querySelectorAll('main section[id]').forEach((section) => sectionObserver.observe(section));
}

/* ============================================================
   MANIFESTO — separa o texto em palavras
   ============================================================ */
const statementText = document.getElementById('statementText');
let statementWords = [];

if (statementText) {
  const words = statementText.textContent.trim().split(/\s+/);
  statementText.replaceChildren(
    ...words.flatMap((word, i) => {
      const span = document.createElement('span');
      span.className = 'w';
      span.textContent = word;
      return i < words.length - 1 ? [span, document.createTextNode(' ')] : [span];
    }),
  );
  statementWords = Array.from(statementText.querySelectorAll('.w'));
}

/* ============================================================
   CENAS
   ============================================================ */
const heroSection = document.querySelector('[data-scene="hero"]');
const chapters = Array.from(document.querySelectorAll('.chapter'));
const chapterBars = Array.from(document.querySelectorAll('.chapter-progress span'));
const phone = document.getElementById('phone');
const gallery = document.querySelector('[data-scene="gallery"]');
const galleryViewport = document.getElementById('galleryViewport');
const galleryTrack = document.getElementById('galleryTrack');

let activeChapter = -1;

function setChapter(index) {
  if (index === activeChapter) return;
  activeChapter = index;
  chapters.forEach((chapter, i) => chapter.classList.toggle('is-active', i === index));
  if (phone) phone.dataset.active = String(index);
  document.querySelectorAll('#phoneScreen img').forEach((img) => {
    img.classList.toggle('is-active', Number(img.dataset.index) === index);
  });
}

const handlers = {
  hero(p) {
    heroSection?.classList.toggle('is-end', p > 0.68);
  },
  statement(p) {
    const lit = Math.round(clamp((p - 0.12) / 0.62) * statementWords.length);
    statementWords.forEach((word, i) => word.classList.toggle('is-lit', i < lit));
  },
  style(p) {
    const count = chapters.length || 1;
    setChapter(Math.min(count - 1, Math.floor(p * count)));
    chapterBars.forEach((bar, i) => bar.style.setProperty('--f', clamp(p * count - i).toFixed(3)));
  },
  gallery() {},
};

const scenes = Array.from(document.querySelectorAll('[data-scene]')).map((el) => ({
  el,
  name: el.dataset.scene,
  top: 0,
  len: 1,
  p: -1,
}));

let galleryDist = 0;

function measureGallery() {
  if (!gallery || !galleryTrack || !galleryViewport) return;
  galleryDist = Math.max(0, galleryTrack.scrollWidth - galleryViewport.clientWidth);
  const pinned = scenesOn() && galleryDist > 0;
  gallery.classList.toggle('is-pinned', pinned);
  gallery.style.setProperty('--dist', String(galleryDist));
  gallery.style.height = pinned ? `${Math.round(window.innerHeight + galleryDist * 1.15)}px` : '';
}

function measure() {
  measureGallery();
  scenes.forEach((scene) => {
    const rect = scene.el.getBoundingClientRect();
    scene.top = rect.top + window.scrollY;
    scene.len = Math.max(1, scene.el.offsetHeight - window.innerHeight);
    scene.p = -1; // força reaplicar
  });
  update();
}

function update() {
  if (!scenesOn()) return;
  const y = window.scrollY;
  scenes.forEach((scene) => {
    const p = clamp((y - scene.top) / scene.len);
    if (Math.abs(p - scene.p) < 0.0005) return;
    scene.p = p;
    scene.el.style.setProperty('--p', p.toFixed(4));
    handlers[scene.name]?.(p, scene);
  });
}

let ticking = false;
window.addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    update();
    ticking = false;
  });
}, { passive: true });

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(measure, 120);
});
window.addEventListener('load', measure);
document.addEventListener('videos:ready', () => {
  const current = Math.max(0, activeChapter);
  activeChapter = -1; // as imagens do celular acabaram de chegar: reaplica
  setChapter(current);
  measure();
});
if (document.fonts?.ready) document.fonts.ready.then(measure);

if (scenesOn()) {
  measure();
} else {
  setChapter(0);
}

// Galeria presa: ao navegar com Tab, leva o scroll até o vídeo focado
galleryTrack?.addEventListener('focusin', (event) => {
  if (!gallery?.classList.contains('is-pinned') || galleryDist <= 0) return;
  const item = event.target.closest('li');
  if (!item) return;
  const scene = scenes.find((s) => s.name === 'gallery');
  const padding = parseFloat(getComputedStyle(galleryTrack).paddingLeft) || 0;
  const target = clamp((item.offsetLeft - padding) / galleryDist);
  window.scrollTo({ top: scene.top + target * scene.len, behavior: 'auto' });
});

/* ============================================================
   TIMECODE DO HERO (24 fps) — só roda com o hero visível
   ============================================================ */
const timecodeEl = document.getElementById('heroTimecode');

if (timecodeEl && !reduceMotion && 'IntersectionObserver' in window) {
  const pad = (n) => String(n).padStart(2, '0');
  const start = performance.now();
  let running = false;
  let lastFrame = -1;

  const tick = (now) => {
    if (!running) return;
    const frames = Math.floor(((now - start) / 1000) * 24);
    if (frames !== lastFrame) {
      lastFrame = frames;
      const s = Math.floor(frames / 24);
      timecodeEl.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(frames % 24)}`;
    }
    requestAnimationFrame(tick);
  };

  new IntersectionObserver(([entry]) => {
    const wasRunning = running;
    running = entry.isIntersecting;
    if (running && !wasRunning) requestAnimationFrame(tick);
  }).observe(heroSection || timecodeEl);
}

/* ============================================================
   REVEAL NO SCROLL
   ============================================================ */
const revealEls = document.querySelectorAll('[data-reveal]');

function reveal(el) {
  el.classList.add('is-visible');
  const delay = Number(el.style.getPropertyValue('--i') || 0) * 70;
  setTimeout(() => el.classList.add('reveal-done'), 1000 + delay);
}

document.querySelectorAll('.bento').forEach((group) => {
  group.querySelectorAll(':scope > [data-reveal]').forEach((child, i) => child.style.setProperty('--i', String(i % 3)));
});

if (reduceMotion || !('IntersectionObserver' in window)) {
  revealEls.forEach(reveal);
} else {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      reveal(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

  revealEls.forEach((el) => revealObserver.observe(el));
}
