require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const helmet    = require('helmet');
const rateLimit = require('express-rate-limit');
const path      = require('path');

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(cors({ origin: process.env.FRONTEND_URL || '*', credentials: true }));
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true }));

const globalLimit = rateLimit({ windowMs: 15*60*1000, max: 500, standardHeaders: true, legacyHeaders: false });
const authLimit   = rateLimit({ windowMs: 15*60*1000, max: 20,  message: { error: 'Too many auth attempts.' } });

app.use('/api/', globalLimit);
app.use('/api/auth/', authLimit);

app.use('/api/auth',      require('./routes/auth'));
app.use('/api/watchlist', require('./routes/watchlist'));
app.use('/api/history',   require('./routes/history'));
app.use('/api/ratings',   require('./routes/ratings'));
app.use('/api/lists',     require('./routes/lists'));
app.use('/api/profile',   require('./routes/profile'));
app.use('/api/tmdb',      require('./routes/tmdb'));

app.get('/api/health', (req, res) => res.json({ status:'ok', uptime: process.uptime(), ts: Date.now() }));

const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));
app.get('*', (req, res) => res.sendFile(path.join(frontendPath, 'index.html')));

app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Server error' }); });

app.listen(PORT, () => {
  console.log(`\n🎬 StreamVault running on http://localhost:${PORT}\n`);
});
process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT',  () => process.exit(0));
