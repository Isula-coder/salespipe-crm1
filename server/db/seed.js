require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./index');
const fs = require('fs');
const path = require('path');

async function seed() {
  const client = await pool.connect();

  try {
    console.log('🌱 Starting database seed...\n');

    // Run schema
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await client.query(schema);
    console.log('✅ Schema created');

    // Hash password once (same password for all test users: password123)
    const hash = await bcrypt.hash('password123', 10);

    // Create users
    const { rows: users } = await client.query(`
      INSERT INTO users (name, email, password_hash, role) VALUES
        ('Admin User',    'admin@example.com', $1, 'admin'),
        ('Sarah Johnson', 'sarah@example.com', $1, 'salesperson'),
        ('Mike Chen',     'mike@example.com',  $1, 'salesperson'),
        ('Emma Davis',    'emma@example.com',  $1, 'salesperson')
      RETURNING id, name
    `, [hash]);

    console.log('✅ Users created:', users.map(u => u.name).join(', '));

    const [admin, sarah, mike, emma] = users;

    // Sample leads: [name, company, email, phone, source, assigned_to, status, deal_value]
    const leads = [
      ['John Smith',      'Acme Corp',         'john@acme.com',         '+1-555-0101', 'Website',    sarah.id, 'New',           15000],
      ['Lisa Park',       'TechFlow Inc',      'lisa@techflow.com',     '+1-555-0102', 'LinkedIn',   mike.id,  'Contacted',     42000],
      ['David Miller',    'Bright Solutions',  'david@bright.com',      '+1-555-0103', 'Referral',   sarah.id, 'Qualified',     28000],
      ['Anna White',      'NextGen Labs',      'anna@nextgen.com',      '+1-555-0104', 'Cold Email', emma.id,  'Proposal Sent', 95000],
      ['Robert Brown',    'Global Ventures',   'robert@global.com',     '+1-555-0105', 'Event',      mike.id,  'Won',          120000],
      ['Jennifer Lee',    'Sunrise Tech',      'jen@sunrise.com',       '+1-555-0106', 'Website',    sarah.id, 'Lost',          35000],
      ['Carlos Mendez',   'Quantum Systems',   'carlos@quantum.com',    '+1-555-0107', 'LinkedIn',   emma.id,  'New',           67000],
      ['Rachel Green',    'Blue Horizon',      'rachel@bluehorizon.com','+1-555-0108', 'Referral',   mike.id,  'Contacted',     22000],
      ['Thomas Wilson',   'Pinnacle Corp',     'tom@pinnacle.com',      '+1-555-0109', 'Event',      sarah.id, 'Qualified',     88000],
      ['Sophie Turner',   'Vertex Solutions',  'sophie@vertex.com',     '+1-555-0110', 'Cold Email', emma.id,  'Won',           54000],
      ['James Carter',    'OmniTech',          'james@omnitech.com',    '+1-555-0111', 'LinkedIn',   mike.id,  'New',           31000],
      ['Priya Sharma',    'DataVault Inc',     'priya@datavault.com',   '+1-555-0112', 'Referral',   emma.id,  'Proposal Sent', 76000],
    ];

    const leadIds = [];
    for (const [name, company, email, phone, source, assigned_to, status, deal_value] of leads) {
      const { rows } = await client.query(`
        INSERT INTO leads (name, company, email, phone, source, assigned_to, status, deal_value)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id
      `, [name, company, email, phone, source, assigned_to, status, deal_value]);
      leadIds.push(rows[0].id);
    }

    console.log(`✅ ${leads.length} sample leads created`);

    // Add notes to first 6 leads
    const sampleNotes = [
      { content: 'Initial outreach sent. Waiting for reply.', user: admin.id },
      { content: 'Had a 30-minute discovery call. Very interested in Q3 rollout. Scheduled a follow-up.', user: sarah.id },
      { content: 'Sent product brochure and case studies via email.', user: mike.id },
      { content: 'Demo completed. Client loved the reporting features. Sending custom proposal this week.', user: emma.id },
      { content: 'Contract signed! Onboarding scheduled for next Monday.', user: mike.id },
      { content: 'Client went with a competitor due to pricing. Will revisit in 6 months.', user: sarah.id },
    ];

    for (let i = 0; i < sampleNotes.length; i++) {
      await client.query(
        'INSERT INTO notes (lead_id, content, created_by) VALUES ($1,$2,$3)',
        [leadIds[i], sampleNotes[i].content, sampleNotes[i].user]
      );
    }

    console.log('✅ Sample notes added');

    console.log('\n🎉 Database seeded successfully!\n');
    console.log('─────────────────────────────');
    console.log('Test credentials:');
    console.log('  Email:    admin@example.com');
    console.log('  Password: password123');
    console.log('─────────────────────────────\n');

  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
