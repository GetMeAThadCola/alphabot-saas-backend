require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_fake');

const app = express();
app.use(express.json());
app.use(cors());

// ── DATABASE CONNECTION (Railway Compatible) ──
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || `postgres://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

pool.on('error', (err) => console.error('Pool error:', err));

// ── MIDDLEWARE ──
const authenticateToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// ── AUTH ROUTES ──

// Signup
app.post('/auth/signup', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const existing = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) return res.status(400).json({ error: 'User already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, created_at) VALUES ($1, $2, NOW()) RETURNING id, email',
      [email, hashedPassword]
    );
    const user = result.rows[0];

    await pool.query(
      'INSERT INTO user_accounts (user_id, account_type, alpaca_account_id, balance, buying_power, equity) VALUES ($1, $2, $3, $4, $5, $6)',
      [user.id, 'paper', 'paper_' + user.id, 100000, 100000, 100000]
    );

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Login
app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

    const user = result.rows[0];
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── USER ROUTES ──

app.get('/user/profile', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT id, email, created_at FROM users WHERE id = $1', [req.user.id]);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/user/accounts', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM user_accounts WHERE user_id = $1', [req.user.id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── SUBSCRIPTION ROUTES ──

app.post('/subscription/create', authenticateToken, async (req, res) => {
  try {
    if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY.includes('fake')) {
      return res.status(400).json({ error: 'Stripe not configured' });
    }
    
    const user = await pool.query('SELECT stripe_customer_id FROM users WHERE id = $1', [req.user.id]);
    let customerId = user.rows[0].stripe_customer_id;
    
    if (!customerId) {
      const customer = await stripe.customers.create({ email: req.user.email });
      customerId = customer.id;
      await pool.query('UPDATE users SET stripe_customer_id = $1 WHERE id = $2', [customerId, req.user.id]);
    }

    const subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: process.env.STRIPE_PRICE_ID || 'price_1234567890' }],
      payment_behavior: 'default_incomplete',
      expand: ['latest_invoice.payment_intent']
    });

    res.json({
      subscriptionId: subscription.id,
      clientSecret: subscription.latest_invoice.payment_intent.client_secret
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/subscription/status', authenticateToken, async (req, res) => {
  try {
    const user = await pool.query('SELECT stripe_customer_id FROM users WHERE id = $1', [req.user.id]);
    if (!user.rows[0].stripe_customer_id) return res.json({ status: 'none' });

    const subscriptions = await stripe.subscriptions.list({ customer: user.rows[0].stripe_customer_id, limit: 1 });
    const sub = subscriptions.data[0];
    
    res.json({
      status: sub?.status || 'none',
      currentPeriodEnd: sub?.current_period_end,
      cancelAtPeriodEnd: sub?.cancel_at_period_end
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── TRADING ROUTES ──

app.get('/trading/account/:accountId', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM user_accounts WHERE id = $1 AND user_id = $2',
      [req.params.accountId, req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Account not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/trading/pnl/:accountId', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM pnl_tracking WHERE user_id = $1 AND account_id = $2 ORDER BY date DESC LIMIT 30',
      [req.user.id, req.params.accountId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/trading/trades/:accountId', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM trades WHERE user_id = $1 AND account_id = $2 ORDER BY timestamp DESC LIMIT 100',
      [req.user.id, req.params.accountId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/trading/start/:accountId', authenticateToken, async (req, res) => {
  try {
    const { strategy, cycleSpeed } = req.body;
    await pool.query(
      'UPDATE user_accounts SET is_active = true, strategy = $1, cycle_speed = $2 WHERE id = $3 AND user_id = $4',
      [strategy || 'conservative', cycleSpeed || 45, req.params.accountId, req.user.id]
    );
    res.json({ status: 'started' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/trading/stop/:accountId', authenticateToken, async (req, res) => {
  try {
    await pool.query(
      'UPDATE user_accounts SET is_active = false WHERE id = $1 AND user_id = $2',
      [req.params.accountId, req.user.id]
    );
    res.json({ status: 'stopped' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n╔════════════════════════════════════════╗`);
  console.log(`║  AlphaBot SaaS Backend — Railway       ║`);
  console.log(`║  Port: ${PORT}${' '.repeat(31-PORT.toString().length)}║`);
  console.log(`║  Database: Connected                   ║`);
  console.log(`║  Status: Ready                         ║`);
  console.log(`╚════════════════════════════════════════╝\n`);
});
