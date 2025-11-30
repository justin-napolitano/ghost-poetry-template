require('dotenv').config();
const express = require('express');
const { getDbClient } = require('./lib/db');

const app = express();
app.use(express.json());

app.get('/health', async (req, res) => {
  try {
    const client = await getDbClient();
    await client.query('select 1');
    res.json({ ok: true });
  } catch (err) {
    console.error('Health check failed', err);
    res.status(500).json({ ok: false, error: 'db-failed' });
  }
});

// Placeholder routes
app.get('/', (req, res) => {
  res.json({ message: 'headleasss app up', docs: '/health, /api/articles, /api/magazines' });
});

app.get('/api/magazines', async (req, res) => {
  const client = await getDbClient();
  const { rows } = await client.query('select * from magazines order by id asc');
  res.json(rows);
});

app.get('/api/articles', async (req, res) => {
  const client = await getDbClient();
  const { rows } = await client.query('select * from articles order by created_at desc limit 50');
  res.json(rows);
});


// Per-magazine ad configuration endpoint
app.get('/api/magazines/:magazineId/ad-config', async (req, res) => {
  const { magazineId } = req.params;
  try {
    const client = await getDbClient();
    const result = await client.query(
      'select id, ad_config from magazines where id = $1 limit 1',
      [magazineId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'magazine-not-found' });
    }
    const row = result.rows[0];
    res.json({
      magazineId: row.id,
      adConfig: row.ad_config || {}
    });
  } catch (err) {
    console.error('ad-config error', err);
    res.status(500).json({ error: 'internal-error' });
  }
});

// Minimal publish-to-ghost stub (implementation left for you)
app.post('/api/magazines/:magazineId/articles/:articleId/publish/ghost', async (req, res) => {
  const { magazineId, articleId } = req.params;
  // TODO: load article + magazine, call Ghost Admin API, update article_targets
  res.json({ ok: true, magazineId, articleId, message: 'stub - implement Ghost publish here' });
});

const port = process.env.APP_PORT || 3000;
app.listen(port, () => {
  console.log(`headleasss app listening on port ${port}`);
});
