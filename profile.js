const router = require('express').Router();
const db     = require('../db/database');
const { requireAuth } = require('../middleware/auth');

// GET /api/profile/stats — watch stats for profile page
router.get('/stats', requireAuth, (req, res) => {
  const uid = req.user.id;

  const totalWatched = db.prepare(`
    SELECT COUNT(DISTINCT tmdb_id || media_type) as count FROM watch_history WHERE user_id=?
  `).get(uid);

  const totalTime = db.prepare(`
    SELECT COALESCE(SUM(timestamp_s), 0) as seconds FROM watch_history WHERE user_id=?
  `).get(uid);

  const movieCount = db.prepare(`
    SELECT COUNT(*) as count FROM watch_history WHERE user_id=? AND media_type='movie' AND progress > 80
  `).get(uid);

  const tvCount = db.prepare(`
    SELECT COUNT(DISTINCT tmdb_id) as count FROM watch_history WHERE user_id=? AND media_type='tv'
  `).get(uid);

  const watchlistCount = db.prepare(`
    SELECT COUNT(*) as count FROM watchlist WHERE user_id=?
  `).get(uid);

  const recentActivity = db.prepare(`
    SELECT title, media_type, progress, timestamp_s, duration_s, watched_at, poster
    FROM watch_history WHERE user_id=?
    ORDER BY watched_at DESC LIMIT 5
  `).all(uid);

  const topRated = db.prepare(`
    SELECT * FROM user_ratings WHERE user_id=? ORDER BY rated_at DESC LIMIT 10
  `).all(uid);

  // Member since
  const user = db.prepare('SELECT created_at, username, avatar FROM users WHERE id=?').get(uid);

  res.json({
    username:       user.username,
    avatar:         user.avatar,
    member_since:   user.created_at,
    total_watched:  totalWatched.count,
    total_seconds:  Math.round(totalTime.seconds),
    movies_finished:movieCount.count,
    shows_watched:  tvCount.count,
    watchlist_count:watchlistCount.count,
    recent_activity:recentActivity,
    top_rated:      topRated,
  });
});

// PATCH /api/profile — update username/avatar/theme
router.patch('/', requireAuth, (req, res) => {
  const { username, avatar, theme } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  try {
    db.prepare('UPDATE users SET username=?, avatar=?, theme=? WHERE id=?')
      .run(username||user.username, avatar!==undefined?avatar:user.avatar, theme||user.theme, req.user.id);
    res.json({ success: true });
  } catch(e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ error: 'Username taken' });
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
