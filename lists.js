const router = require('express').Router();
const db     = require('../db/database');
const { requireAuth } = require('../middleware/auth');

// GET /api/lists — get all your lists
router.get('/', requireAuth, (req, res) => {
  const lists = db.prepare(`
    SELECT l.*, COUNT(li.id) as item_count
    FROM user_lists l
    LEFT JOIN list_items li ON li.list_id = l.id
    WHERE l.user_id = ?
    GROUP BY l.id
    ORDER BY l.created_at DESC
  `).all(req.user.id);
  res.json(lists);
});

// POST /api/lists — create list
router.post('/', requireAuth, (req, res) => {
  const { name, description, is_public } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'Name required' });
  const info = db.prepare(
    'INSERT INTO user_lists (user_id, name, description, is_public) VALUES (?, ?, ?, ?)'
  ).run(req.user.id, name.trim().slice(0,60), (description||'').slice(0,200), is_public ? 1 : 0);
  res.status(201).json({ id: info.lastInsertRowid, name: name.trim() });
});

// PATCH /api/lists/:id — rename/update list
router.patch('/:id', requireAuth, (req, res) => {
  const { name, description, is_public } = req.body || {};
  const list = db.prepare('SELECT * FROM user_lists WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!list) return res.status(404).json({ error: 'List not found' });
  db.prepare('UPDATE user_lists SET name=?, description=?, is_public=? WHERE id=?')
    .run(name||list.name, description!==undefined ? description : list.description, is_public!==undefined ? (is_public?1:0) : list.is_public, req.params.id);
  res.json({ success: true });
});

// DELETE /api/lists/:id
router.delete('/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM user_lists WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  res.json({ success: true });
});

// GET /api/lists/:id/items
router.get('/:id/items', requireAuth, (req, res) => {
  const list = db.prepare('SELECT * FROM user_lists WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!list) return res.status(404).json({ error: 'List not found' });
  const items = db.prepare('SELECT * FROM list_items WHERE list_id=? ORDER BY added_at DESC').all(req.params.id);
  res.json({ list, items });
});

// POST /api/lists/:id/items — add to list
router.post('/:id/items', requireAuth, (req, res) => {
  const list = db.prepare('SELECT * FROM user_lists WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!list) return res.status(404).json({ error: 'List not found' });
  const { tmdb_id, media_type, title, poster, year } = req.body || {};
  if (!tmdb_id || !media_type || !title) return res.status(400).json({ error: 'Missing fields' });
  db.prepare(`
    INSERT INTO list_items (list_id, tmdb_id, media_type, title, poster, year)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(list_id, tmdb_id, media_type) DO NOTHING
  `).run(req.params.id, tmdb_id, media_type, title, poster||null, year||null);
  res.status(201).json({ success: true });
});

// DELETE /api/lists/:id/items/:tmdb_id/:media_type
router.delete('/:id/items/:tmdb_id/:media_type', requireAuth, (req, res) => {
  const list = db.prepare('SELECT id FROM user_lists WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!list) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM list_items WHERE list_id=? AND tmdb_id=? AND media_type=?')
    .run(req.params.id, req.params.tmdb_id, req.params.media_type);
  res.json({ success: true });
});

module.exports = router;
