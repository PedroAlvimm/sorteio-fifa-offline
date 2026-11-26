# Design: Edições FC, ligas, estrelas e campeonatos

## Intenção

Ampliar o Arena Draft para que grupos no mesmo dispositivo escolham uma edição entre EA Sports FC 24, 25, 26 e 27 e trabalhem somente com clubes e seleções masculinas disponíveis naquela edição. A navegação deve ficar mais clara, organizada por país e liga, sem perder o funcionamento inteiramente offline.

## Objetivos

- Escolher FC 24, FC 25, FC 26 ou FC 27 antes de configurar o sorteio ou campeonato.
- Exibir somente equipes masculinas presentes na edição escolhida.
- Organizar clubes por país e liga; seleções ficam em uma seção própria por confederação ou região.
- Filtrar e ordenar equipes pela classificação de meia em meia estrela.
- Manter habilitação e seleção como estados distintos.
- Oferecer Sorteio rápido, Pontos corridos e Mata-mata.
- Preservar histórico informando edição, liga, estrelas e times usados.

## Não objetivos

- Equipes femininas nesta fase.
- Elencos de jogadores, atributos individuais, uniformes ou escudos oficiais.
- Atualizações automáticas ou consultas de rede.
- Compatibilidade com edições anteriores ao FC 24.
- Reprodução integral de banco de dados proprietário.

## Restrições

- HTML, CSS e JavaScript nativos, scripts clássicos e abertura por `file://`.
- Nenhuma dependência, imagem, fonte ou dado remoto em tempo de execução.
- Nomes factuais podem ser usados; os emblemas continuam originais, feitos com iniciais e cores.
- O catálogo deve registrar a fonte e a data do recorte utilizado para cada edição.
- Cada edição usa o catálogo estável do lançamento. Correções comprovadas podem ser aplicadas sem transformar o aplicativo em um serviço de atualização.

## Abordagens consideradas

1. Quatro catálogos completos e independentes: simples de consultar, mas duplica equipes e torna correções inconsistentes.
2. Catálogo central com perfis por edição: escolhido. A identidade da equipe aparece uma vez e cada edição informa presença, liga e estrelas. Reduz duplicação, facilita comparação e mantém IDs estáveis no histórico.
3. Catálogo geral aproximado: mais rápido, mas não representa corretamente entradas, saídas e mudanças de liga ou estrelas.

## Modelo de dados

`Team` passa a conter identidade estável: `id`, `name`, `kind`, `country`, `region`, `colors` e `initials`. `kind` é `club` ou `national-team`.

Cada `EditionProfile` contém `editionId`, `teamId`, `leagueId` (nulo para seleções), `stars` em passos de 0,5, e `available`. Os valores de estrelas ficam entre 0,5 e 5. Um time sem perfil disponível não pode aparecer nem ser sorteado naquela edição.

`League` contém `id`, `name`, `country`, `order` e as edições em que está disponível. A troca de edição recalcula países, ligas, equipes visíveis e seleções válidas. IDs desconhecidos ou incompatíveis salvos anteriormente são removidos de seleção, nunca substituídos por outro time.

O estado persistido adiciona `editionId`, filtros `leagueId`, `starMin`, `starMax` e `sortBy`. Preferências de habilitação e seleção serão mantidas por edição, evitando que trocar de FC destrua a configuração anterior.

## Estrutura da interface

A área principal terá navegação clara entre Sorteio rápido, Campeonato e Histórico. No topo da configuração, um seletor de edição mostra FC 24–27 e explica que os dados correspondem ao lançamento.

Clubes serão apresentados em grupos recolhíveis `País → Liga → Times`, com contagem selecionada por liga. Seleções masculinas aparecem em uma seção separada. O usuário pode pesquisar, filtrar por país, liga e intervalo de estrelas, e ordenar por nome, liga ou estrelas crescentes/decrescentes.

Cada cartão mostra emblema próprio, nome, liga ou região, estrelas e controles separados de habilitação e seleção. Ações em massa continuam limitadas ao conjunto atualmente visível. A interface deve oferecer ações úteis por grupo, como selecionar ou desmarcar uma liga inteira.

Em telas pequenas, filtros avançados ficam recolhidos, grupos usam uma coluna e a ação principal permanece acessível sem provocar rolagem horizontal.

## Modos de jogo

### Sorteio rápido

Mantém de um a três times por jogador, sem repetição dentro do mesmo sorteio. A edição e o recorte de filtros são gravados no resultado. A roleta apenas revela resultados previamente calculados.

### Pontos corridos

Permite turno único ou ida e volta e pesos inteiros para vitória, empate e derrota. O calendário usa round-robin, com folga para quantidade ímpar. A classificação aplica pontos, vitórias, saldo, gols marcados, confronto direto entre dois empatados e ordem alfabética.

### Mata-mata

Usa partidas únicas, chave inicial embaralhada, folgas até a próxima potência de dois e decisão por pênaltis em empate. O vencedor avança automaticamente.

Nos dois formatos, cada confronto sorteia um time diferente para cada adversário. Times podem reaparecer em partidas posteriores. Depois do primeiro placar, edição, participantes e regras estruturais ficam bloqueados até reinício do campeonato.

Os participantes são sempre os jogadores configurados, nunca os clubes. Cada partida agendada recebe um novo par de times; em ida e volta, cada uma das duas partidas realiza seu próprio sorteio. O par fica fixo naquela partida depois que o placar é salvo.

Quando somente dois jogadores terminarem empatados, o confronto direto agrega todas as partidas entre eles: pontos no confronto, saldo no confronto e gols marcados no confronto. Persistindo o empate, aplica-se a ordem alfabética determinística.

## Dados e integridade

O catálogo será produzido como arquivos JavaScript locais gerados a partir de fontes públicas verificáveis durante a implementação. A precedência será: base oficial de ratings da EA para estrelas; listagens oficiais de ligas e clubes da edição; depois uma base pública reconhecida apenas para preencher ou cruzar lacunas. Divergências serão registradas no inventário de dados e resolvidas em favor da fonte oficial mais próxima do lançamento. Um validador deve rejeitar IDs duplicados, ligas inexistentes, estrelas fora do intervalo ou fora dos passos de 0,5 e perfis que apontem para equipes desconhecidas.

FC 27 será tratado com o mesmo recorte de lançamento. Se uma fonte confiável não permitir confirmar uma equipe ou nota, o item ficará no inventário de revisão e não entrará no catálogo executável. Uma edição só será marcada como completa quando todos os perfis incluídos tiverem fonte; as demais edições podem ser entregues antes dela sem dados inventados.

## Persistência e migração

O armazenamento ganhará uma nova versão. Dados válidos da versão atual serão migrados para a edição padrão mais recente, preservando jogadores e histórico. Seleções de equipes serão cruzadas com a edição escolhida. Falhas de migração retornam a padrões seguros sem apagar o estado em memória.

Históricos guardam um retrato mínimo do nome, edição, liga e estrelas para continuarem legíveis mesmo após correções futuras no catálogo.

Importação e exportação tratam backups completos de campeonatos, incluindo versão, edição, regras, participantes, partidas, times sorteados, placares, pênaltis, tabela ou chave e histórico de correções. A importação valida toda a estrutura antes de substituir o estado atual. O histórico navegável preserva os detalhes partida a partida; sorteios rápidos preservam jogadores, equipes e edição daquele resultado.

## Acessibilidade e erros

- Seletores e grupos possuem rótulos e nomes acessíveis.
- Estrelas possuem alternativa textual, como “4,5 de 5 estrelas”.
- Estados não dependem apenas de cor ou ícones.
- Trocar a edição anuncia quantos times ficaram disponíveis e quantos selecionados foram ajustados.
- Liga vazia, filtros sem resultados, times insuficientes e catálogo inconsistente geram mensagens acionáveis em português.

## Verificação

- Integridade e cobertura de cada edição, liga e perfil de estrelas.
- Troca de edição sem vazamento de equipes indisponíveis.
- Filtros combinados, ordenação e ações em massa por conjunto visível.
- Migração do armazenamento atual e isolamento de preferências entre edições.
- Sorteio sem repetição e registro correto da edição.
- Calendários, classificação, desempates, chaves, folgas e pênaltis.
- Fluxos por teclado, movimento reduzido, larguras a partir de 320 px e zero requisições externas.

## Sequência recomendada

1. Evoluir catálogo, esquema de edições/ligas/estrelas, validação e migração.
2. Reorganizar seleção de equipes e filtros.
3. Concluir sorteio rápido, roleta, resultados e histórico com edição.
4. Implementar pontos corridos.
5. Implementar mata-mata, importação/exportação e aceitação final.
