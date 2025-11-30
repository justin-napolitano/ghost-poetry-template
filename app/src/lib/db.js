const { Client } = require('pg');

let client = null;

async function getDbClient() {
  if (client) return client;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL not set');
  }
  client = new Client({ connectionString });
  await client.connect();
  return client;
}

module.exports = { getDbClient };
