# Local Setup

## Prereqs

- Docker + Docker Compose
- Node.js 18+ (only needed if you want to run the app outside Docker)
- A Postgres client (optional, for manual inspection)

## Steps

1. Copy the example env file:

```bash
cp .env.example .env
```

2. Start the stack:

```bash
docker compose up --build
```

This will start:

- `postgres` on port 5432 (inside Docker network)
- `ghost-mysql` for Ghost's data
- `ghost` on port 2368
- `app` on port 3000

3. The app will run migrations on startup. You can also run them manually:

```bash
docker compose run --rm app npm run migrate
```

4. Visit:

- `http://localhost:3000/health` → app health endpoint
- `http://localhost:2368/` → Ghost admin (configure site, create admin user)

## Directory Layout

- `app/` – Node.js app (Express, DB, publish endpoints)
- `db/migrations/` – SQL migrations for Postgres
- `ghost/` – Ghost content volume (themes, images, etc.)
- `scripts/` – helper scripts
- `docs/` – extra documentation
