# mariana-ia

Aplicação web em **Next.js** (App Router) e **React**, desenvolvida em JavaScript no contexto do **Curso.Dev**.

## Convenções e Estrutura

- `app/`: diretório principal da aplicação (App Router), incluindo `app/layout.js` (layout raiz com idioma `pt-BR`), `app/page.js` (página inicial) e rotas de API em `app/api/`.
- `tests/`: suíte de testes E2E executada com Vitest.
- `package.json`: gerencia dependências e scripts do projeto.

## Regras de Testes

- **Toda rota precisa de um teste E2E:** qualquer nova rota (página ou endpoint de API em `app/`) deve ter um teste E2E em `tests/` que acesse o servidor real (`next start`) e o banco de dados PostgreSQL real, sem mocks de servidor ou de banco.

## Comandos Principais

- `npm run dev`: inicia o servidor de desenvolvimento.
- `npm run build`: gera o build de produção.
- `npm run start`: inicia a aplicação em modo de produção.
- `npm test`: executa o build de produção e os testes E2E com Vitest.
