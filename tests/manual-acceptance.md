# Aceitação manual — portal e navegação

Data: 2026-12-01

## Matriz de visualização

- [ ] 320 × 700: sem rolagem horizontal da página; menu e faixa de modos rolam apenas internamente; prévia e Kick-Off empilham.
- [ ] 390 × 844: prévia legível, alvos de toque de 44 px e comandos do Kick-Off sem cortes.
- [ ] 768 × 1024: prévia em duas regiões, faixa navegável e painéis do Kick-Off empilhados.
- [ ] 1440 × 900: prévia e sete modos aparecem na primeira dobra; confronto Casa × Fora fica lado a lado.

## Fluxos

- [x] Home é a única página inicial visível (teste automatizado do shell).
- [x] Os sete modos aparecem na ordem aprovada e usam apenas símbolos CSS originais (teste automatizado do shell).
- [x] Clique seleciona; Enter, duplo clique ou “Jogar agora” ativam o modo.
- [x] Setas percorrem a faixa com retorno circular e mantêm foco/seleção sincronizados (teste unitário do controlador).
- [x] Campeonato ativo é preservado e exige confirmação antes de um novo preset (teste unitário do resolvedor).
- [x] Os cinco itens do cabeçalho abrem a página correta e indicam o destino ativo (controlador e teste do shell).
- [x] Navegar entre páginas não altera o estado da aplicação (teste unitário do controlador).
- [x] “Voltar ao modo” após um resultado retorna à página que iniciou o fluxo (testes unitários para Kick-Off e Sorteio).
- [x] A navegação por teclado leva o foco ao título da página aberta (implementação verificada estaticamente).
- [x] Com redução de movimento ativa, entradas de página e roleta não mantêm animações longas (CSS e teste da roleta).
- [x] O shell referencia somente recursos locais clássicos, sem dependências HTTP(S) (teste automatizado offline).

## Modos de campeonato

- [x] Grupos com 4 jogadores: cria um grupo, salva todos os placares, gera a final e propaga o campeão (teste unitário do motor).
- [x] Grupos com 12 jogadores: cria três grupos, classifica seis pessoas, concede duas folgas aos melhores líderes e evita revanche de grupo quando possível (teste unitário do motor).
- [x] Grupos com 8 e 16 jogadores: mantém grupos de quatro e seis partidas por grupo (teste unitário do motor).
- [x] Melhor de 3 encerra em 2–0 sem exibir/contar a terceira partida e encerra em 2–1 quando necessário (testes unitários do motor).
- [x] Rei da Mesa gira o derrotado para o fim da fila, mantém as vitórias após perder o posto e encerra na meta configurada (teste unitário do motor).
- [x] Empates eliminatórios recusam vencedor de pênaltis que não participa da partida (teste unitário do motor).
- [x] Resultados que já alimentaram outra partida ficam bloqueados; pontos corridos continuam editáveis (teste unitário do motor e teste estático da interface).
- [x] Configuração adapta quantidade, pontos e meta ao formato; os três motores são despachados explicitamente após o draft (teste automatizado do shell).
- [x] Estado parcial de Grupos + Mata-mata, Melhor de 3 e Rei da Mesa sobrevive ao salvamento/recarregamento sem recriar partidas ou filas (teste de persistência).
- [x] Campeonato ativo oferece “Continuar campeonato” ou substituição confirmada e limpa presets abandonados (testes do resolvedor e do estado pendente).
- [x] Home inicia no Kick-Off; clique seleciona e Enter ativa o modo escolhido (testes do controlador e shell).

## Resultado

Os fluxos funcionais acima têm cobertura automatizada. A inspeção visual da matriz de tamanhos permanece pendente porque o navegador integrado não abre URLs `file://` por política; nenhuma linha visual foi marcada como executada. Ela deve ser conferida no navegador local já aberto pelo usuário.
