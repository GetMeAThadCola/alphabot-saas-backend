# AlphaBot SaaS Backend

Complete backend for multi-user autonomous trading with Stripe subscriptions.

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Database
Create a PostgreSQL database, then:
```bash
psql -U postgres -d alphabot_saas -f init-db.sql
```

### 3. Setup Environment
```bash
cp .env.example .env
# Edit .env with your keys
```

### 4. Run Locally
```bash
npm run dev
```

Server runs on `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /auth/signup` - Create account
- `POST /auth/login` - Login
- `GET /user/profile` - Get profile (requires token)

### Accounts
- `GET /user/accounts` - List user's accounts
- `GET /trading/account/:accountId` - Get account details
- `GET /trading/pnl/:accountId` - Get P&L history
- `GET /trading/trades/:accountId` - Get trade log

### Trading
- `POST /trading/start/:accountId` - Start bot
- `POST /trading/stop/:accountId` - Stop bot

### Subscription
- `POST /subscription/create` - Create Stripe subscription
- `GET /subscription/status` - Check subscription status

## Database Schema

See `init-db.sql` for full schema. Key tables:
- `users` - User accounts
- `user_accounts` - Paper and real money accounts
- `trades` - Trade history
- `pnl_tracking` - Daily P&L snapshots

## Deployment

See deployment guides:
- **Heroku** (fastest): `DEPLOY_HEROKU.md`
- **AWS** (production): `DEPLOY_AWS.md`

## Architecture

```
User Mobile App
    ↓ (REST API)
Node.js Express Server
    ├─ Authentication (JWT)
    ├─ Stripe Payments
    ├─ PostgreSQL Database
    └─ Trading Bot Manager
        ├─ Alpaca API
        ├─ AI Decision Engine
        └─ Order Execution
```

## Environment Variables

```
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=alphabot_saas

JWT_SECRET=your_secret_key

STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxx
STRIPE_PRICE_ID=price_xxx (monthly plan)

ALPACA_KEY=your_api_key
ALPACA_SECRET=your_secret

PORT=5000
NODE_ENV=development
```

## Next Steps

1. Deploy backend (Heroku or AWS)
2. Build React Native mobile app
3. Setup Stripe webhook for subscriptions
4. Integrate with Alpaca for live trading
5. Launch MVP

---

**Built with Node.js + Express + PostgreSQL + Stripe**
