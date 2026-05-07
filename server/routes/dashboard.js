const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/dashboard
router.get('/', async (req, res) => {
  try {
    // Aggregate lead stats
    const { rows: [stats] } = await pool.query(`
      SELECT
        COUNT(*)::int                                                          AS total_leads,
        COUNT(CASE WHEN status = 'New'           THEN 1 END)::int             AS new_leads,
        COUNT(CASE WHEN status = 'Contacted'     THEN 1 END)::int             AS contacted_leads,
        COUNT(CASE WHEN status = 'Qualified'     THEN 1 END)::int             AS qualified_leads,
        COUNT(CASE WHEN status = 'Proposal Sent' THEN 1 END)::int             AS proposal_leads,
        COUNT(CASE WHEN status = 'Won'           THEN 1 END)::int             AS won_leads,
        COUNT(CASE WHEN status = 'Lost'          THEN 1 END)::int             AS lost_leads,
        COALESCE(SUM(deal_value), 0)::float                                    AS total_deal_value,
        COALESCE(SUM(CASE WHEN status = 'Won' THEN deal_value END), 0)::float AS won_deal_value
      FROM leads
    `);

    // 5 most recent leads
    const { rows: recentLeads } = await pool.query(`
      SELECT l.id, l.name, l.company, l.status, l.deal_value, l.created_at,
             u.name AS assigned_name
      FROM leads l
      LEFT JOIN users u ON l.assigned_to = u.id
      ORDER BY l.created_at DESC
      LIMIT 5
    `);

    // Breakdown by source
    const { rows: leadsBySource } = await pool.query(`
      SELECT COALESCE(source, 'Unknown') AS source, COUNT(*)::int AS count
      FROM leads
      GROUP BY source
      ORDER BY count DESC
    `);

    // Breakdown by salesperson (top 5)
    const { rows: leadsByRep } = await pool.query(`
      SELECT u.name, COUNT(l.id)::int AS lead_count,
             COALESCE(SUM(l.deal_value),0)::float AS pipeline_value
      FROM users u
      LEFT JOIN leads l ON l.assigned_to = u.id
      GROUP BY u.id, u.name
      ORDER BY lead_count DESC
      LIMIT 5
    `);

    res.json({ stats, recentLeads, leadsBySource, leadsByRep });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
