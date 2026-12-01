# Aceitação manual — portal e navegação

Data: 2026-12-01

## Matriz de visualização

- [ ] 320 × 700: sem rolagem horizontal da página; menu rola internamente; cartões e Kick-Off ficam em uma coluna.
- [ ] 390 × 844: Home legível, alvos de toque confortáveis e comandos do Kick-Off sem cortes.
- [ ] 768 × 1024: cartões em duas colunas e painéis do Kick-Off empilhados.
- [ ] 1440 × 900: quatro cartões, conteúdo centralizado e confronto Casa × Fora lado a lado.

## Fluxos

- [x] Home é a única página inicial visível (teste automatizado do shell).
- [x] Os quatro cartões apontam para Kick-Off, Sorteio, Campeonatos e Histórico (teste automatizado do shell).
- [x] Os cinco itens do cabeçalho abrem a página correta e indicam o destino ativo (controlador e teste do shell).
- [x] Navegar entre páginas não altera o estado da aplicação (teste unitário do controlador).
- [x] “Voltar ao modo” após um resultado retorna à página que iniciou o fluxo (testes unitários para Kick-Off e Sorteio).
- [x] A navegação por teclado leva o foco ao título da página aberta (implementação verificada estaticamente).
- [x] Com redução de movimento ativa, entradas de página e roleta não mantêm animações longas (CSS e teste da roleta).
- [x] O shell referencia somente recursos locais clássicos, sem dependências HTTP(S) (teste automatizado offline).

## Resultado

Validação automatizada aprovada. A inspeção visual da matriz de tamanhos permanece pendente porque o navegador integrado bloqueia a abertura de URLs `file://` por política; ela deve ser executada recarregando o arquivo local no navegador do usuário.
