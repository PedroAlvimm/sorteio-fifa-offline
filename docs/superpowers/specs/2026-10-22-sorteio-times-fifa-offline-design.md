# Design: Sorteio de Times de Futebol Offline

## Objetivo

Criar uma aplicação web local, responsiva e inteiramente offline para sortear clubes e seleções entre jogadores no mesmo dispositivo. A experiência deve remeter a uma interface gamer contemporânea, com fundo escuro e realces em verde e azul, sem copiar código, identidade visual, logotipos ou outros ativos proprietários do site de referência.

O projeto seguirá a metodologia clean-room sugerida pelo repositório REA-Prompts: observar a estrutura e o comportamento visíveis da referência, documentar os requisitos e reconstruir a experiência com implementação e ativos próprios.

## Restrições

- Funcionar ao abrir o arquivo `index.html` localmente, sem servidor.
- Não fazer chamadas de rede nem depender de CDN, API, fonte ou imagem remota.
- Não incluir login, salas online, mural, telemetria ou compartilhamento.
- Usar apenas HTML, CSS e JavaScript nativos.
- Incluir listas predefinidas de clubes e seleções; o usuário não cadastra novos times.
- Oferecer boa experiência em celulares, tablets e computadores.

## Arquitetura

A aplicação será estática e dividida em quatro arquivos principais:

- `index.html`: estrutura semântica da interface e conteúdo essencial.
- `styles.css`: sistema visual, responsividade, estados de interação e animações.
- `teams.js`: catálogo predefinido e imutável de clubes e seleções.
- `app.js`: estado, persistência, filtros, validações, sorteio e renderização.

Os arquivos não dependerão de processo de build. O estado persistente ficará exclusivamente em `localStorage`, sob uma chave versionada, para permitir evolução futura sem confundir formatos antigos.

## Modelo de dados

Cada time terá:

- identificador estável;
- nome de exibição;
- categoria (`clube` ou `selecao`);
- país ou região;
- nível aproximado (`elite`, `competitivo` ou `desafio`);
- duas cores usadas no emblema próprio com iniciais.

O catálogo incluirá uma seleção representativa de clubes brasileiros e internacionais e de seleções nacionais. Nomes de times podem ser usados como referência factual, mas logotipos oficiais não serão incorporados.

O estado do usuário conterá:

- nomes dos jogadores;
- categoria ativa;
- texto de busca;
- filtros de país e nível;
- IDs dos times habilitados;
- quantidade de times por jogador;
- último resultado, mantido apenas durante a sessão atual.

## Interface e fluxo

### Cabeçalho e apresentação

O cabeçalho terá identidade própria, indicador “100% offline” e uma introdução curta. A aparência usará alto contraste, cartões escuros, bordas sutis, gradientes controlados e tipografia baseada em fontes do sistema.

### Jogadores

O usuário começa com dois campos de jogador. Pode adicionar, renomear e remover jogadores, mantendo no mínimo dois. Nomes vazios serão apontados antes do sorteio.

### Seleção de times

O usuário alterna entre `Todos`, `Clubes` e `Seleções`. A grade oferece:

- pesquisa por nome;
- filtros por país/região e nível;
- seleção individual por cartão;
- ações “Marcar visíveis”, “Desmarcar visíveis” e “Inverter visíveis”;
- resumo com total habilitado e total exigido pelo sorteio;
- botão para restaurar a configuração padrão.

Os filtros determinam quais cartões aparecem. As ações em massa afetam somente os cartões visíveis, para que o usuário possa, por exemplo, excluir todos os times de um país sem alterar os demais.

### Configuração e sorteio

O usuário escolhe entre um e três times por jogador. Ao acionar “Sortear times”, a aplicação:

1. normaliza e valida os nomes;
2. calcula a quantidade total necessária;
3. valida se existem times habilitados suficientes;
4. embaralha o conjunto habilitado com Fisher–Yates;
5. distribui os times em rodadas entre os jogadores;
6. exibe o resultado sem repetir times no mesmo sorteio.

A distribuição em rodadas reduz a sensação de que um jogador recebeu prioridade por posição. Um novo sorteio embaralha novamente o mesmo conjunto habilitado.

### Resultado

Cada jogador recebe um cartão com seus times, categoria, país e nível. A entrada do resultado terá animação curta, respeitando `prefers-reduced-motion`. As ações disponíveis serão “Sortear novamente” e “Voltar à configuração”.

## Responsividade mobile

- Até 720 px, toda a interface passa a uma coluna.
- Campos e botões terão área de toque mínima de 44 px.
- A grade de times usará duas colunas quando houver largura suficiente e uma coluna em aparelhos estreitos.
- Filtros avançados serão compactados em uma área expansível.
- O resumo e a ação principal permanecerão fáceis de alcançar; quando necessário, o botão de sorteio ficará em uma barra inferior fixa com respeito à safe area do aparelho.
- Nenhuma interação dependerá de hover.
- Textos, cartões e controles se adaptarão sem rolagem horizontal.

## Acessibilidade

- Estrutura com títulos e regiões semânticas.
- Rótulos associados a todos os campos.
- Estados selecionados comunicados por `aria-pressed` ou controles nativos.
- Foco visível e navegação completa por teclado.
- Mensagens de validação anunciadas em uma região `aria-live`.
- Contraste adequado entre texto, controles e fundo.
- Animações reduzidas quando o sistema solicitar.

## Persistência e privacidade

Jogadores, quantidade, filtros e times desmarcados serão salvos automaticamente no navegador. Nenhum dado sai do dispositivo. A opção “Restaurar padrão” apagará apenas a chave desta aplicação e reconstruirá o estado inicial.

## Erros e estados vazios

- Menos de dois jogadores: impedir o sorteio e explicar o requisito.
- Nome vazio ou duplicado: destacar o campo correspondente e solicitar correção.
- Times insuficientes: informar a quantidade necessária, disponível e faltante.
- Nenhum resultado de busca: mostrar mensagem e ação para limpar filtros.
- Dados persistidos inválidos ou de versão antiga: ignorar com segurança e usar o padrão.

## Verificação

A implementação será verificada com:

- testes unitários do embaralhamento, distribuição, ausência de repetições e validações;
- teste de restauração e leitura segura do `localStorage`;
- abertura via `file://` com a rede indisponível;
- teste dos fluxos principais por teclado;
- inspeção visual em larguras de celular e desktop;
- teste de nomes longos, filtros sem resultados e quantidade insuficiente de times;
- verificação de ausência de requisições externas e de erros no console.

## Fora do escopo

- Salas online e sorteio em tempo real.
- Campeonato, chaveamento ou tabela de partidas.
- Contas de usuário, mural ou compartilhamento.
- Cadastro e edição de times personalizados.
- Logos oficiais, imagens remotas ou dados atualizados automaticamente.
- Instalação como PWA ou publicação na internet.
