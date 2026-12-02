---
name: motion-polish
description: Adiciona animações de entrada no scroll, microinterações de hover/foco e transições suaves ao portfólio, só com CSS e JS nativo e respeitando prefers-reduced-motion. Use quando o usuário pedir animações, efeitos, "mais vida", "mais dinâmico", transições ou quando o site parecer estático/sem graça.
---

# Motion polish

Sem bibliotecas (nada de GSAP/AOS): CSS + `IntersectionObserver` em `js/main.js` (módulo ES). Movimento deve parecer **edição**: cortes rápidos e precisos, sem bounce exagerado.

## Tokens

Use `--ease-out`, `--dur-fast`, `--dur-base`, `--dur-slow` do `:root` (crie se a skill `design-tokens` ainda não rodou):
```css
--ease-out: cubic-bezier(.16,1,.3,1); --dur-fast:150ms; --dur-base:300ms; --dur-slow:700ms;
```

## O que implementar

1. **Reveal no scroll**
   - Atributo `data-reveal` (variantes: `up`, `fade`, `scale`) e `data-reveal-stagger` no pai para atrasar filhos (`--i` via JS, `transition-delay: calc(var(--i) * 60ms)`).
   - Estado inicial só quando o JS roda: adicione `js` ao `<html>` e escreva `.js [data-reveal]{opacity:0; transform:…}` — sem JS, tudo fica visível.
   - Um único observer (`threshold: 0.15`, `rootMargin: '0px 0px -10% 0px'`), `unobserve` após revelar.
   - Aplicar em: títulos/subtítulos de seção, cards de ferramentas (stagger), foto e textos do "Sobre", links de contato.
2. **Microinterações**
   - Botões/links CTA: leve `translateY(-2px)` + sombra no hover, `scale(.97)` no `:active`.
   - Cards: borda/realce em `--accent` e elevação no hover; transição só de `transform`, `opacity`, `box-shadow`, `border-color`.
   - Links da navbar: sublinhado que cresce da esquerda (`scaleX` em pseudo-elemento).
   - `:focus-visible` com outline em `--accent` e offset de 3px em **todo** elemento interativo.
3. **Navegação**
   - Link ativo da navbar conforme a seção visível (IntersectionObserver nas `section[id]`).
   - Navbar some ao rolar para baixo e volta ao rolar para cima (opcional, só desktop).
4. **Carrossel** (`.carousel-track` em `js/videos.js`): transição com `--ease-out`/`--dur-base`; arraste por toque/swipe se ainda não houver.

## Regras

- Anime só `transform` e `opacity` (nada de `top/left/width/height`).
- Bloco obrigatório:
  ```css
  @media (prefers-reduced-motion: reduce){
    *,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}
    .js [data-reveal]{opacity:1;transform:none}
  }
  ```
- Nada pode ficar invisível se o observer falhar: tenha fallback que revela tudo após ~2s ou se `!('IntersectionObserver' in window)`.
- Ao terminar, rode `visual-qa` e role a página inteira para conferir que todo conteúdo aparece.
