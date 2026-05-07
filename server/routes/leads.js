const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// All lead routes require authentication
router.use(auth);

// ─────────────────────────────────────────────
// GET /api/leads
// Query params: status, source, assigned_to, search, sort, order
// ─────────────────────────────────────────────
router.get('/', async (req, res) => {
  const { status, source, assigned_to, search, sort = 'created_at', order = 'desc' } = req.query;

  try {
    const conditions = [];
    const params = [];
    let idx = 1;

    if (status) {
      conditions.push(`l.status = $${idx++}`);
      params.push(status);
    }
    if (source) {
      conditions.push(`l.source = $${idx++}`);
      params.push(source);
    }
    if (assigned_to) {
      conditions.push(`l.assigned_to = $${idx++}`);
      params.push(parseInt(assigned_to));
    }
    if (search) {
      conditions.push(`(l.name ILIKE $${idx} OR l.company ILIKE $${idx} OR l.email ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    // Whitelist sort columns to prevent SQL injection
    const sortMap = {
      created_at: 'l.created_at',
      updated_at: 'l.updated_at',
      deal_value: 'l.deal_value',
      name: 'l.name',
      status: 'l.status',
    };
    const sortCol = sortMap[sort] || 'l.created_at';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

    const query = `
      SELECT
        l.*,
        u.name  AS assigned_name,
        u.email AS assigned_email,
        COUNT(n.id)::int AS note_count
      FROM leads l
      LEFT JOIN users u ON l.assigned_to = u.id
      LEFT JOIN notes n ON l.id = n.lead_id
      ${where}
      GROUP BY l.id, u.name, u.email
      ORDER BY ${sortCol} ${sortOrder}
    `;

    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('GET /leads error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─────────────────────────────────────────────
// POST /api/leads - create a new lead
// ─────────────────────────────────────────────
router.post('/', async (req, res) => {
  const { name, company, email, phone, source, assigned_to, status, deal_value } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Lead name is required' });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO leads (name, company, email, phone, source, assigned_to, status, deal_value)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        name.trim(),
        company || null,
        email || null,
        phone || null,
        source || null,
        assigned_to || null,
        status || 'New',
        parseFloat(deal_value) || 0,
      ]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('POST /leads error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─────────────────────────────────────────────
// GET /api/leads/:id - get single lead with assigned user
// ─────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT l.*, u.name AS assigned_name, u.email AS assigned_email
       FROM leads l
       LEFT JOIN users u ON l.assigned_to = u.id
       WHERE l.id = $1`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Lead not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ─────────────────────────────────────────────
// PUT /api/leads/:id - update lead
// ─────────────────────────────────────────────
router.put('/:id', async (req, res) => {
  const { name, company, email, phone, source, assigned_to, status, deal_value } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Lead name is required' });
  }

  try {
    const { rows } = await pool.query(
      `UPDATE leads
       SET name=$1, company=$2, email=$3, phone=$4, source=$5,
           assigned_to=$6, status=$7, deal_value=$8
       WHERE id=$9
       RETURNING *`,
      [
        name.trim(),
        company || null,
        email || null,
        phone || null,
        source || null,
        assigned_to || null,
        status,
        parseFloat(deal_value) || 0,
        req.params.id,
      ]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Lead not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error('PUT /leads error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─────────────────────────────────────────────
// DELETE /api/leads/:id
// ─────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM leads WHERE id = $1', [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Lead not found' });
    res.json({ message: 'Lead deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ─────────────────────────────────────────────
// GET /api/leads/:id/notes
// ─────────────────────────────────────────────
router.get('/:id/notes', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT n.*, u.name AS created_by_name
       FROM notes n
       LEFT JOIN users u ON n.created_by = u.id
       WHERE n.lead_id = $1
       ORDER BY n.created_at DESC`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ─────────────────────────────────────────────
// POST /api/leads/:id/notes
// ─────────────────────────────────────────────
router.post('/:id/notes', async (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'Note content is required' });
  }

  try {
    // Verify lead exists
    const lead = await pool.query('SELECT id FROM leads WHERE id = $1', [req.params.id]);
    if (lead.rows.length === 0) return res.status(404).json({ error: 'Lead not found' });

    const { rows } = await pool.query(
      `INSERT INTO notes (lead_id, content, created_by) VALUES ($1,$2,$3) RETURNING *`,
      [req.params.id, content.trim(), req.user.id]
    );

    // Return note with creator name
    const { rows: fullNote } = await pool.query(
      `SELECT n.*, u.name AS created_by_name
       FROM notes n LEFT JOIN users u ON n.created_by = u.id
       WHERE n.id = $1`,
      [rows[0].id]
    );

    res.status(201).json(fullNote[0]);
  } catch (err) {
    console.error('POST note error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─────────────────────────────────────────────
// DELETE /api/leads/:id/notes/:noteId
// ─────────────────────────────────────────────
router.delete('/:id/notes/:noteId', async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM notes WHERE id = $1 AND lead_id = $2',
      [req.params.noteId, req.params.id]
    );
    if (rowCount === 0) return res.status(404).json({ error: 'Note not found' });
    res.json({ message: 'Note deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
