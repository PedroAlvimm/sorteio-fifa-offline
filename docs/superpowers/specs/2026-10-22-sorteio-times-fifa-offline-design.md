# Design: Sorteio e Campeonato de Futebol Offline

## Objetivo

Criar uma aplicação web local, responsiva e inteiramente offline para sortear clubes e seleções entre jogadores no mesmo dispositivo e organizar campeonatos completos. A experiência deve remeter a uma interface gamer contemporânea, com fundo escuro e realces em verde e azul, sem copiar código, identidade visual, logotipos ou outros ativos proprietários do site de referência.

O projeto seguirá a metodologia clean-room sugerida pelo repositório REA-Prompts: observar a estrutura e o comportamento visíveis da referência, documentar os requisitos e reconstruir a experiência com implementação e ativos próprios.

## Restrições

- Funcionar ao abrir o arquivo `index.html` localmente, sem servidor.
- Não fazer chamadas de rede nem depender de CDN, API, fonte ou imagem remota.
- Não incluir login, salas online, mural, telemetria ou compartilhamento em rede.
- Usar apenas HTML, CSS e JavaScript nativos.
- Incluir listas predefinidas de clubes e seleções; o usuário não cadastra novos times.
- Oferecer boa experiência em celulares, tablets e computadores.
- Manter jogadores, campeonatos e configurações somente no dispositivo.

## Arquitetura

A aplicação será estática, sem processo de build, e usará scripts clássicos compatíveis com abertura por `file://`. A responsabilidade será dividida entre:

- `index.html`: estrutura semântica das três áreas da interface.
- `styles.css`: sistema visual, responsividade, estados de interação e animações.
- `teams.js`: catálogo predefinido e imutável de clubes e seleções.
- `storage.js`: leitura, validação, migração e gravação do estado local.
- `draw-engine.js`: embaralhamento, distribuição e sequência de revelação da roleta.
- `tournament-engine.js`: calendários, chaves, classificação, desempates e recálculo.
- `app.js`: estado da interface, eventos, navegação e renderização.

Os motores exporão funções pequenas e independentes da interface para permitir testes diretos. O estado persistente ficará exclusivamente em `localStorage`, sob chaves versionadas.

## Áreas da aplicação

A interface terá três áreas principais, acessíveis por abas em telas grandes e navegação inferior no mobile:

1. **Sorteio rápido:** configuração dos jogadores, seleção dos times e roleta.
2. **Campeonato:** criação, partidas, classificação ou chave e lançamento de placares.
3. **Histórico:** sorteios, times usados em cada partida e resultados do campeonato.

## Modelo de dados dos times

Cada time terá:

- identificador estável;
- nome de exibição;
- categoria (`clube` ou `selecao`);
- país ou região;
- nível aproximado (`elite`, `competitivo` ou `desafio`);
- duas cores usadas no emblema próprio com iniciais.

O catálogo incluirá uma seleção representativa de clubes brasileiros e internacionais e de seleções nacionais. Nomes de times podem ser usados como referência factual, mas logotipos oficiais não serão incorporados.

Cada time terá dois estados independentes:

- **habilitado:** pode ser usado pela aplicação e selecionado para um sorteio;
- **selecionado:** faz parte do conjunto do sorteio ou campeonato atual.

Um time desabilitado continuará visível de forma atenuada, mas não poderá ser selecionado nem sorteado. Reabilitá-lo não o selecionará automaticamente.

## Configuração de jogadores e times

O usuário começa com dois jogadores e pode adicionar, renomear ou remover participantes, mantendo no mínimo dois. A lista de times oferece:

- alternância entre `Todos`, `Clubes` e `Seleções`;
- pesquisa por nome;
- filtros por país/região e nível;
- controles separados para habilitar e selecionar cada time;
- ações “Selecionar visíveis”, “Desmarcar visíveis”, “Habilitar visíveis”, “Desabilitar visíveis” e “Inverter seleção”;
- resumo com total habilitado, selecionado e necessário;
- restauração da configuração padrão.

As ações em massa afetam somente os cartões visíveis. Isso permite, por exemplo, desabilitar os clubes de uma região sem alterar os demais.

## Sorteio rápido

O sorteio rápido permite escolher entre um e três times por jogador. Ao iniciar, a aplicação:

1. normaliza e valida os nomes;
2. calcula a quantidade total necessária;
3. valida se existem times habilitados e selecionados suficientes;
4. embaralha o conjunto com Fisher–Yates;
5. distribui os times em rodadas entre os jogadores;
6. revela cada resultado pela roleta;
7. exibe os cartões finais sem repetir times no mesmo sorteio.

A distribuição em rodadas reduz a sensação de prioridade por posição. Um novo sorteio embaralha novamente o mesmo conjunto.

## Roleta interativa

O resultado aleatório será calculado antes da animação; a roleta apenas o revelará. Assim, duração, desempenho ou uso do botão “Pular” não alteram o resultado.

- Construção própria em SVG e CSS, sem bibliotecas ou imagens externas.
- Segmentos com cores e iniciais dos times participantes.
- Destaque do jogador que está recebendo o time.
- Giro sequencial para cada vaga do sorteio rápido.
- Giro antes de cada confronto do campeonato, uma vez para cada adversário.
- Indicador de progresso e resultado anunciado em região `aria-live`.
- Som opcional gerado com Web Audio, desativado por padrão até interação do usuário.
- Botão para pular a animação sem mudar o resultado.
- Transição curta no lugar do giro quando `prefers-reduced-motion` estiver ativo.

No mesmo confronto de campeonato, os dois jogadores não receberão o mesmo time. Times podem reaparecer livremente em confrontos posteriores.

## Campeonato

O participante permanente é o jogador. O time é sorteado novamente para cada confronto, pode mudar ou se repetir em jogos posteriores e fica registrado junto ao resultado.

Ao criar um campeonato, o usuário informa:

- nome;
- jogadores participantes;
- conjunto de times habilitados e selecionados;
- formato (`pontos corridos` ou `mata-mata`);
- configurações específicas do formato.

Depois do primeiro resultado, regras estruturais e participantes ficam bloqueados. Para mudá-los, o usuário precisa reiniciar o campeonato. Placares já registrados podem ser corrigidos, provocando recálculo completo.

### Pontos corridos

O usuário escolhe:

- turno único ou ida e volta;
- pontos por vitória, empate e derrota, cada um como número inteiro configurável.

O calendário usa rodízio round-robin. Quando houver quantidade ímpar de jogadores, uma folga é distribuída por rodada. A classificação considera, nesta ordem:

1. pontos;
2. vitórias;
3. saldo de gols;
4. gols marcados;
5. confronto direto quando houver apenas dois empatados;
6. ordem alfabética como critério determinístico final.

A tabela mostra jogos, vitórias, empates, derrotas, gols pró, gols contra, saldo e pontos.

### Mata-mata

- Partidas em jogo único.
- Chave inicial embaralhada.
- Folgas automáticas quando o número de jogadores não preencher uma potência de dois.
- Avanço automático do vencedor para a fase seguinte.
- Em empate, o usuário registra quem venceu nos pênaltis; o placar do tempo normal permanece preservado.
- Campeão e campanha final são exibidos ao concluir a decisão.

### Fluxo de cada partida

1. O usuário abre a próxima partida pendente.
2. A roleta sorteia um time para o primeiro jogador.
3. A roleta sorteia um time diferente para o adversário.
4. A partida passa ao estado “pronta para jogar”.
5. O usuário informa o placar e, se necessário, o vencedor nos pênaltis.
6. A aplicação atualiza a classificação ou a chave.

Cada partida mantém os IDs dos times sorteados, o placar, eventual vencedor nos pênaltis e data de atualização. Sortear novamente os times de uma partida é permitido somente antes de salvar o placar.

## Histórico e resumo

O histórico registra:

- sorteios rápidos da sessão;
- time usado por cada jogador em cada confronto;
- placares e correções;
- evolução das fases do mata-mata;
- classificação final e campeão.

O resumo do campeonato apresenta campanha dos jogadores, gols, aproveitamento, times usados e campeão. Campeonatos podem ser exportados e importados como JSON para backup offline. A importação valida versão, estrutura, jogadores, partidas e referências de times antes de substituir qualquer estado.

## Persistência e privacidade

Jogadores, estados dos times, filtros, configurações e campeonatos serão salvos automaticamente no navegador. Nenhum dado sai do dispositivo.

- “Restaurar times” redefine somente habilitação e seleção.
- “Novo sorteio” preserva as preferências e limpa o resultado atual.
- “Excluir campeonato” pede confirmação e remove somente o campeonato escolhido.
- Importação e exportação usam arquivos locais e não acessam serviços externos.

Dados ausentes, inválidos ou de versão desconhecida serão ignorados com segurança, preservando o último estado válido quando possível.

## Responsividade mobile

- Até 720 px, toda a interface passa a uma coluna e usa navegação inferior.
- Campos e botões terão área de toque mínima de 44 px.
- A grade de times usará duas colunas quando houver largura suficiente e uma coluna em aparelhos estreitos.
- Filtros avançados serão compactados em uma área expansível.
- A roleta, o placar e a partida atual ocuparão o foco principal da tela.
- A tabela terá cabeçalho fixo e rolagem horizontal controlada.
- O mata-mata usará fases em cartões navegáveis em vez de comprimir toda a chave.
- A ação principal poderá ocupar uma barra inferior fixa, respeitando a safe area.
- Nenhuma interação dependerá de hover.
- Não haverá rolagem horizontal fora da tabela ou de componentes explicitamente navegáveis.

## Acessibilidade

- Estrutura com títulos, regiões e navegação semântica.
- Rótulos associados a todos os campos.
- Estados habilitado e selecionado comunicados por texto e atributos ARIA, não apenas por cor.
- Foco visível e navegação completa por teclado.
- Mensagens e resultados anunciados em região `aria-live`.
- Contraste adequado entre texto, controles e fundo.
- Animações reduzidas quando o sistema solicitar.
- A roleta terá alternativa textual equivalente e botão de pular.

## Erros e estados vazios

- Menos de dois jogadores: impedir sorteio ou campeonato e explicar o requisito.
- Nome vazio ou duplicado: destacar o campo correspondente.
- Times insuficientes: informar quantos são necessários, disponíveis e faltantes.
- Nenhum resultado de busca: mostrar mensagem e ação para limpar filtros.
- Pontos fora do formato inteiro aceito: manter o formulário aberto e indicar o campo.
- Placar incompleto ou negativo: impedir o salvamento.
- Empate em mata-mata sem vencedor nos pênaltis: solicitar a escolha.
- Tentativa de avançar com partidas pendentes: destacar os confrontos restantes.
- JSON inválido ou incompatível: não alterar o campeonato atual e explicar o erro.

## Verificação

A implementação será verificada com:

- testes do Fisher–Yates, distribuição e ausência de repetição no mesmo sorteio;
- teste de resultado predeterminado da roleta e do botão de pular;
- geração de calendário para quantidades pares e ímpares;
- turno único e ida e volta sem confrontos ausentes ou duplicados indevidos;
- classificação com pesos personalizados, correção de placares e desempates;
- chaves de tamanhos variados, folgas, pênaltis e avanço de fases;
- novo sorteio por confronto, sem times iguais no mesmo jogo e com repetição permitida entre jogos;
- persistência, restauração e leitura segura do `localStorage`;
- importação e exportação de campeonatos;
- abertura via `file://` com a rede indisponível;
- fluxos principais por teclado;
- inspeção visual em larguras de celular, tablet e desktop;
- verificação de ausência de requisições externas e de erros no console.

## Fora do escopo

- Salas online e sorteio em tempo real entre dispositivos.
- Contas de usuário, mural ou compartilhamento em rede.
- Cadastro e edição de times personalizados.
- Logos oficiais, imagens remotas ou dados atualizados automaticamente.
- Instalação como PWA ou publicação na internet.
- Fases de grupos, mata-mata em ida e volta ou formatos híbridos.
- Estatísticas individuais de atletas.
