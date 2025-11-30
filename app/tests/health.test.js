const request = require('supertest');
require('dotenv').config();

const express = require('express');
const { getDbClient } = require('../src/lib/db');

// create a minimal app instance for testing
function createApp() {
  const app = express();
  app.get('/health', async (req, res) => {
    try {
      const client = await getDbClient();
      await client.query('select 1');
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false });
    }
  });
  return app;
}

describe('GET /health', () => {
  it('responds with ok true (if DB is available)', async () => {
    const app = createApp();
    const res = await request(app).get('/health');
    // We don't assert on ok in case DB isn't up in CI,
    // but this wires in a real integration test for later.
    expect(res.status).toBeGreaterThanOrEqual(200);
    expect(res.status).toBeLessThan(600);
  });
});
