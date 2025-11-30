require('dotenv').config();
const express = require('express');
const { getDbClient } = require('./lib/db');
const { createGhostClient, markdownToHtml } = require('./lib/ghost');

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
// Publish an article to Ghost
app.post('/api/magazines/:magazineId/articles/:articleId/publish/ghost', async (req, res) => {
  const { magazineId, articleId } = req.params;

  const client = await getDbClient();

  try {
    // 1) Load magazine
    const magResult = await client.query(
      'select * from magazines where id = $1 limit 1',
      [magazineId]
    );
    if (magResult.rowCount === 0) {
      return res.status(404).json({ error: 'magazine-not-found' });
    }
    const magazine = magResult.rows[0];

    // 2) Load article
    const artResult = await client.query(
      'select * from articles where id = $1 and magazine_id = $2 limit 1',
      [articleId, magazineId]
    );
    if (artResult.rowCount === 0) {
      return res.status(404).json({ error: 'article-not-found' });
    }
    const article = artResult.rows[0];

    // 3) Determine tags and status
    const meta = article.meta || {};
    const metaTags = Array.isArray(meta.tags) ? meta.tags : [];
    const defaultTags = Array.isArray(magazine.default_tags) ? magazine.default_tags : [];

    // Ghost expects tags as objects: { name: 'tag-name' }
    const tags = [...new Set([...defaultTags, ...metaTags])].map(name => ({ name }));

    const ghostStatus = (article.status === 'ready' || article.status === 'published')
      ? 'published'
      : 'draft';

    // 4) Prepare Ghost client & payload
    const ghost = createGhostClient(magazine);
    const html = markdownToHtml(article.body_markdown);

    // Check if we already have a Ghost post for this article
    const targetResult = await client.query(
      `select * from article_targets 
       where article_id = $1 and target = 'ghost' 
       limit 1`,
      [articleId]
    );

    let ghostPost;

    if (targetResult.rowCount === 0 || !targetResult.rows[0].external_id) {
      // 5a) Create new post
      ghostPost = await ghost.posts.add({
        title: article.title,
        slug: article.slug,
        html,
        status: ghostStatus,
        tags,
        custom_excerpt: article.excerpt || undefined
      }, { source: 'html' });
    } else {
      // 5b) Update existing post
      const existing = targetResult.rows[0];

      ghostPost = await ghost.posts.edit({
        id: existing.external_id,
        title: article.title,
        slug: article.slug,
        html,
        status: ghostStatus,
        tags,
        custom_excerpt: article.excerpt || undefined
      }, { source: 'html' });
    }

    // 6) Upsert article_targets row
    await client.query(
      `insert into article_targets (article_id, target, external_id, url, status, last_attempt_at, last_error)
       values ($1, 'ghost', $2, $3, 'published', now(), null)
       on conflict (article_id, target)
       do update set
         external_id = excluded.external_id,
         url = excluded.url,
         status = excluded.status,
         last_attempt_at = excluded.last_attempt_at,
         last_error = excluded.last_error`,
      [articleId, ghostPost.id, ghostPost.url]
    );

    // 7) Optionally bump article.status to 'published'
    if (article.status !== 'published') {
      await client.query(
        'update articles set status = $1, updated_at = now() where id = $2',
        ['published', articleId]
      );
    }

    res.json({
      ok: true,
      ghostPostId: ghostPost.id,
      ghostUrl: ghostPost.url,
      status: ghostPost.status
    });
  } catch (err) {
    console.error('Ghost publish error', err);

    // attempt to record failure in article_targets
    try {
      await client.query(
        `insert into article_targets (article_id, target, status, last_attempt_at, last_error)
         values ($1, 'ghost', 'failed', now(), $2)
         on conflict (article_id, target)
         do update set
           status = 'failed',
           last_attempt_at = excluded.last_attempt_at,
           last_error = excluded.last_error`,
        [articleId, String(err.message || err)]
      );
    } catch (inner) {
      console.error('Failed to record article_targets failure', inner);
    }

    res.status(500).json({ error: 'ghost-publish-failed' });
  }
});

const port = process.env.APP_PORT || 3000;
app.listen(port, () => {
  console.log(`headleasss app listening on port ${port}`);
});
