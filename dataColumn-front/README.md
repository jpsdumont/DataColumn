# DataColumn — front

Interface web da triagem de radiografias lombares laterais. Permite enviar uma imagem,
ver a estimativa aproximada do deslizamento de L5 sobre S1 e os cantos detectados.

Este sistema é uma ferramenta de triagem. Não substitui o laudo de um radiologista nem a
consulta com um médico.

## Stack

- React com TanStack Start e TanStack Router
- Supabase (login e armazenamento de imagens)
- Tailwind CSS e componentes Radix UI
- Back em Spring Boot (`../dataColumn-back`), que chama o serviço de IA (`../ml`)

## Como rodar

1. Instale as dependências: `npm install` (ou `bun install`).
2. Crie o arquivo `.env` a partir de `.env.example` e preencha as variáveis.
3. Suba o back e o serviço de IA, conforme os READMEs de `../dataColumn-back` e `../ml`.
4. Rode `npm run dev` e abra o endereço mostrado no terminal.

## Testes

- `npm test`: testes com Vitest.
- `npm run build`: build de produção.
