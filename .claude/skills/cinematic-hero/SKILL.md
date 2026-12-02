---
name: cinematic-hero
description: Redesenha a seção hero (#hero) do portfólio como abertura de cinema — demo reel do YouTube em tela cheia no fundo (mudo, autoplay, loop), overlay em degradê, título gigante animado, letterbox e grão de filme. Use quando o usuário quiser melhorar a primeira tela, o topo do site, o demo reel ou a "primeira impressão".
---

# Cinematic hero

## Contexto do código

- HTML: `<section id="hero" class="hero">` em `index.html` com `.hero-intro` (h1 + tagline), `.hero-media` > `#hero-reel-player` e `.scroll-cue`.
- O reel é o **primeiro item** de `data/videos.yaml`. `js/videos.js` → `renderHeroReel(youtubeId)` monta um facade (thumbnail que vira iframe ao clicar).
- Não há arquivo de vídeo local: o fundo precisa ser um embed do YouTube.

## Resultado esperado

1. **Vídeo de fundo** ocupando 100svh, atrás do texto:
   - iframe `https://www.youtube-nocookie.com/embed/{ID}?autoplay=1&mute=1&loop=1&playlist={ID}&controls=0&playsinline=1&modestbranding=1&rel=0&disablekb=1`
   - Cobrir a tela mantendo 16:9: wrapper `position:absolute; inset:0; overflow:hidden`, iframe centralizado com `width:max(100vw, 177.78svh); height:max(100svh, 56.25vw); pointer-events:none`.
   - Enquanto carrega, mostrar a thumbnail `https://img.youtube.com/vi/{ID}/maxresdefault.jpg` como poster (fallback `hqdefault.jpg`).
   - Com `prefers-reduced-motion: reduce` ou `navigator.connection?.saveData`, **não** injetar o iframe; fica só o poster.
2. **Overlay**: degradê escuro de baixo para cima + vinheta radial para o título ficar legível (contraste ≥ 4.5:1).
3. **Grão de filme**: pseudo-elemento com SVG `feTurbulence` em data-URI, `opacity ~0.06`, `mix-blend-mode: overlay`, animação de `transform` em steps (desligada com reduced-motion).
4. **Letterbox** opcional: barras pretas top/bottom (~6vh) que recolhem na entrada.
5. **Tipografia**: nome em `--fs-display` (Unbounded 800–900, tracking apertado, pode quebrar em 2 linhas); "Editor de Vídeo" como rótulo em caixa alta espaçada; tagline em Inter.
6. **Entrada**: título revela por linha (clip-path ou translateY + opacity, stagger ~80ms) usando os tokens `--ease-out`/`--dur-slow`.
7. **CTA**: botão "Assistir reel completo" que abre o reel **com som** (reaproveitar o modal da skill `video-showcase` se existir; senão, abrir o iframe com `mute=0` num overlay simples). Manter o `.scroll-cue`.
8. Navbar transparente sobre o hero, ganhando fundo/blur ao rolar (classe em `js/main.js` via `scroll` + `requestAnimationFrame` ou IntersectionObserver no hero).

## Implementação

- Altere `renderHeroReel` em `js/videos.js` (não quebre `renderCarousel` nem o parsing do YAML).
- Mobile: o mesmo fundo funciona; garanta `playsinline` e teste em 375px de largura. Se o autoplay falhar, o poster é o estado final aceitável.
- Use os tokens de `design-tokens`; se ainda não existirem, use as variáveis atuais do `:root` e não invente cores soltas.

## Verificação

Rode a skill `visual-qa` no hero em 1440, 768 e 375px. Confira: texto legível sobre os frames mais claros do reel, nada de barra de rolagem horizontal, controles do YouTube invisíveis.
