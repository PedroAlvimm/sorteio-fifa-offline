# Design: Página inicial e navegação do Arena Draft

## Intenção

Substituir a abertura direta no Kick-Off por uma apresentação curta que explique o Arena Draft e leve rapidamente aos modos disponíveis. A navegação deve parecer uma aplicação com páginas, continuar funcionando por `file://` e preservar o estado ao trocar de modo.

## Objetivos

- Remover o selo `Offline` da barra superior.
- Abrir sempre na página `Início` na primeira carga.
- Mostrar quatro cartões de acesso: Kick-Off, Sorteio rápido, Campeonatos e Histórico.
- Explicar em uma frase quando usar cada modo.
- Manter acesso permanente às cinco páginas pelo cabeçalho.
- Melhorar a clareza do Kick-Off sem alterar suas regras atuais.
- Funcionar por teclado e em telas a partir de 320 px.

## Não objetivos

- Criar vários arquivos HTML ou rotas dependentes de servidor.
- Alterar os algoritmos de sorteio e campeonato.
- Remover a capacidade offline; apenas retirar o selo proeminente.
- Refazer o catálogo ou os escudos nesta etapa.

## Abordagens consideradas

1. Portal com cartões: escolhido. Permite comparar os modos e entrar em qualquer um com uma ação.
2. Painel lateral: eficiente no desktop, mas ocupa espaço e perde impacto no celular.
3. Carrossel: visualmente próximo de menus de videogame, mas esconde opções e exige mais passos.

## Estrutura

O aplicativo permanece em um único `index.html`. Cada página é uma seção semântica controlada pelo estado de navegação em `js/app.js`. Somente a seção ativa fica visível; trocar de página não recarrega o documento nem perde configurações.

O cabeçalho terá a marca Arena Draft e os links `Início`, `Kick-Off`, `Sorteio`, `Campeonatos` e `Histórico`. Em telas estreitas, a navegação se torna uma faixa rolável horizontalmente ou um menu compacto, sem esconder a página atual.

## Página Início

A primeira área terá uma apresentação curta: título, uma frase sobre sorteios e campeonatos locais e o botão principal `Começar sorteio`, que abre `Sorteio rápido`. Abaixo, quatro cartões:

- **Kick-Off:** escolher manualmente Casa e Fora para uma partida rápida.
- **Sorteio rápido:** distribuir de um a três times entre jogadores usando a roleta.
- **Campeonatos:** criar pontos corridos ou mata-mata com placares e classificação.
- **Histórico:** consultar sorteios e campeonatos salvos no dispositivo.

Cada cartão terá um ícone original, título, descrição curta e botão `Abrir`. O cartão inteiro será um alvo de navegação acessível, sem duplicar ações conflitantes.

## Kick-Off melhorado

O Kick-Off deixa de ser a tela inicial e recebe um cabeçalho de página que explica o fluxo. A composição Casa × Fora permanece, mas os controles serão agrupados de forma mais legível: seleção de país, navegação do time, sorteio aleatório, inversão e estado Pronto. Em mobile, Casa e Fora ficam empilhados com o placar `VS` entre eles.

## Estado e histórico

A página ativa não precisa ser persistida; uma nova abertura começa em `Início`. Esta etapa preserva o comportamento atual dos fluxos de resultado, sem adicionar redirecionamentos automáticos entre páginas. O botão Voltar retorna ao modo que iniciou o fluxo. O Histórico passa a ser acessível diretamente pelo cabeçalho e pelo cartão inicial.

## Acessibilidade e responsividade

- Navegação com `aria-current="page"`, em vez de abas ARIA para páginas independentes.
- Um único título principal por página e regiões nomeadas.
- Foco movido para o título da página após navegação iniciada pelo usuário.
- Cartões com descrições visíveis e foco claro.
- Redução de movimento respeitada nas transições.
- Sem rolagem horizontal da página em 320 px; somente a faixa de navegação pode rolar de forma controlada.

## Verificação

- A carga inicial exibe `Início` e não exibe Kick-Off.
- Os cinco itens do cabeçalho abrem a seção correta sem recarregar.
- Os quatro cartões abrem os modos correspondentes.
- O selo Offline não existe no cabeçalho.
- Estado de jogadores e times sobrevive à navegação.
- Navegação completa por teclado e foco no título ativo.
- Layout verificado em 320, 390, 768 e 1440 px.
