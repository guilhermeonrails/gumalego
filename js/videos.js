// Lê data/videos.yaml e monta: vídeo de fundo da Hero, trilho de Trabalhos e o player modal.
// videos[0] -> Demo Reel (Hero) | videos[1..] -> Trabalhos
// Cada item pode ser só o link (string) ou um objeto { url, titulo, categoria }.
//
// Os players usam a YouTube IFrame API para detectar vídeos que não podem tocar
// fora do YouTube (ex.: bloqueio de incorporação por direitos de música). Nesses
// casos o site mostra a miniatura + botão "Assistir no YouTube" em vez de um erro.

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = Boolean(navigator.connection?.saveData);
const pageOrigin = /^https?:$/.test(location.protocol) ? location.origin : undefined;

/* ---------------- Dados ---------------- */
function extractYoutubeId(value) {
  const patterns = [
    /youtube\.com\/watch\?(?:.*&)?v=([\w-]{11})/,
    /youtu\.be\/([\w-]{11})/,
    /youtube\.com\/shorts\/([\w-]{11})/,
    /youtube\.com\/embed\/([\w-]{11})/,
    /youtube\.com\/live\/([\w-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = value.match(pattern);
    if (match) return match[1];
  }
  if (/^[\w-]{11}$/.test(value)) return value; // ID puro
  return null; // playlist ou link sem vídeo
}

function normalizeEntry(entry) {
  const raw = typeof entry === 'object' && entry !== null ? entry : { url: entry };
  const url = String(raw.url ?? '').trim();
  const id = extractYoutubeId(url);
  if (!id) return null;
  const vertical = /\/shorts\//.test(url);
  return {
    id,
    vertical,
    watchUrl: vertical ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
    titulo: raw.titulo ? String(raw.titulo) : '',
    categoria: raw.categoria ? String(raw.categoria) : '',
  };
}

const thumb = (id, quality) => `https://i.ytimg.com/vi/${id}/${quality}.jpg`;

/* ---------------- YouTube IFrame API ---------------- */
let ytApiPromise = null;

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => reject(new Error('YouTube API indisponível'));
    document.head.appendChild(script);
    setTimeout(() => reject(new Error('YouTube API demorou demais')), 10000);
  }).catch((error) => {
    ytApiPromise = null; // permite tentar de novo depois
    throw error;
  });

  return ytApiPromise;
}

function basePlayerVars(extra = {}) {
  const vars = { rel: 0, playsinline: 1, modestbranding: 1, iv_load_policy: 3, ...extra };
  if (pageOrigin) vars.origin = pageOrigin;
  return vars;
}

/* ---------------- Player modal ---------------- */
const modal = document.getElementById('videoModal');
const modalFrame = document.getElementById('videoModalFrame');
const modalYoutube = document.getElementById('videoModalYoutube');
const modalTitle = document.getElementById('videoModalTitle');
let modalPlayer = null;
let modalSession = 0;
let lastTrigger = null;

function renderFallback(container, item, message) {
  const box = document.createElement('div');
  box.className = 'video-fallback';
  box.style.backgroundImage = `url(${thumb(item.id, 'hqdefault')})`;
  box.innerHTML = `
    <p class="video-fallback-text"></p>
    <a class="btn btn-primary" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
      Assistir no YouTube
    </a>`;
  box.querySelector('.video-fallback-text').textContent = message;
  box.querySelector('a').href = item.watchUrl;
  container.replaceChildren(box);
}

function renderPlainIframe(container, item) {
  const iframe = document.createElement('iframe');
  const params = new URLSearchParams(basePlayerVars({ autoplay: 1 }));
  iframe.src = `https://www.youtube.com/embed/${item.id}?${params}`;
  iframe.title = item.titulo || 'Vídeo';
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allowFullscreen = true;
  container.replaceChildren(iframe);
}

export function openVideoModal(item, title = 'Vídeo') {
  if (!modal || !modalFrame) return;
  const session = ++modalSession;
  lastTrigger = document.activeElement;

  modal.classList.toggle('is-vertical', item.vertical);
  if (modalYoutube) modalYoutube.href = item.watchUrl;
  if (modalTitle) modalTitle.textContent = title;

  const loading = document.createElement('div');
  loading.className = 'video-loading';
  loading.style.backgroundImage = `url(${thumb(item.id, 'hqdefault')})`;
  modalFrame.replaceChildren(loading);

  modal.showModal();
  document.body.classList.add('modal-open');

  loadYouTubeApi()
    .then((YT) => {
      if (session !== modalSession || !modal.open) return;
      const host = document.createElement('div');
      modalFrame.replaceChildren(host);
      modalPlayer = new YT.Player(host, {
        videoId: item.id,
        playerVars: basePlayerVars({ autoplay: 1 }),
        events: {
          onReady: (event) => {
            const iframe = event.target.getIframe();
            iframe.title = title;
            iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen');
            iframe.allowFullscreen = true;
            event.target.playVideo();
          },
          onError: (event) => {
            if (session !== modalSession) return;
            const blocked = [101, 150, 153].includes(event.data);
            destroyModalPlayer();
            renderFallback(
              modalFrame,
              item,
              blocked
                ? 'Este vídeo só pode ser assistido direto no YouTube.'
                : 'Não foi possível carregar o vídeo aqui.',
            );
          },
        },
      });
    })
    .catch(() => {
      // Sem a API (bloqueador, rede lenta): embed simples, com o link do YouTube logo abaixo.
      if (session !== modalSession || !modal.open) return;
      renderPlainIframe(modalFrame, item);
    });
}

function destroyModalPlayer() {
  try { modalPlayer?.destroy(); } catch { /* ignora */ }
  modalPlayer = null;
}

if (modal) {
  modal.addEventListener('close', () => {
    modalSession++;
    destroyModalPlayer();
    modalFrame.replaceChildren(); // garante que o som pare
    document.body.classList.remove('modal-open');
    lastTrigger?.focus?.();
  });
  modal.addEventListener('click', (event) => {
    if (event.target === modal) modal.close();
  });
  document.getElementById('videoModalClose')?.addEventListener('click', () => modal.close());
}

/* ---------------- Hero ---------------- */
function renderHero(reel) {
  const poster = document.getElementById('heroPoster');
  const videoWrap = document.getElementById('heroVideo');
  const playBtn = document.getElementById('playReel');
  if (!reel) {
    playBtn?.remove();
    return;
  }

  if (poster) {
    poster.addEventListener('load', () => poster.classList.add('is-loaded'));
    poster.addEventListener('error', () => { poster.src = thumb(reel.id, 'hqdefault'); }, { once: true });
    poster.src = thumb(reel.id, 'maxresdefault');
  }

  playBtn?.addEventListener('click', () => openVideoModal(reel, 'Demo Reel'));

  if (!videoWrap || prefersReducedMotion || saveData) return;

  loadYouTubeApi()
    .then((YT) => {
      const host = document.createElement('div');
      videoWrap.replaceChildren(host);
      // eslint-disable-next-line no-new
      new YT.Player(host, {
        videoId: reel.id,
        playerVars: basePlayerVars({
          autoplay: 1, mute: 1, loop: 1, playlist: reel.id, controls: 0, disablekb: 1, fs: 0,
        }),
        events: {
          onReady: (event) => {
            const iframe = event.target.getIframe();
            iframe.tabIndex = -1;
            iframe.title = 'Demo Reel (fundo)';
            event.target.mute();
            event.target.playVideo();
          },
          onStateChange: (event) => {
            // só revela o vídeo quando ele de fato está tocando
            if (event.data === YT.PlayerState.PLAYING) videoWrap.classList.add('is-playing');
          },
          onError: () => {
            videoWrap.classList.remove('is-playing');
            videoWrap.replaceChildren(); // fica só o poster
          },
        },
      });
    })
    .catch(() => { /* sem API: fica só o poster */ });
}

/* ---------------- Trabalhos ---------------- */
function createWorkCard(item, index) {
  const number = String(index + 1).padStart(2, '0');
  const title = item.titulo || `Clip ${number}`;

  const card = document.createElement('button');
  card.type = 'button';
  card.className = `work-card${item.vertical ? ' is-vertical' : ''}`;
  card.setAttribute('aria-label', `Assistir: ${title}`);

  const img = document.createElement('img');
  img.className = 'work-thumb';
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  img.addEventListener('error', () => { img.src = thumb(item.id, 'hqdefault'); }, { once: true });
  img.src = thumb(item.id, item.vertical ? 'hqdefault' : 'maxresdefault');

  card.innerHTML = `
    <span class="work-meta">
      <span class="work-num mono">${number}</span>
      ${item.categoria ? '<span class="work-tag"></span>' : ''}
    </span>
    <span class="work-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>
    <span class="work-info"><span class="work-title"></span></span>
  `;
  card.prepend(img);
  card.querySelector('.work-title').textContent = title;
  if (item.categoria) card.querySelector('.work-tag').textContent = item.categoria;

  card.addEventListener('click', () => openVideoModal(item, title));
  return card;
}

function renderWorks(items) {
  const rail = document.getElementById('workRail');
  const prev = document.getElementById('railPrev');
  const next = document.getElementById('railNext');
  const playhead = document.getElementById('timelinePlayhead');
  const counter = document.getElementById('railCounter');
  if (!rail) return;

  if (items.length === 0) {
    rail.closest('section')?.classList.add('is-empty');
    return;
  }

  items.forEach((item, i) => rail.appendChild(createWorkCard(item, i)));
  const cards = Array.from(rail.children);
  const total = String(cards.length).padStart(2, '0');

  const step = () => (cards[0]?.getBoundingClientRect().width || 300) + parseFloat(getComputedStyle(rail).columnGap || 0);

  function update() {
    const max = rail.scrollWidth - rail.clientWidth;
    const progress = max > 0 ? rail.scrollLeft / max : 0;
    if (playhead) playhead.style.setProperty('--progress', progress.toFixed(4));
    const current = max > 0 && rail.scrollLeft >= max - 2
      ? cards.length
      : Math.min(cards.length, Math.round(rail.scrollLeft / step()) + 1);
    if (counter) counter.textContent = `CLIP ${String(current).padStart(2, '0')} / ${total}`;
    if (prev) prev.disabled = rail.scrollLeft <= 2;
    if (next) next.disabled = rail.scrollLeft >= max - 2;
  }

  let ticking = false;
  rail.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', update);

  const behavior = prefersReducedMotion ? 'auto' : 'smooth';
  prev?.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior }));
  next?.addEventListener('click', () => rail.scrollBy({ left: step(), behavior }));
  rail.addEventListener('keydown', (event) => {
    if (event.target !== rail) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); rail.scrollBy({ left: step(), behavior }); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); rail.scrollBy({ left: -step(), behavior }); }
  });

  update();
}

/* ---------------- Init ---------------- */
async function init() {
  try {
    const response = await fetch('data/videos.yaml', { cache: 'no-cache' });
    const data = window.jsyaml.load(await response.text());
    const entries = (data?.videos || []).map(normalizeEntry).filter(Boolean);

    renderHero(entries[0]);
    renderWorks(entries.slice(1));
  } catch (error) {
    console.error('Não foi possível carregar data/videos.yaml', error);
  }
}

init();
