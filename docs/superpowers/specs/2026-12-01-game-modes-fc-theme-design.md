# Design: Central de modos com visual de futebol premium

## Intenção

Transformar a página inicial do Arena Draft em uma central de modos inspirada na linguagem visual de jogos FIFA/EA FC, sem copiar telas, logos ou elementos proprietários. Os modos principais deixam de ficar escondidos dentro de “Campeonatos” e passam a ser destinos claros, próprios e jogáveis.

## Objetivos

- Exibir na Home, nesta ordem: Kick-Off, Sorteio Rápido, Pontos Corridos, Mata-mata, Fase de Grupos + Mata-mata, Melhor de 3 e Rei da Mesa.
- Fazer cada cartão abrir diretamente a configuração correta, sem exigir que a pessoa escolha o formato novamente.
- Manter o fluxo genérico de Campeonatos no cabeçalho para quem deseja configurar tudo manualmente.
- Implementar os três novos modos com placares, progresso, campeão e persistência local.
- Aproximar toda a interface de um menu esportivo premium: preto profundo, branco, verde-limão/dourado de destaque, superfícies angulares, foco forte e cartões com hierarquia de seleção.
- Preservar funcionamento por `file://`, escudos locais, teclado, mobile e estado existente.

## Não objetivos

- Copiar exatamente a interface do FIFA/EA FC ou usar logos oficiais da EA/FIFA como identidade do aplicativo.
- Criar modo carreira, mercado de transferências, partidas online ou contas de usuário.
- Alterar o catálogo de clubes nesta etapa.
- Converter a aplicação para framework ou exigir servidor.

## Abordagens consideradas

1. **Somente visual:** rápida, mas os novos modos seriam apenas atalhos ou promessas. Rejeitada porque o pedido inclui novos modos de jogo.
2. **Central de modos funcional e incremental:** escolhida. Reaproveita sorteio, escudos, placares e persistência existentes e acrescenta três regras específicas.
3. **Suíte completa estilo carreira:** incluiria temporadas, elenco, transferências e progressão. Rejeitada por aumentar muito o escopo e afastar o produto do uso local entre amigos.

## Central de modos

A Home deixa de usar o padrão genérico de hero seguido por vários cartões iguais. Ela passa a funcionar como um seletor de modos de videogame:

- Um modo ativo ocupa a maior área da tela, com nome grande, uma linha de contexto e a ação `Jogar agora`.
- Uma faixa de opções menores permite trocar o modo ativo por clique, teclado ou toque.
- Ao trocar a seleção, cor de destaque, composição de fundo, metadados e ação mudam juntos.
- No desktop, a prévia e a faixa convivem na primeira dobra; no celular, a faixa vira carrossel horizontal com snap e a prévia permanece legível.
- A última seleção durante a sessão é mantida ao voltar para a Home, mas uma nova abertura começa em Kick-Off.

O conteúdo será curto. Não haverá parágrafos promocionais, emojis ou quatro blocos visualmente idênticos. Quantidade de jogadores, duração e formato aparecem como metadados compactos, semelhantes a informações de uma partida.

Os destinos serão:

- **Kick-Off:** mantém a seleção manual Casa × Fora.
- **Sorteio Rápido:** mantém a distribuição de times pela roleta.
- **Pontos Corridos:** abre Campeonatos com `round-robin-1` pré-selecionado; a pessoa ainda pode escolher ida e volta.
- **Mata-mata:** abre Campeonatos com `knockout` pré-selecionado.
- **Grupos + Mata-mata:** abre o novo formato `group-knockout`.
- **Melhor de 3:** abre `best-of-three`, limitado a dois jogadores.
- **Rei da Mesa:** abre `king-of-hill`, para três ou mais jogadores.

Os cartões usam `data-tournament-preset` para aplicar o formato depois da navegação. Entrar pelo cabeçalho não aplica preset e conserva a configuração atual.

## Modos novos

### Fase de Grupos + Mata-mata

- Aceita 4, 8, 12 ou 16 jogadores.
- Distribui jogadores em grupos de quatro; dentro de cada grupo todos jogam uma vez.
- A pontuação é configurável, começando em 3/1/0. O desempate segue o motor atual: pontos, vitórias, saldo, gols pró e nome.
- Os dois primeiros de cada grupo avançam para uma chave eliminatória.
- A chave só é gerada quando todas as partidas dos grupos terminarem.
- Empates no mata-mata exigem vencedor nos pênaltis.
- A tela mostra tabelas por grupo e, depois, o chaveamento.
- Com 12 jogadores, os três líderes e os três vice-líderes são ranqueados pelos mesmos critérios. Os dois melhores líderes recebem folga; os quatro restantes disputam a rodada inicial. O emparelhamento evita revanche do mesmo grupo quando houver alternativa válida.

### Melhor de 3

- Exige exatamente dois jogadores.
- Cria até três partidas; vence a série quem chegar primeiro a duas vitórias.
- Cada partida empatada exige vencedor nos pênaltis para que a série sempre avance.
- A terceira partida permanece bloqueada/oculta quando alguém vence as duas primeiras.
- A tela mostra o placar agregado da série, partidas vencidas e campeão.

### Rei da Mesa

- Aceita de 3 a 16 jogadores.
- A ordem inicial é sorteada. Os dois primeiros jogam; o vencedor permanece e enfrenta o próximo da fila.
- O perdedor volta para o fim da fila e pode desafiar novamente.
- Empate exige vencedor nos pênaltis.
- O objetivo padrão é alcançar três vitórias, configurável entre 2 e 5.
- As vitórias são acumuladas durante toda a sessão, mesmo quando um jogador perde temporariamente o posto de rei.
- Quando alguém alcança o objetivo, o modo encerra e declara o campeão.
- A tela mostra rei atual, próximo desafiante, fila e contador de vitórias.

## Modelo de dados e persistência

O objeto de campeonato atual continua sendo salvo em `localStorage`. Os novos formatos usam o mesmo envelope com `format`, `players`, `matches`, `potTeamIds`, `name` e campos adicionais específicos:

- `group-knockout`: `groups`, `stage`, `qualifiedPlayerIds`, `knockout`.
- `best-of-three`: `seriesWins`, `championId`.
- `king-of-hill`: `queue`, `currentKingId`, `targetWins`, `wins`, `championId`.

Dados antigos continuam válidos. O renderizador seleciona a apresentação pelo `format`; nenhum formato existente muda de significado.

## Configuração e validação

O formulário de Campeonatos adapta os campos ao formato escolhido:

- Pontos aparecem para pontos corridos e grupos.
- Quantidade de jogadores é travada em dois para Melhor de 3.
- Meta de vitórias aparece apenas em Rei da Mesa.
- Opções incompatíveis ficam ocultas, sem serem apagadas do estado geral.
- Mensagens de validação explicam requisitos antes de iniciar draft ou banimentos.

Seleção de pote, banimentos e draft de times continuam disponíveis para todos os formatos.

Se já existir campeonato ativo, um cartão de torneio leva primeiro ao campeonato atual e mostra duas escolhas claras: `Continuar campeonato` e `Criar novo neste modo`. Somente a segunda, depois de uma confirmação explícita, encerra o campeonato atual e aplica o preset. Nenhum cartão substitui dados silenciosamente.

## Correção de resultados

- Pontos corridos permitem editar qualquer placar porque uma partida não altera os participantes de outra.
- No mata-mata, um resultado fica bloqueado assim que uma partida dependente é concluída.
- Nos grupos, placares permanecem editáveis até a chave eliminatória ser criada; depois disso a fase de grupos é encerrada.
- Em Melhor de 3 e Rei da Mesa, uma partida fica bloqueada quando a partida seguinte recebe resultado.
- A interface explica o bloqueio e oferece iniciar um novo campeonato; não haverá reconstrução automática destrutiva de fases posteriores.

## Direção visual

- Fundo quase preto com iluminação verde-limão e dourada em pontos de foco.
- Cabeçalho compacto, navegação como faixa de modos e página ativa bem marcada.
- Seletor principal assimétrico, com corte diagonal feito em CSS, número/símbolo próprio grande e metadados curtos.
- Cada modo tem um motivo gráfico original em CSS: campo, chave, tabela, coroa ou série; emojis não serão usados.
- A prévia responde à seleção com mudança imediata de conteúdo e uma transição curta, evitando elementos decorativos sem função.
- Tipografia em caixa alta apenas para rótulos e comandos; textos explicativos permanecem legíveis.
- Botões primários com alto contraste, estados de foco visíveis e movimento curto.
- Painéis de torneio seguem a mesma identidade da Home; não haverá mistura entre o visual antigo azul e o novo tema.
- Em mobile, cartões ficam em uma coluna e a faixa superior rola internamente sem gerar overflow da página.

## Princípios de interação

- A tela sempre apresenta uma ação principal óbvia.
- Selecionar um modo não abre imediatamente: primeiro atualiza a prévia; `Jogar agora`, Enter ou duplo clique entram no modo. Isso evita navegação acidental e permite comparar opções.
- Setas esquerda/direita mudam o modo selecionado quando o foco está na faixa.
- O foco visual e o foco de teclado usam o mesmo estado de seleção.
- Ao abrir um preset de torneio, o formulário mostra somente as escolhas relevantes ao formato e mantém uma ação fixa no final da tela.
- Estados vazios e erros orientam a próxima ação em uma frase, sem texto técnico.

## Acessibilidade e funcionamento offline

- Todos os cartões continuam sendo botões reais com nome acessível.
- Presets são anunciados no título da configuração ao abrir.
- Foco vai para o título do modo selecionado.
- `prefers-reduced-motion` desativa entradas e elevações animadas.
- Nenhum recurso remoto, fonte externa ou biblioteca nova será adicionado.

## Verificação

- Testes unitários cobrem criação, progressão, empate/pênaltis e campeão dos três novos formatos.
- Testes do shell confirmam os sete cartões e os presets válidos.
- Testes de persistência garantem que formatos antigos e novos sobrevivem ao recarregamento.
- Fluxos manuais confirmam abertura direta de cada cartão, retorno à Home, teclado e layout em 320, 390, 768 e 1440 px.
- Toda a suíte existente deve continuar passando.
