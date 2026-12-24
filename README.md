# ZYPhor Salas Dashboard

Dashboard estático publicado pelo GitHub Pages e conectado à API própria ZYPhor Salas.

## Publicação no GitHub Pages
1. Em **Settings → Pages**, selecione **GitHub Actions** como fonte.
2. Em **Settings → Secrets and variables → Actions → Variables**, crie `ZYPHOR_API_URL` com a URL HTTPS pública da API, sem `/v1` no final.
3. Faça push na branch principal. O workflow compila o Next.js como site estático e publica a pasta `out`.

URL esperada do projeto: https://zyphorzzy-bit.github.io/Zyphor-Salas-Dashboard/

## API
A API precisa estar hospedada separadamente e atualizada com a rota pública somente leitura `GET /public/dashboard`. Configure na hospedagem da API `CORS_ORIGIN=https://zyphorzzy-bit.github.io`. A rota pública retorna somente dados resumidos de modos e solicitações; não retorna nomes de jogadores nem notas privadas.

A chave administrativa da API não é colocada no navegador nem no repositório do Dashboard.

## Desenvolvimento
Requer Node.js 20.9 ou superior.
```bash
npm ci
npm run dev
npm run lint
npm run build
```

O botão secreto visual é uma brincadeira de descoberta, não uma barreira de segurança. A autenticação real do proprietário precisa ser implementada na API; não use apenas um botão escondido para proteger operações administrativas.

O Dashboard não cria salas reais dentro do Free Fire. Ele exibe e organiza registros da API.
