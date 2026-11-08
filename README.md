# SCP Card Game

Jogo de cartas da Fundação SCP em pixel art (português), com campanha no Site-19, duelos em 5 colunas,
coleção, pacotes, inventário e álbum.

## Como gerar o jogo

Requisitos: Python 3 e Node.js.

```bash
python3 tools/build.py        # gera scp_card_game.html (arquivo único, com todas as imagens embutidas)
node tools/engine.test.js     # 76 testes das regras do combate
node tools/fuzz.js 3000 mix   # partidas aleatórias checando as regras a cada ação
```

Abra `scp_card_game.html` no navegador.

## Estrutura

| Pasta | O que tem |
|---|---|
| `src/engine.js` | Motor de combate (regras puras, sem tela). Todas as cartas e as constantes de regra (`RULES`) estão aqui. |
| `src/duel.js` | Tela do duelo, tutorial e SCP-001 |
| `src/room.js` | Salas com movimento livre (Laboratório, Engenharia, Logística) |
| `src/dlg.js` | Conversas com os NPCs |
| `src/intro.js` | Cena de abertura da história |
| `src/cards_ui.js` | Coleção, máquina de vendas, pacotes, inventário e álbum |
| `src/mapfx.js`, `src/mobile.js` | Efeitos do mapa e modo celular |
| `src/merged.src.html` | Base do jogo (menu, mapa); `tools/build.py` aplica as mudanças sobre ela |
| `src/new.css`, `src/new.html` | Estilos e telas novas |
| `assets/` | Imagens, fontes e dados usados no build |
| `tools/` | Build, testes do motor e robôs de teste com navegador (Playwright) |
| `analysis/` | Simulações de balanceamento (robô esperto `smart.js`, `pvp.js`, `cols.js`…) |

## Notas de atualização

A cada mudança no jogo, adicione uma entrada no topo de `PATCH` em `src/patchnotes.js` (versão, data, título e um resumo em itens). Ela aparece no menu inicial, em NOTAS DE ATUALIZAÇÃO, e a primeira entrada define a versão do jogo.

## Licença e créditos

O conteúdo da Fundação SCP é licenciado sob Creative Commons Attribution-ShareAlike 3.0 (CC BY-SA 3.0).
Cada carta é baseada no artigo correspondente em scp-wiki.wikidot.com; os autores devem ser creditados
(campo `CREDITS` em `src/cards_ui.js`, mostrado no álbum). Obras derivadas seguem a mesma licença.
