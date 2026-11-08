# SCP Card Game

Jogo de cartas da Fundação SCP em pixel art (português), com campanha no Site-19, duelos em rodadas (estilo Gwent) com 5 colunas,
coleção, pacotes, inventário e álbum.

## Como gerar o jogo

Requisitos: Python 3 e Node.js.

```bash
python3 tools/build.py        # gera scp_card_game.html (arquivo único, com todas as imagens embutidas)
node tools/engine.test.js     # 98 testes das regras do combate (modo clássico)
node analysis/rounds.js 2000  # simula duelos no modo rodadas (o do jogo) e mostra o equilíbrio
node analysis/rounds_vs.js    # IA contra estratégias simples de jogador
node analysis/rounds_cards.js # força dos baralhos e de cada carta
node tools/fuzz.js 3000 mix   # partidas aleatórias checando as regras a cada ação
```

Abra `scp_card_game.html` no navegador.

## Regras do duelo (modo rodadas)

- Melhor de 3 rodadas. Cada um joga **uma carta por vez** ou **passa**; quem passa não joga mais naquela rodada.
- Quando os dois passam, vence a rodada quem tiver mais **PODER** (a soma da Vida das suas cartas na mesa). A mesa é limpa e a próxima rodada começa com quem venceu.
- Carta que entra numa coluna com inimigo à frente faz um **choque**: as duas se batem com o Ataque, ao mesmo tempo. Não existe dano direto.
- **PC** é a reserva do duelo inteiro: 14 na 1ª rodada (+1 para quem começa), +8 na 2ª e +6 na 3ª; o que sobra continua.
- A mão também vale o duelo todo: 10 cartas no início (com troca de até 2), +2 na 2ª rodada e +1 na 3ª.
- **RR** (risco) vale para o duelo todo; ao chegar a 10, a carta Keter foge da mesa e o RR volta a 5.
- As constantes ficam em `RROUND` e a IA em `AIR`/`aiChooseR`, em `src/engine.js`. O modo clássico continua no motor para os testes.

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
