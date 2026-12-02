---
name: visual-qa
description: Abre o portfólio num navegador, tira screenshots em desktop/tablet/mobile, revisa problemas visuais (layout quebrado, overflow, contraste, alinhamento, hierarquia, estados de hover/foco) e corrige. Use depois de qualquer mudança visual no site, ou quando o usuário pedir para revisar, conferir, testar ou "ver como ficou" o visual.
---

# Visual QA

## 1. Servir o site

O site carrega `data/videos.yaml` via `fetch`, então **não** funciona por `file://`. Suba um servidor estático na raiz do projeto em segundo plano:

```bash
python3 -m http.server 5173
```

URL: `http://localhost:5173/`.

## 2. Capturar

Use a ferramenta de navegador disponível na sessão, nesta ordem de preferência: navegador embutido do app (`mcp__Claude_Browser__*`, leia a skill `anthropic-skills:built-in-browser`), Claude in Chrome (`mcp__claude-in-chrome__*`, leia `anthropic-skills:chrome-browser`), ou `mcp__rea__capture_web_screenshot`. Sem nenhuma delas, use Playwright via `npx playwright screenshot --viewport-size=W,H --full-page URL arquivo.png` e abra os PNGs com Read.

Salve no scratchpad da sessão, nunca no repositório.

Larguras: **1440×900**, **768×1024**, **375×812**. Para cada uma: página inteira + cada seção (`#hero`, `#trabalhos`, `#ferramentas`, `#sobre`, `#contato`, footer). Antes de capturar, role até o fim e volte (para disparar animações de reveal) e espere as thumbnails carregarem.

## 3. Checklist

Para cada screenshot, avalie e anote problemas com seção + largura:

- **Layout**: overflow horizontal (`document.documentElement.scrollWidth > innerWidth`), elementos cortados, sobrepostos ou desalinhados, espaçamentos inconsistentes entre seções.
- **Tipografia**: hierarquia clara (h1 > h2 > corpo), sem quebras feias (palavra órfã no título, hifenização estranha), comprimento de linha ≤ ~75 caracteres.
- **Contraste**: texto ≥ 4.5:1 (grande ≥ 3:1), em especial texto sobre o vídeo do hero e `--text-muted`.
- **Mídia**: thumbnails carregaram, proporções certas (Shorts 9:16, reel 16:9), sem tarjas pretas indesejadas, foto do "Sobre" sem distorção.
- **Interação**: hover e `:focus-visible` visíveis (teste com Tab), menu mobile abre/fecha, carrossel navega, modal abre/fecha e para o som.
- **Consistência**: só cores/raios/sombras do sistema de tokens; accent usado com moderação.
- **Console**: sem erros de JS ou 404.

## 4. Corrigir e repetir

1. Liste os problemas por gravidade (quebrado > ilegível > inconsistente > detalhe).
2. Corrija em `css/style.css` / `js/*.js` / `index.html` com mudanças mínimas.
3. Capture de novo as larguras afetadas e confirme. No máximo 3 rodadas; o que sobrar, reporte ao usuário.

## 5. Relatório

Resumo curto para o usuário: o que foi corrigido, o que ficou pendente e por quê, e os caminhos completos dos screenshots finais. Ao final, encerre o servidor local.
