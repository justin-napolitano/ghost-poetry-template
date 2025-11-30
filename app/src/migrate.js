require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { getDbClient } = require('./lib/db');

async function ensureMigrationsTable(client) {
  await client.query(`
    create table if not exists schema_migrations (
      id serial primary key,
      version text not null unique,
      applied_at timestamptz not null default now()
    );
  `);
}

async function getAppliedVersions(client) {
  const res = await client.query('select version from schema_migrations');
  return new Set(res.rows.map(r => r.version));
}

async function applyMigration(client, version, sql) {
  console.log('Applying migration', version);
  await client.query('begin');
  try {
    await client.query(sql);
    await client.query('insert into schema_migrations (version) values ($1)', [version]);
    await client.query('commit');
  } catch (err) {
    await client.query('rollback');
    console.error('Failed migration', version, err);
    throw err;
  }
}

async function main() {
  const client = await getDbClient();
  await ensureMigrationsTable(client);

  const applied = await getAppliedVersions(client);
  const migrationsDir = path.join(__dirname, '..', 'db', 'migrations');
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const version = file.replace(/\.sql$/, '');
    if (applied.has(version)) {
      console.log('Skipping already applied migration', version);
      continue;
    }
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    await applyMigration(client, version, sql);
  }

  console.log('All migrations applied');
  await client.end();
}

main().catch(err => {
  console.error('Migration failed', err);
  process.exit(1);
});
