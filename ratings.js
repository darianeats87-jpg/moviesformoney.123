const router = require('express').Router();
const db     = require('../db/database');
const { requireAuth } = require('../middleware/auth');

// GET /api/ratings/:tmdb_id/:media_type — get your rating
router.get('/:tmdb_id/:media_type', requireAuth, (req, res) => {
  const row = db.prepare(
    'SELECT rating FROM user_ratings WHERE user_id=? AND tmdb_id=? AND media_type=?'
  ).get(req.user.id, req.params.tmdb_id, req.params.media_type);
  res.json(row || null);
});

// POST /api/ratings — set rating (1-5)
router.post('/', requireAuth, (req, res) => {
  const { tmdb_id, media_type, rating } = req.body || {};
  if (!tmdb_id || !media_type || !rating) return res.status(400).json({ error: 'Missing fields' });
  if (rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be 1-5' });
  db.prepare(`
    INSERT INTO user_ratings (user_id, tmdb_id, media_type, rating)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, tmdb_id, media_type) DO UPDATE SET rating=excluded.rating, rated_at=strftime('%s','now')
  `).run(req.user.id, tmdb_id, media_type, rating);
  res.json({ success: true });
});

// DELETE /api/ratings/:tmdb_id/:media_type
router.delete('/:tmdb_id/:media_type', requireAuth, (req, res) => {
  db.prepare('DELETE FROM user_ratings WHERE user_id=? AND tmdb_id=? AND media_type=?')
    .run(req.user.id, req.params.tmdb_id, req.params.media_type);
  res.json({ success: true });
});

// GET /api/ratings — all your ratings
router.get('/', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM user_ratings WHERE user_id=? ORDER BY rated_at DESC').all(req.user.id);
  res.json(rows);
});

module.exports = router;
