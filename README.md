# headleasss-template

This is a starter template for your **headleasss media** stack:

- Self-hosted **Ghost** for a magazine (e.g. a poetry journal)
- A **Node.js app** for orchestration (magazines, articles, publish to Ghost)
- **Postgres** as the canonical store for articles and magazines
- **MySQL** for Ghost
- Idempotent **DB migrations**
- A basic **test setup** (Jest + Supertest)
- Docker Compose to run everything on a single box (e.g. DigitalOcean droplet)

Clone or unzip this, copy `.env.example` to `.env`, adjust values, and then:

```bash
docker compose up --build
```

The app will be available on `http://localhost:3000` (or mapped in Docker),
and Ghost will be on `http://localhost:2368` (internal default).


## Ads

There is a basic ads configuration system wired in:

- Per-magazine `ad_config` JSONB field in Postgres
- Public endpoint: `GET /api/magazines/:magazineId/ad-config`

See `docs/ADS.md` for details on how to use this with your Ghost theme.
