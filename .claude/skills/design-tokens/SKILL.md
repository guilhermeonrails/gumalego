---
name: design-tokens
description: Cria e aplica o sistema visual do portfólio (paleta, tipografia, espaçamento, raios, sombras) como variáveis CSS em css/style.css. Use quando o usuário pedir para deixar o site mais bonito/profissional/coeso, trocar cores ou fontes, padronizar o visual, ou antes de qualquer redesign de seção.
---

# Design tokens — sistema visual do portfólio

Site estático (HTML/CSS/JS puro, sem build). Todo o estilo está em `css/style.css`; o `:root` já tem variáveis (`--bg`, `--accent`, `--font-heading`…). O objetivo é transformar isso num sistema completo e fazer **todo** o CSS consumir só tokens.

## Direção visual

Portfólio de editor de vídeo → estética **cinematográfica**: fundo quase preto, texto creme/branco suave, **uma** cor de destaque forte usada com parcimônia (CTA, hover, detalhes). Evite o look genérico "SaaS azul + roxo com glow".

Proponha 2–3 paletas ao usuário antes de aplicar (mostre os hex), por exemplo:
- **Âmbar de cinema**: bg `#0a0a0a`, superfície `#141414`, texto `#f5f1e8`, muted `#8a8578`, accent `#ff9f1c`
- **Vermelho REC**: bg `#0b0b0c`, texto `#f2f2f2`, accent `#ff3b30`
- **Verde-lima editorial**: bg `#0c0d0b`, texto `#eef0e8`, accent `#c6ff3d`

## Tokens a definir no `:root`

```css
/* Cor */
--bg, --surface, --surface-2, --border,
--text, --text-muted, --accent, --accent-contrast (texto sobre accent)
/* Tipografia — Unbounded (títulos) + Inter (corpo) já carregadas */
--fs-xs .. --fs-display  /* escala com clamp(), razão ~1.25; display ≥ clamp(3rem, 9vw, 8rem) */
--lh-tight: 1.05; --lh-body: 1.6; --tracking-tight: -0.03em; --tracking-wide: 0.12em
/* Espaço — escala de 4px */
--space-1 (0.25rem) .. --space-10 (8rem); --section-pad
/* Forma */
--radius-sm, --radius-md, --radius-lg, --radius-pill
--shadow-sm, --shadow-lg (sombras escuras e difusas, não glow colorido)
/* Movimento (usado pela skill motion-polish) */
--ease-out: cubic-bezier(.16,1,.3,1); --dur-fast: 150ms; --dur-base: 300ms; --dur-slow: 700ms
```

## Passos

1. Leia `css/style.css` inteiro e liste todo valor solto (hex, rgba, px de fonte/espaço, raios, sombras).
2. Escreva os tokens no `:root` (substitua as variáveis antigas; mantenha aliases só se algo depender delas).
3. Troque cada valor solto pelo token correspondente. No fim, `grep -nE '#[0-9a-fA-F]{3,8}|rgba?\(' css/style.css` só deve achar ocorrências dentro do `:root`.
4. Hierarquia tipográfica: títulos de seção em Unbounded com `--tracking-tight`; rótulos pequenos (ex.: "Demo Reel", títulos de grupo) em caixa alta com `--tracking-wide` e `--text-muted`.
5. Contraste: texto normal ≥ 4.5:1, texto grande ≥ 3:1 sobre o fundo. Verifique `--text-muted` e o texto sobre `--accent`.
6. Remova a alternância de fundo `.section:nth-of-type(even)` se ela "quebrar" o site em faixas; prefira separação por espaço ou uma borda sutil.

## Regras

- Não altere estrutura do HTML nem o JS; esta skill é só de CSS.
- Accent em no máximo ~10% da tela.
- Ao terminar, rode a skill `visual-qa` para conferir o resultado.
