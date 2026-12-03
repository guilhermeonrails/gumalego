// Lê data/videos.yaml e monta: reel do hero, celular da seção Estilo, galeria de Trabalhos e o player.
// videos[0] -> Demo Reel (hero) | videos[1..] -> Trabalhos (os 4 primeiros também ilustram o "Estilo")
// Cada item pode ser só o link (string) ou um objeto { url, titulo, categoria }.
//
// Os players usam a YouTube IFrame API (domínio youtube-nocookie) para detectar vídeos que não podem
// tocar fora do YouTube. Nesses casos o site mostra a miniatura + "Assistir no YouTube" em vez de um erro.

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = Boolean(navigator.connection?.saveData);
const pageOrigin = /^https?:$/.test(location.protocol) ? location.origin : undefined;
const YT_HOST = 'https://www.youtube-nocookie.com';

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

// Shorts têm miniatura vertical em alta (1080×1920); vídeos normais usam a 16:9.
function setThumb(img, item) {
  img.addEventListener('error', () => { img.src = thumb(item.id, 'hqdefault'); }, { once: true });
  img.src = thumb(item.id, item.vertical ? 'oardefault' : 'maxresdefault');
}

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

function renderPlainIframe(container, item, title) {
  const iframe = document.createElement('iframe');
  const params = new URLSearchParams(basePlayerVars({ autoplay: 1 }));
  iframe.src = `${YT_HOST}/embed/${item.id}?${params}`;
  iframe.title = title;
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allowFullscreen = true;
  container.replaceChildren(iframe);
}

function destroyModalPlayer() {
  try { modalPlayer?.destroy(); } catch { /* ignora */ }
  modalPlayer = null;
}

export function openVideoModal(item, title = 'Vídeo') {
  if (!modal || !modalFrame || !item) return;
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
        host: YT_HOST,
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
              blocked ? 'Este vídeo só pode ser assistido direto no YouTube.' : 'Não foi possível carregar o vídeo aqui.',
            );
          },
        },
      });
    })
    .catch(() => {
      if (session !== modalSession || !modal.open) return;
      renderPlainIframe(modalFrame, item, title);
    });
}

if (modal) {
  modal.addEventListener('close', () => {
    modalSession++;
    destroyModalPlayer();
    modalFrame.replaceChildren(); // garante que o som pare
    document.body.classList.remove('modal-open');
    lastTrigger?.focus?.({ preventScroll: true });
  });
  modal.addEventListener('click', (event) => {
    if (event.target === modal) modal.close();
  });
  document.getElementById('videoModalClose')?.addEventListener('click', () => modal.close());
}

/* ---------------- Hero ---------------- */
function startHeroVideo(reel) {
  const videoWrap = document.getElementById('heroVideo');
  if (!videoWrap || prefersReducedMotion || saveData) return;

  let revealTimer = null;
  loadYouTubeApi()
    .then((YT) => {
      const host = document.createElement('div');
      videoWrap.replaceChildren(host);
      // eslint-disable-next-line no-new
      new YT.Player(host, {
        host: YT_HOST,
        videoId: reel.id,
        playerVars: basePlayerVars({
          autoplay: 1, mute: 1, loop: 1, playlist: reel.id, controls: 0, disablekb: 1, fs: 0,
        }),
        events: {
          onReady: (event) => {
            const iframe = event.target.getIframe();
            iframe.tabIndex = -1;
            iframe.title = 'Demo Reel (fundo, sem som)';
            event.target.mute();
            event.target.playVideo();
          },
          onStateChange: (event) => {
            // Só revela o vídeo quando ele está tocando há alguns segundos:
            // é o tempo de o YouTube esconder os próprios controles e o título.
            if (event.data === YT.PlayerState.PLAYING && !revealTimer) {
              revealTimer = setTimeout(() => videoWrap.classList.add('is-playing'), 3000);
            }
          },
          onError: () => {
            clearTimeout(revealTimer);
            videoWrap.classList.remove('is-playing');
            videoWrap.replaceChildren(); // fica só o poster
          },
        },
      });
    })
    .catch(() => { /* sem API: fica só o poster */ });
}

function renderHero(reel) {
  const poster = document.getElementById('heroPoster');
  const buttons = [document.getElementById('playReel'), document.getElementById('playReelEnd')];
  if (!reel) {
    buttons.forEach((b) => b?.remove());
    return;
  }

  // O HTML já traz o poster do reel atual (carrega rápido); troca se o YAML apontar outro vídeo.
  const expected = thumb(reel.id, 'maxresdefault');
  if (poster && poster.src !== expected) {
    poster.addEventListener('error', () => { poster.src = thumb(reel.id, 'hqdefault'); }, { once: true });
    poster.src = expected;
  }

  buttons.forEach((b) => b?.addEventListener('click', () => openVideoModal(reel, 'Demo Reel')));

  // O vídeo de fundo (pesado) só carrega quando a pessoa interage com a página.
  const events = ['scroll', 'pointermove', 'touchstart', 'keydown'];
  const start = () => {
    events.forEach((e) => window.removeEventListener(e, start));
    startHeroVideo(reel);
  };
  events.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));
}

/* ---------------- Estilo: celular ---------------- */
function renderPhone(items) {
  const screen = document.getElementById('phoneScreen');
  const phone = document.getElementById('phone');
  const play = document.getElementById('phonePlay');
  const chapters = document.querySelectorAll('.chapter');
  if (!screen || !phone) return;

  if (items.length === 0) {
    play?.remove();
    return;
  }

  const count = Math.max(1, chapters.length);
  const examples = Array.from({ length: count }, (_, i) => items[i % items.length]);

  examples.forEach((item, i) => {
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    img.loading = 'lazy';
    img.dataset.index = String(i);
    if (i === Number(phone.dataset.active || 0)) img.classList.add('is-active');
    setThumb(img, item);
    screen.appendChild(img);
  });

  play?.addEventListener('click', () => {
    const index = Number(phone.dataset.active || 0);
    const chapterName = chapters[index]?.querySelector('.chapter-title')?.textContent.replace(/\s+/g, ' ').trim();
    openVideoModal(examples[index], chapterName ? `Exemplo: ${chapterName}` : 'Exemplo');
  });
}

/* ---------------- Trabalhos: galeria ---------------- */
function createWorkItem(item, index) {
  const number = String(index + 1).padStart(2, '0');
  const title = item.titulo || `Clip ${number}`;

  const li = document.createElement('li');
  const card = document.createElement('button');
  card.type = 'button';
  card.className = `work-card${item.vertical ? '' : ' is-wide'}`;
  card.setAttribute('aria-label', `Assistir: ${title}`);

  const img = document.createElement('img');
  img.className = 'work-thumb';
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  setThumb(img, item);

  card.innerHTML = `
    <span class="work-num" aria-hidden="true">${number}</span>
    <span class="work-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>
    <span class="work-info"><span class="work-title"></span>${item.categoria ? '<span class="work-tag"></span>' : ''}</span>
  `;
  card.prepend(img);
  card.querySelector('.work-title').textContent = title;
  if (item.categoria) card.querySelector('.work-tag').textContent = item.categoria;
  card.addEventListener('click', () => openVideoModal(item, title));

  li.appendChild(card);
  return li;
}

function renderGallery(items) {
  const track = document.getElementById('galleryTrack');
  if (!track) return;

  items.forEach((item, i) => track.appendChild(createWorkItem(item, i)));

  const more = document.createElement('li');
  more.innerHTML = `
    <a class="more-card" href="https://www.youtube.com/@GuMalego" target="_blank" rel="noopener">
      <strong>Tem muito mais no canal.</strong>
      <span class="link-arrow">Ver no YouTube <span aria-hidden="true">→</span></span>
    </a>`;
  track.appendChild(more);
}

/* ---------------- Init ---------------- */
async function init() {
  let entries = [];
  try {
    const response = await fetch('data/videos.yaml', { cache: 'no-cache' });
    const data = window.jsyaml.load(await response.text());
    entries = (data?.videos || []).map(normalizeEntry).filter(Boolean);
  } catch (error) {
    console.error('Não foi possível carregar data/videos.yaml', error);
  }

  renderHero(entries[0]);
  renderPhone(entries.slice(1));
  renderGallery(entries.slice(1));
  document.dispatchEvent(new CustomEvent('videos:ready'));
}

init();
