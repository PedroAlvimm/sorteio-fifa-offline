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

## Resultado

Validação automatizada aprovada. A inspeção visual da matriz de tamanhos permanece pendente porque o navegador integrado bloqueia a abertura de URLs `file://` por política; ela deve ser executada recarregando o arquivo local no navegador do usuário.
