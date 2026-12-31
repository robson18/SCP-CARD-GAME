/* ====================== NOTAS DE ATUALIZAÇÃO (menu inicial) ======================
   Atualizar a cada mudança: a primeira entrada é a versão atual do jogo. */
const PATCH=[
 {v:'0.40',d:'31/12/2026',t:'Site-19 mais vivo e mais fluido',i:[
  'Logística refeita: a sala ganhou cores, luz quente e brilho da máquina de vendas. Agora tem gente trabalhando: um com o carrinho, um andando, um conferindo a prateleira e um no computador.',
  'Mapa: guardas patrulham as ruas e um helicóptero da Fundação chega, pousa no heliponto e vai embora.',
  'Nuvens e névoa do mapa redesenhadas, com volume, luz da lua e movimento contínuo.',
  'Pessoas e SCPs das salas se mexem a 60 quadros por segundo (eram 30) e com menos esforço do aparelho.',
  'O agente arranca e acelera com suavidade, e a câmera das salas acompanha igual em qualquer tela.',
  'Trocar de cena está cerca de 40% mais rápido, com uma leve aproximação de câmera.',
  'Em aparelhos fracos, o jogo percebe a lentidão e simplifica o cenário para o personagem continuar liso.']},
 {v:'0.39',d:'31/12/2026',t:'A campanha começou de verdade',i:[
  'Os 6 duelos da campanha são jogáveis: Recreação, Safe, Engenharia, Pesquisa, Euclid e Keter. Vencer marca o setor como concluído e libera os próximos.',
  'Três oponentes novos, de identidade expurgada: o Zelador, o Chefe de Segurança e o Diretor do Site.',
  'Recompensas: a primeira vitória contra cada oponente dá 120 créditos e 2 cartas do baralho dele, à sua escolha. Revanches e derrotas também dão créditos.',
  'Os pacotes da Logística agora custam 50 créditos (você começa com 100). As missões do inventário pagam créditos.',
  'Oponentes mais espertos: a partir da Engenharia, eles testam cada jogada antes de decidir. E nenhum deixa mais de atacar por medo de uma carta forte.',
  'Ao mirar um ataque, você vê o dano que cada carta vai levar e quem será destruído.',
  'Números de ataque e vida bem maiores nas cartas em jogo, e o painel do duelo mostra o rosto e o nome do oponente.',
  'Tela de resultado com turnos, dano, cartas destruídas e revanche direta.',
  'Celular em pé: a mesa e a sua barra ficaram juntas e as cartas da mão cresceram.',
  'O mapa destaca o próximo setor e marca os vencidos. Corrigido: em telas menores, a imagem do jogo podia ficar deslocada para o canto.']},
 {v:'0.38',d:'11/11/2026',t:'Laboratório vivo e pesquisadora nova',i:[
  'A sala da Pesquisa ganhou a arte nova, em alta resolução.',
  'A pesquisadora foi recriada por código em camadas (cabeça, corpo e mãos): ela respira, pisca, balança o coque, digita em rajadas no teclado e de vez em quando para para olhar o monitor. Quando você chega perto, ela larga o teclado e olha para você.',
  'Cada tecla pulsa o brilho do monitor dela.',
  'Ambiente vivo: as folhas da planta balançam, sobe fumaça do café, o monitor do fundo mostra um eletro, a ventilação solta vapor, os frascos da bancada borbulham e a lâmpada da bancada pisca.']},
 {v:'0.37.4',d:'10/11/2026',t:'Animações orgânicas na Engenharia e na Administração',i:[
  'Os funcionários da Engenharia e da Administração agora usam a mesma animação do Setor Safe: respiram pelo peito e quem digita mexe os braços, em vez de a imagem inteira tremer ou deslizar.']},
 {v:'0.37.3',d:'10/11/2026',t:'Animações orgânicas no Setor Safe',i:[
  'Os personagens e SCPs do Setor Safe (sala e mesa) deixaram de ser esticados e encolhidos: agora são redesenhados linha a linha, com ondas suaves.',
  'O SCP-999 ondula como gelatina, os SCP-131 balançam a ponta, o gato respira pelo meio do corpo, as pessoas respiram pelo peito e quem digita mexe só os braços.']},
 {v:'0.37.2',d:'10/11/2026',t:'Mesas e animações corrigidas',i:[
  'Os baralhos na mesa não deslizam mais para baixo a cada compra: era isso que deixava um recorte torto por cima do cenário (no Setor Safe parecia um personagem sobreposto). Agora ficam parados e só o contador muda; vazio, o baralho escurece.',
  'Com os baralhos fixos, somem os remendos borrados que apareciam atrás deles nas mesas da Pesquisa, Engenharia e Administração.',
  'Ao jogar uma carta, ela não some mais por um instante antes de aparecer na mesa: desliza direto da mão até o espaço.',
  'A carta comprada agora sai do seu baralho, à direita, e entra na mão.',
  'No Setor Safe, a barra de RR do oponente saiu de cima da placa SITE-19.']},
 {v:'0.37.1',d:'09/11/2026',t:'Mesa da Pesquisa de volta',i:[
  'A mesa teste da Pesquisa saiu: voltou a mesa anterior, com a pesquisadora animada.']},
 {v:'0.36.2',d:'09/11/2026',t:'Aviso ao encerrar o turno',i:[
  'Ao encerrar o turno com cartas que ainda podem atacar, aparece um aviso com os nomes delas (e elas piscam na mesa): volte e ataque ou encerre mesmo assim.']},
 {v:'0.36.1',d:'09/11/2026',t:'Ataque sem revide',i:[
  'A carta atacada não revida mais: só quem ataca causa dano.',
  'Uma carta só pode atacar os PV do oponente quando a coluna à frente dela está vazia; com uma carta na frente, ataque a carta primeiro.']},
 {v:'0.36',d:'09/11/2026',t:'Ataque escolhido e Keter únicas',i:[
  'O combate não é mais automático: no seu turno, arraste da sua carta até o alvo (uma carta inimiga ou os PV do oponente) para atacar, com uma seta de mira. Também dá para clicar na carta e depois no alvo.',
  'Cada carta ataca uma vez por turno (as recém-jogadas, com Zz, só no turno seguinte), e quem é atacado revida com o próprio Ataque.',
  'Os PV agora começam em 30, para dar tempo de chegar às cartas mais caras.',
  'Novas cartas Keter com habilidades únicas (7 a 10 PC): SCP-1440 (Maldição dos Três Irmãos), SCP-1178 (Alerta Nuclear), SCP-1155 (Atração do Grafite) e SCP-3812 (Colapso de Realidade).',
  'SCP-106 com arte nova e a Dimensão de Bolso: escolha qualquer carta em campo para mandar ao Bolso por 2 turnos.']},
 {v:'0.35',d:'08/11/2026',t:'PC até 10',i:[
  'O limite de PC subiu de 5 para 10: começa em 2 e ganha 1 por turno até chegar a 10.',
  'Os custos das cartas agora vão de 1 a 8, em vez de quase todos 2, 3 ou 5.',
  'Cartas caras ficaram mais fortes: SCP-682 e SCP-096 custam 8 PC, SCP-106 e SCP-060 custam 7.',
  'Cartas baratas para o começo da partida: SCP-008 e SCP-158 custam 1 PC.',
  'Atributos reajustados e testados em milhares de partidas simuladas.']},
 {v:'0.34.1',d:'08/11/2026',t:'Movimento sem travar',i:[
  'O mapa do Site-19 rodava a uns 15 quadros por segundo por causa da sombra das nuvens; agora roda liso (cerca de 4× mais rápido), sem mudar o visual.',
  'O agente não engancha mais em quinas de móveis, paredes e cantos de corredor: quando bate, desliza pela borda e contorna a quina sozinho, em todas as salas e no mapa.',
  'No mapa, as ruas ficaram um pouco mais largas para andar livremente.']},
 {v:'0.34',d:'08/11/2026',t:'Setor Safe',i:[
  'Novo setor no mapa: o Setor Safe, com as celas do SCP-131, SCP-999, SCP-030 e SCP-529, cientistas trabalhando e seguranças.',
  'O Dr. Vieira, chefe do setor, conversa com você e desafia para um duelo com um baralho cheio de cartas Safe (curam, protegem e seguram as colunas).',
  'Os dois seguranças da porta de cima barram a passagem quando você chega perto: só entra com credencial.',
  'Sala viva: o 999 balança, os 131 pulam, o gato respira, cientistas leem e digitam, seguranças respiram, luzes verdes piscam, brilho nos vidros das celas e poeira no ar.',
  'Mesa de duelo do Setor Safe com o Dr. Vieira animado como os outros oponentes (respira, pisca, joga cartas do leque e reage), café com fumaça, luminária, 999 e 131 se mexendo nas janelas.',
  'Artes em alta resolução: a sala, a conversa e a mesa do Setor Safe, e também as mesas e os oponentes animados da Pesquisa, da Engenharia e da Administração, agora em 2×, sem borrado.']},
 {v:'0.33',d:'08/11/2026',t:'Duelo clássico de volta',i:[
  'O duelo em rodadas (estilo Gwent) saiu: voltaram os pontos de vida, o PC por turno, o ataque automático pelas colunas e o botão ENCERRAR TURNO.',
  'As cartas voltaram aos valores de antes, e o tutorial da pesquisadora voltou ao original.',
  'Continuam as mesas novas, os oponentes animados, a mão em leque e o arrastar para jogar.',
  'Corrigido: o SCP-049 pedia dois alvos ao ser jogado, embora não tenha mais a Pestilência.']},
 {v:'0.31',d:'08/11/2026',t:'Administração nova e duelo mais fluido',i:[
  'A mesa da Administração ganhou a arte nova: escritório com o estandarte do setor, janela para a sala dos funcionários, mapa-múndi no monitor, globo, luminária e arquivos.',
  'A Rebeca agora fica sentada do outro lado da mesa com as cartas em leque, animada como a pesquisadora e o engenheiro: respira, pisca, olha o tabuleiro, puxa a carta e reage ao duelo.',
  'Mesa viva na Administração: fumaça no café, arandelas e luminária que tremulam, poeira na luz, pontos piscando no mapa, telas acesas na sala ao lado e um brilho no globo.',
  'Sua mão agora fica em leque e as cartas flutuam de leve; a carta sob o mouse sobe, inclina na direção do cursor e as vizinhas abrem espaço.',
  'No computador, dá para arrastar a carta até a mesa: ela segue o mouse com inércia, inclina com o movimento e, ao soltar, desliza dali até o espaço.',
  'As cartas pousam na mesa com um leve amassado e um anel de impacto; as cartas da mesa sobem um pouco ao passar o mouse.',
  'Faixas de turno com entrada e saída, botões que afundam ao clicar e menos espera entre as jogadas do oponente.']},
 {v:'0.30',d:'07/11/2026',t:'Engenharia com a arte nova',i:[
  'A mesa da Engenharia agora usa a arte nova: oficina com a placa SETOR DE ENGENHARIA, galpão com o robô na janela, ferramentas na parede, luminária, capacete, maleta e multímetro.',
  'O engenheiro foi recortado da arte nova e agora segura as cartas em leque, como a pesquisadora.',
  'As animações dele ficaram iguais às da pesquisadora: respira, pisca, olha o tabuleiro, puxa a carta do leque e a carta voa até a mesa; a compra entra atrás do leque.',
  'Mesa viva: fumaça no café, luminária acesa que às vezes falha, monitores com varredura, sirene vermelha piscando, luzes do teto, brasas subindo no galpão e faíscas de solda de vez em quando.',
  'Os baralhos da mesa usam a arte nova e continuam diminuindo a cada compra.']},
 {v:'0.29',d:'07/11/2026',t:'Mesa nova da Engenharia',i:[
  'O duelo da Engenharia ganhou a mesa nova, no mesmo formato da Pesquisa, com cara de oficina: parede com a placa SETOR DE ENGENHARIA e o robô na janela, gaveteiro de aço, manual da Engenharia, capacete, caixa de ferramentas, carretel de cobre, chave de fenda, planta azul e engrenagens.',
  'O engenheiro agora fica sentado do outro lado da mesa, de braços cruzados, com a arte nítida da conversa.',
  'Ele respira, pisca (os dois olhos, inclusive o da cicatriz) e de vez em quando olha para o tabuleiro.',
  'As cartas da mão dele ficam viradas em leque na mesa, na frente dele, e a quantidade acompanha a mão de verdade.',
  'Para jogar, ele se inclina, uma carta sobe do leque e voa até o espaço; quando compra, a carta sai do baralho e pousa no leque.',
  'Reage como a pesquisadora: pensa na vez dele, se assusta com cartas caras, desconfia da Contenção de Emergência, fica bravo quando perde uma carta, satisfeito quando destrói uma sua e comemora ou lamenta no fim.']},
 {v:'0.28',d:'07/11/2026',t:'Pesquisadora animada de novo',i:[
  'A pesquisadora voltou para a mesa da Pesquisa, agora com a arte original nítida: nada de quadros borrados ou tremendo.',
  'Ela respira com calma (os ombros sobem e descem e os braços ficam apoiados na mesa), pisca e de vez em quando olha para o tabuleiro.',
  'Para jogar, ela olha o espaço escolhido, se inclina, puxa uma carta do leque e a carta voa até a mesa e vira ao tocar o tapete.',
  'Quando compra, a carta sai do baralho dela e entra atrás do leque.',
  'Reações com o rosto e balões: pensa durante a jogada dela, se assusta com cartas caras, desconfia da Contenção de Emergência, fica brava quando perde uma carta, fecha os olhos satisfeita quando destrói uma sua, comemora ou lamenta no fim.',
  'Com o celular em pé, ela aparece sentada acima da mesa.']},
 {v:'0.27.2',d:'07/11/2026',t:'Mesa da Pesquisa',i:[
  'A pesquisadora saiu da mesa do duelo; a sala ao fundo fica vazia.']},
 {v:'0.27.1',d:'07/11/2026',t:'Mesa da Pesquisa corrigida',i:[
  'A pesquisadora agora aparece nítida: as animações foram refeitas em alta resolução.',
  'As cartas em jogo ficam deitadas no mesmo ângulo da mesa, acompanhando a perspectiva do tapete.',
  'Os espaços da mesa agora têm exatamente o tamanho das cartas.']},
 {v:'0.27',d:'07/11/2026',t:'Mesa nova da Pesquisa',i:[
  'Novo campo de batalha na Pesquisa, com a pesquisadora sentada do outro lado da mesa.',
  'Ela respira, pisca, olha para o tabuleiro e pensa durante a jogada dela.',
  'Quando ela joga uma carta, a animação dela acompanha: a mão desce até a mesa e a carta aparece no espaço.',
  'Reage ao duelo: fica irritada quando perde uma carta, satisfeita quando destrói uma sua, surpresa com cartas caras e comemora ou lamenta no fim.',
  'Os baralhos aparecem na mesa e diminuem a cada carta comprada, com a contagem em cima.',
  'Mesa viva: vapor do café, monitor ligado, luminária acesa, luzes da janela e do alarme, bolhas nos tubos.',
  'Saiu o losango com o 0 no canto.']},
 {v:'0.26.1',d:'06/11/2026',t:'Correções',i:[
  'O vídeo da libertação do SCP-001 agora roda também no aplicativo de Windows e no Android (versão WebM, com MP4 de reserva).',
  'Passar o mouse pelas cartas da mão ficou fluido: a carta sobe suave e não treme mais quando o cursor está perto da borda de baixo.']},
 {v:'0.26',d:'06/11/2026',t:'SCP-001 novo e artes em alta resolução',i:[
  'Nova arte da carta SCP-001, O Primeiro.',
  'A libertação do SCP-001 agora é um vídeo, a 24 quadros por segundo com os quadros em dupla, com cara de animação desenhada.',
  'Todas as artes passaram por aumento de resolução: salas, mapa, mesas, conversas, menu e cartas estão mais nítidos.',
  'O custo em PC das cartas fica sempre azul; sem PC suficiente, a carta só fica escurecida.',
  'Engenharia: o funcionário que caminha e o que empurra o carrinho agora andam pelo setor (com os sprites da própria sala).']},
 {v:'0.25.1',d:'05/11/2026',t:'Mapa no celular',i:[
  'Com o celular em pé, o mapa agora acompanha o agente para os lados (antes ficava parado no centro).',
  'Minimapa no canto de cima, com o ponto do agente e um quadro mostrando a parte do mapa que está na tela.']},
 {v:'0.25',d:'05/11/2026',t:'Celular em pé',i:[
  'O jogo agora funciona com o celular em pé: a tela se rearruma sozinha quando você gira o aparelho.',
  'Duelo em pé, no estilo dos jogos de cartas de celular: retrato do oponente no topo, mesa no meio, sua mão grande embaixo e botões ENCERRAR TURNO e EMERGÊNCIA largos.',
  'Mapa e salas em pé: a cena ocupa a tela toda e a câmera acompanha o agente para os lados.',
  'Conversas em pé: personagem ao fundo e caixa de texto larga embaixo.',
  'O aplicativo Android gira junto com o celular (em pé ou deitado).',
  'Inventário, loja e álbum ainda aparecem no formato deitado, encaixados na largura.']},
 {v:'0.24',d:'05/11/2026',t:'Versão mobile e aplicativo Android',i:[
  'Novo botão VERSÃO MOBILE no menu inicial; em celular e tablet ela já liga sozinha na primeira vez.',
  'Duelo no celular: arraste a carta da mão até um espaço livre para jogar, ou toque na carta para ver ela grande.',
  'Controles na tela com nomes (AÇÃO, ITENS, MENU); o botão AÇÃO brilha quando há algo para interagir.',
  'Vibração curta nos golpes e nos danos, tela cheia na horizontal e avisos de teclado escondidos.',
  'Aplicativo Android (SCP_Card_Game_Android.apk) na aba Releases do GitHub, em tela cheia e sempre na horizontal.']},
 {v:'0.23',d:'05/11/2026',t:'Duelo mais fluido e mesa viva',i:[
  'As cartas deslizam da mão até a mesa e reorganizam a mão suavemente, sem sumir e reaparecer.',
  'Cartas compradas chegam voando do baralho; cartas inimigas descem na mesa.',
  'Ataques com preparo, investida e volta; o alvo pisca e é empurrado, com faíscas no impacto.',
  'Números de dano, faixas de turno, tremor e destruição com movimento suave.',
  'Mesa com vida: luminária acesa que às vezes falha, monitor com varredura, sirene vermelha girando, luzes do painel piscando, vapor das canecas, poeira na luz e bolhas nos tubos de ensaio.',
  'Os efeitos da mesa seguem a opção Efeitos das configurações.']},
 {v:'0.22.1',d:'05/11/2026',t:'Correção da respiração',i:[
  'A respiração não abre mais uma linha cortando o agente no meio do corpo.']},
 {v:'0.22',d:'05/11/2026',t:'Agente com vida',i:[
  'O agente pisca os olhos de vez em quando (às vezes duas vezes seguidas), parado ou andando.',
  'Respiração parado em todas as direções: o peito sobe e desce devagar.',
  'Passo completo de frente e de costas, com as duas pernas alternando, e o corpo sobe e desce no ritmo dos passos.',
  'Correndo de lado, o corpo inclina para a frente; a arrancada ficou mais curta e emenda direto na corrida.',
  'Ciclos com 16 quadros, acompanhando a distância andada, sem pé patinando.']},
 {v:'0.21',d:'05/11/2026',t:'Agente novo',i:[
  'Sprite novo do agente em todas as direções: parado e andando de frente, de costas e de lado.',
  'Recorte limpo: sem fundo quadriculado, sem borda clara e sem frestas entre as pernas.',
  'Quadros alinhados pelo corpo e pelos pés, sem o boneco tremer ou escorregar ao andar.']},
 {v:'0.20',d:'05/11/2026',t:'Agente em tamanho real',i:[
  'O agente ficou maior e proporcional em todas as salas: Pesquisa, Engenharia, Logística e Administração (o minimapa não mudou).',
  'Os passos acompanham o novo tamanho, sem pé patinando.',
  'Administração: saíram os funcionários em pé; os sentados agora só se ajeitam de leve na cadeira, de vez em quando.',
  'Administração: a Rebeca só é clicável pelo balão, sem a moldura amarela no rosto.',
  'Engenharia: saíram os funcionários que andavam pela fábrica.']},
 {v:'0.19',d:'05/11/2026',t:'Fonte nova',i:[
  'Nova fonte em todo o jogo: Chakra Petch nos textos (moderna, de painel técnico, com negrito de verdade) e Saira Stencil nos títulos, com cara de etiqueta de contenção.',
  'Letras nítidas em qualquer tamanho de tela.',
  'Fontes de The Chakra Petch Project e The Saira Stencil Project, licença SIL OFL 1.1.']},
 {v:'0.18',d:'05/11/2026',t:'Texto nítido e Keter especiais',i:[
  'Textos mais nítidos em todo o jogo: sem negrito borrado na fonte e filtro CRT mais leve, sem riscar as letras.',
  'As cartas Keter voltaram a ter a habilidade especial original, com o ícone antigo, mais uma palavra-chave Keter.',
  'SCP-106: Corrosão Dimensional (manda um inimigo para o Bolso) + Execução.',
  'SCP-060: Chamas Persistentes (ao atacar, fere todas as outras cartas inimigas) + Fúria.',
  'A Ruptura saiu do texto da carta e aparece na explicação ao passar o mouse.']},
 {v:'0.17.1',d:'05/11/2026',t:'Texto das habilidades',i:[
  'Cada carta agora mostra o nome da habilidade com um resumo do que ela faz, já com os valores daquela carta.',
  'Saíram os ícones ao lado das habilidades e o número depois do nome (o valor aparece no resumo).',
  'Nenhum texto usa mais "X": todas as descrições mostram o número real.',
  'Nas cartas pequenas da mesa e da mão aparece só o nome; passe o mouse para ler o resumo.']},
 {v:'0.17',d:'05/11/2026',t:'Habilidades por classe',i:[
  'Todas as habilidades foram refeitas. Cada classe tem 4 palavras-chave, e a classe de cada carta segue a cor da borda.',
  'Safe (verde): Regeneração, Proteção, Cura e Reforço.',
  'Euclid (cinza): Veneno, Enfraquecer, Drenar e Silenciar.',
  'Keter (vermelho): Fúria, Devastar, Retaliação e Execução.',
  'Custos e atributos de todas as cartas reajustados com milhares de partidas simuladas.',
  'Quem joga em segundo agora também começa com 1 carta a mais na mão.',
  'Novos marcadores no duelo: ☠ para Veneno e − para Ataque enfraquecido.']},
 {v:'0.16.1',d:'04/11/2026',t:'Fonte nova',i:[
  'Nova fonte em todo o jogo: Jersey 15 nos textos e Jersey 10 nos títulos, mais original e fácil de ler.',
  'Fontes de The Soft Type Project, licença SIL OFL 1.1.']},
 {v:'0.16',d:'04/11/2026',t:'Palavras-chave nas cartas',i:[
  'As habilidades das cartas viraram palavras-chave fixas, como em Hearthstone e Gwent: Ao entrar, Abate, Início do turno, Silenciar, Banir, Invocar, Imortal, Blindado, Fúria e outras.',
  'O texto de cada carta agora é curto e mostra só as palavras-chave; nas cartas pequenas da mesa aparece a versão resumida.',
  'Ao ver uma carta inteira, cada palavra-chave vem com a explicação logo abaixo.',
  'A Ruptura de cada carta Keter aparece no texto da carta (Ruptura X = dano ao dono).',
  'As regras não mudaram: as cartas fazem exatamente o mesmo que antes.']},
 {v:'0.15',d:'04/11/2026',t:'Sistema de save',i:[
  'Três espaços de save: ao clicar em JOGAR, escolha continuar um jogo ou começar um novo em outro espaço.',
  'O jogo salva sozinho a cada mudança e a cada 20 segundos; um aviso aparece no canto da tela.',
  'O save guarda o setor onde você estava, o tempo de jogo, a coleção, o deck, os bônus e o progresso da campanha.',
  'Botão SALVAR AGORA na pausa do mapa.',
  'Exportar e importar o save em arquivo, para backup ou para levar a outro computador.',
  'Configurações (volume, CRT, efeitos, modo celular) valem para todos os espaços.',
  'O progresso que você já tinha foi colocado no Espaço 1.']},
 {v:'0.14.1',d:'04/11/2026',t:'Administração e notas de atualização',i:[
  'Os funcionários originais da Administração voltaram para os seus lugares, agora com um leve movimento.',
  'Nova aba NOTAS DE ATUALIZAÇÃO no menu inicial, com o resumo de cada versão.']},
 {v:'0.14',d:'04/11/2026',t:'Movimento mais fluido',i:[
  'Animação do agente mais fluida: o corpo não escorrega mais entre os quadros e os pés ficam sempre no chão.',
  'O passo acompanha a distância andada: sem pé patinando nas paredes e sem reiniciar ao virar.',
  'A arrancada emenda na corrida sem pulo.',
  'Funcionários da Administração e da Engenharia ganharam animações.']},
 {v:'0.13',d:'04/11/2026',t:'Setor de Administração',i:[
  'Novo setor: Administração, com a Rebeca, uma administradora formal e rígida.',
  'Vencer a Rebeca dá a Autorização de Arquivo: no começo de cada turno, veja as 2 cartas do topo e escolha qual comprar.',
  'O SCP-001 passou a ser vendido na máquina da Logística depois dos 6 duelos.',
  'Sprite do agente: poses paradas corrigidas, contorno limpo e respiração sem tremor.']},
 {v:'0.12',d:'04/11/2026',t:'Agente novo',i:[
  'Sprite novo do agente: andar e correr nas 4 direções, arrancada, respiração parado e animação de interagir.']},
 {v:'0.11',d:'04/11/2026',t:'Versão para computador',i:[
  'O jogo agora também sai como programa para Windows (SCP Card Game.exe), em tela cheia.',
  'Código salvo no GitHub, com o jogo e o executável montados a cada atualização.']},
 {v:'0.10',d:'04/11/2026',t:'A história começa',i:[
  'Cena de abertura: o contato misterioso entrega a missão ao agente infiltrado.',
  'Velas, fachos de luz, poeira e o ouroboros animados na cena.']},
 {v:'0.9',d:'04/11/2026',t:'Mesa com 5 colunas',i:[
  'Os duelos passaram a ter 5 colunas, com tabuleiros próprios da Pesquisa e da Engenharia.',
  'Quem joga em segundo começa com +2 PV, para equilibrar a vantagem de quem começa.',
  'Menos partidas decididas pelo Colapso da Contenção.']},
 {v:'0.8',d:'03/11/2026',t:'Balanceamento para multiplayer',i:[
  'Ajustes testados com robôs que jogam bem: SCP-682 (6/10), SCP-049 (3/3, risco 3), SCP-119 (custo 4), entre outros.',
  'Fichas e cópias infectadas só surgem com 2 espaços livres, no máximo 2 por lado.',
  'Inventário novo com abas: Deck, Coleção, Inventário e Missões (Q/E troca de aba).',
  'Clique numa carta do inventário para vê-la inteira.',
  'Pacotes: animação sem o quadrado preto e funcionando em todas as aberturas.']},
 {v:'0.7',d:'03/11/2026',t:'Logística, pacotes e álbum',i:[
  '10 cartas novas: 158, 088, 138, 119, 075, 072, 082, 054, 060 e 008.',
  'Setor de Logística com máquina de vendas: pacotes grátis com 5 cartas e animação de abertura.',
  'Inventário (tecla I) e Álbum de cartas no menu, com créditos CC BY-SA 3.0.',
  'Os duelos passaram a usar o baralho montado no inventário.']},
 {v:'0.6',d:'02/11/2026',t:'SCP-001 e equilíbrio',i:[
  'SCP-001, O Primeiro: pode se manifestar nos duelos e encerra a partida com a sua vitória.',
  'Animação da libertação do Primeiro.',
  'Ajustes de equilíbrio a partir de milhares de partidas simuladas.']},
 {v:'0.5',d:'02/11/2026',t:'Engenharia',i:[
  'Setor de Engenharia com o Engenheiro-Chefe, funcionários andando, soldas e faíscas.',
  'Cartas novas: SCP-682, SCP-3008 e SCP-096.']},
 {v:'0.4',d:'02/11/2026',t:'Tutorial',i:[
  'Tutorial guiado pela Pesquisadora.','Laboratório mais vivo e modo celular nas configurações.']},
 {v:'0.3',d:'02/11/2026',t:'Sistema de combate',i:[
  'Combate completo: Pontos de Contenção, Risco de Ruptura, Contenção de Emergência, Bolso e fadiga.',
  'Mapa com movimento livre pelas estradas, árvores, água e nuvens animadas.']}];
const GAME_VERSION=PATCH[0].v;
const PatchNotes=(function(){
const seen=()=>{try{return localStorage.getItem('scp-patch-seen')}catch(e){return null}};
const btn=document.createElement('div');btn.id='pnBtn';btn.innerHTML=`<b>NOTAS DE ATUALIZAÇÃO</b><span>v${GAME_VERSION}</span><i>NOVO</i>`;$('#sceneMenu').appendChild(btn);
function badge(){btn.classList.toggle('new',seen()!==GAME_VERSION)}
function open(){if(UI.cur||(window.OV&&OV.cur))return;audio();sClick();
 const html=PATCH.map((p,k)=>`<div class="pn${k===0?' cur':''}"><div class="ph"><b>v${p.v}</b><span>${p.t}</span><em>${p.d}</em></div><ul>${p.i.map(x=>`<li>${x}</li>`).join('')}</ul></div>`).join('');
 UI.open(`<h2>NOTAS DE ATUALIZAÇÃO</h2><div class="sub">// VERSÃO ATUAL ${GAME_VERSION}</div><div class="pnl">${html}</div><div class="act"><button class="abtn" id="x">VOLTAR</button></div>`,'patch');
 $('#x').onclick=()=>UI.close(true);try{localStorage.setItem('scp-patch-seen',GAME_VERSION)}catch(e){}badge()}
btn.addEventListener('click',e=>{e.stopPropagation();open()});badge();
return{open}})();
