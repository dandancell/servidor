# Delícias da Cássia - Admin API (MongoDB + Express)

## Setup
1. `cp .env.example .env` e edite as variáveis
2. `npm i`
3. Crie usuário admin: `npm run seed:admin`
4. Dev: `npm run dev` (porta 8080)

## Endpoints principais
- `POST /api/auth/login` -> { token }
- `POST /api/orders` (público) cria pedido
- `GET /api/orders` (admin) lista pedidos (`?status=&from=&to=&q=`)
- `PATCH /api/orders/:id/status` (admin) altera status
- `GET /api/metrics/daily-sales?date=YYYY-MM-DD` (admin) métricas do dia
