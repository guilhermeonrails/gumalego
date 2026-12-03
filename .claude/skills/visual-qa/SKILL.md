---
name: visual-qa
description: Abre o portfólio num Chrome headless, tira screenshots das cenas em desktop e celular, testa todos os vídeos do player, confere o layout de movimento reduzido e roda o Lighthouse (performance, acessibilidade, boas práticas, SEO), corrigindo o que encontrar. Use depois de qualquer mudança visual no site, ou quando o usuário pedir para revisar, validar, testar, rodar Lighthouse ou "ver como ficou".
---

# Visual QA (automatizada)

Scripts em `scripts/` desta skill. Rode-os de um diretório de trabalho no **scratchpad** (nunca no repositório), onde as dependências ficam instaladas.

## 1. Preparar

```bash
# na raiz do projeto, em segundo plano
python3 -m http.server 5173 --bind 127.0.0.1
```

No scratchpad (uma vez por sessão):

```bash
npm init -y && npm i lighthouse@12 playwright-core@1
cp <skill>/scripts/* .
```

Usa o Google Chrome instalado (`channel: 'chrome'`); não precisa baixar navegador.

## 2. Rodar

| Script | O que faz |
|---|---|
| `node shots.mjs <prefixo>` | Screenshots em pontos do scroll de cada cena (hero, manifesto, estilo, galeria, bento, sobre, contato) em 1440×900 e 390×844; imprime alturas das seções, overflow horizontal e erros de console. |
| `node allclips.mjs` | Abre cada vídeo de Trabalhos no player pelo teclado e diz se tocou ou caiu no fallback "Assistir no YouTube" (vídeo com incorporação bloqueada). |
| `./lighthouse.sh <nome> [desktop]` | Lighthouse mobile (padrão) ou desktop; imprime as 4 notas, LCP/CLS/TBT e toda auditoria abaixo de 0.9. Relatório HTML em `lh-<nome>.report.html`. |

Também teste o layout de movimento reduzido (`reducedMotion: 'reduce'` no contexto do Playwright): sem a classe `scenes`, tudo deve aparecer empilhado e legível.

Abra os PNGs com Read. Para revisar o celular de uma vez, junte as capturas numa grade (página HTML com as imagens + screenshot).

## 3. Checklist

- **Layout**: sem overflow horizontal; nada encostando na navbar; cenas presas (hero, manifesto, estilo, galeria) avançam com o scroll e terminam no estado certo.
- **Hero**: o reel de fundo não pode mostrar controles/título/marca d'água do YouTube.
- **Tipografia**: hierarquia clara, sem palavra órfã feia em títulos.
- **Contraste**: texto ≥ 4.5:1 (grande ≥ 3:1). Texto "apagado" usa `--text-dim` só em fonte grande.
- **Mídia**: miniaturas carregam, Shorts em 9:16 (`oardefault`), reel em 16:9.
- **Player**: abre, toca, fecha com Esc e devolve o foco ao card; vídeos bloqueados mostram o fallback.
- **Lighthouse**: meta ≥ 95 em todas as categorias, mobile e desktop.
- **Console**: sem erros.

## 4. Corrigir e repetir

Liste os problemas por gravidade (quebrado > ilegível > inconsistente > detalhe), corrija com mudanças mínimas e rode de novo os scripts afetados. No máximo 3 rodadas; o que sobrar, reporte.

## 5. Relatório

Notas do Lighthouse antes/depois, o que foi corrigido, o que ficou pendente e por quê, e caminhos completos dos screenshots. Ao final, encerre o servidor local.
