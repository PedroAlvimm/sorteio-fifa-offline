# Escudos locais (FootyLogos)

Esta pasta armazena os escudos locais dos times para uso **100% offline** no Arena Draft.

## Como adicionar escudos do FootyLogos

1. Baixe os packs desejados em `https://www.footylogos.com/pt-br/packs` (preferência por **SVG**; **PNG transparente** como fallback).
2. Salve cada arquivo nesta pasta usando o `id` do time em `js/teams.js`, por exemplo:
   - `assets/crests/flamengo.svg`
   - `assets/crests/real-madrid.svg`
   - `assets/crests/brasil.svg`
3. Em `js/crests.js`, altere o status do time correspondente de `'pending'` para `'available'` (e ajuste a extensão para `.png` e formato `'png'` caso use PNG).

Se algum arquivo estiver ausente ou falhar ao carregar, o aplicativo exibe automaticamente o badge acessível com iniciais e cores do time.
