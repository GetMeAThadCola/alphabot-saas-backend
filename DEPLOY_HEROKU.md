# Deploy to Heroku (Fastest Option — 15 minutes)

## Prerequisites
- Heroku account (free at heroku.com)
- Heroku CLI installed
- Git installed

## Step 1: Create Heroku App

```bash
heroku create alphabot-saas-api
```

## Step 2: Add PostgreSQL Database

```bash
heroku addons:create heroku-postgresql:hobby-dev
```

This creates a free PostgreSQL database.

## Step 3: Initialize Database

```bash
# Get the database URL
heroku config:get DATABASE_URL

# Connect to it and run init-db.sql
heroku pg:psql < init-db.sql
```

## Step 4: Set Environment Variables

```bash
heroku config:set JWT_SECRET=your_secret_key_here
heroku config:set STRIPE_SECRET_KEY=sk_test_your_key
heroku config:set STRIPE_PUBLISHABLE_KEY=pk_test_your_key
heroku config:set STRIPE_PRICE_ID=price_your_monthly_plan
heroku config:set ALPACA_KEY=your_alpaca_key
heroku config:set ALPACA_SECRET=your_alpaca_secret
heroku config:set NODE_ENV=production
```

## Step 5: Deploy

```bash
git push heroku main
```

## Step 6: Check Logs

```bash
heroku logs --tail
```

## Your API is live at:
```
https://alphabot-saas-api.herokuapp.com
```

## Cost
- Free tier: $0/month for app + database
- Production tier: $7/month (dyno) + $9/month (database)

That's it! Your backend is live! 🚀
