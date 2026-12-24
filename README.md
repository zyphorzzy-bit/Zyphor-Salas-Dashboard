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

## Variáveis de ambiente
Configure no arquivo `.env` local (não envie esse arquivo ao GitHub) ou nas variáveis privadas da hospedagem. Nunca crie variáveis NEXT_PUBLIC para segredos:
- `ZYPHOR_API_URL`: URL base da API, sem adicionar `/v1` no final.
- `ZYPHOR_API_KEY`: mesma chave administrativa configurada como `API_KEY` na API (mínimo 32 caracteres).
O Dashboard não possui tela de login e funciona em modo somente leitura. A chave administrativa fica no servidor Next.js e nunca é enviada ao navegador. Como o painel é público, não coloque nele dados privados ou sensíveis.

## Desenvolvimento
```bash
npm install
npm run dev
```

## Verificação e produção
```bash
npm run lint
npm run build
npm start
```

A API continua sendo responsável pelos dados persistidos em `data.json`. O Dashboard não cria salas reais dentro do Free Fire; ele administra os registros e estados recebidos da API.
