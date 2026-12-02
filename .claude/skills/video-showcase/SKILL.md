---
name: video-showcase
description: Redesenha a seção Trabalhos (#trabalhos) como vitrine de vídeos — grade/carrossel com thumbnails grandes, formato vertical para Shorts, prévia no hover, categorias e modal para assistir — e dá ícones aos cards da seção Ferramentas (#ferramentas). Use quando o usuário quiser melhorar a exibição dos vídeos, o carrossel, os trabalhos, o portfólio de vídeos ou os cards de ferramentas.
---

# Video showcase

## Contexto do código

- `data/videos.yaml`: lista `videos:` de links do YouTube (watch, youtu.be, shorts, embed ou ID). Item 0 = demo reel (hero); itens 1+ = Trabalhos. **Preserve esse contrato** — o usuário edita só esse arquivo.
- `js/videos.js`: `extractYoutubeId`, `createFacade` (thumbnail → iframe ao clicar), `renderCarousel` (track + setas `#carouselPrev/#carouselNext` + `#carouselDots`).
- Atenção: há entradas de **playlist** (`playlist?list=`) que não têm ID de vídeo; hoje viram item quebrado. Filtre-as (ou trate como link "ver mais").
- A maioria dos trabalhos são **Shorts (9:16)**; o reel é 16:9.

## Trabalhos — o que implementar

1. **Formato por tipo**: detecte `/shorts/` no link e marque o item como `vertical`. Cards verticais em `aspect-ratio: 9/16`, horizontais em `16/9`.
2. **Layout**: trilho horizontal com `scroll-snap-type: x mandatory`, vários cards visíveis (desktop ~4 verticais, mobile ~1.3 para indicar que rola), setas e dots mantidos e sincronizados com o scroll; ou grade se houver poucos itens. Escolha o que ficar melhor e explique.
3. **Card**: thumbnail (`maxresdefault.jpg` com fallback `hqdefault.jpg` via `onerror`; para Shorts `oardefault.jpg`/`hq2.jpg` costumam ser verticais — teste), cantos `--radius-lg`, botão play central discreto, gradiente inferior com título/categoria, hover com `scale(1.03)` e realce em `--accent`.
4. **Metadados opcionais no YAML** sem quebrar o formato antigo: aceitar tanto string quanto objeto:
   ```yaml
   videos:
     - "https://youtu.be/ID"
     - url: "https://youtube.com/shorts/ID"
       titulo: "Campanha X"
       categoria: "Reels"
   ```
   Atualize o comentário de cabeçalho do YAML explicando os dois formatos. Se houver categorias, mostre filtros (chips) acima da lista.
5. **Modal de player**: clicar abre um `<dialog>` (nativo, com `showModal()`), iframe `youtube-nocookie.com/embed/{ID}?autoplay=1&rel=0`, proporção correta (9:16 ou 16:9), fecha com Esc, clique no backdrop e botão ✕; ao fechar, remova o iframe para parar o som; devolva o foco ao card. Exponha uma função (ex.: `openVideoModal(id, {vertical})`) para o hero reutilizar.
6. Botão "Clique aqui para ver mais" → texto melhor ("Ver todos no YouTube →") e estilo de CTA secundário.

## Ferramentas — o que implementar

- Cada `.tool-card` ganha um ícone/marca (SVG inline simples ou monograma em quadrado colorido, ex.: "Pr", "Ae", "Ps", "Me" no estilo das siglas Adobe; logos para OBS/CapCut se houver SVG livre). Sem baixar imagens de terceiros com direitos sem avisar o usuário.
- Grade com cards de mesmo tamanho, ícone + nome, hover sutil.

## Regras

- Thumbnails com `loading="lazy"` e `decoding="async"`; nada de iframe carregado antes do clique.
- Acessível: cards são `<button>` ou `<a>` com `aria-label="Assistir: {título}"`; setas com `aria-label` (já existem).
- Use tokens do `:root`. Ao terminar, rode `visual-qa`.
