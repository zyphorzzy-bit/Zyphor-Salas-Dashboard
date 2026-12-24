# ZYPhor Salas Dashboard

Dashboard web independente da API ZYPhor Salas.

## Stack
- Next.js 15 + React 19
- TypeScript
- Tailwind CSS
- Lucide React

## Requisitos
- Node.js 20.9 ou superior
- API ZYPhor Salas v1.1.0 em execução

## Configuração
Crie as variáveis no ambiente de hospedagem:
- `ZYPhor_API_URL`: URL base da API própria.
- `ZYPhor_API_KEY`: chave administrativa da API. Nunca use prefixo NEXT_PUBLIC.

## Desenvolvimento
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm start
```

A interface consulta a API pelo servidor Next.js. A chave administrativa não deve ser enviada ao navegador.
