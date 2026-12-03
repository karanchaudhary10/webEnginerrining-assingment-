import 'dotenv/config';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPrisma } from '../../src/db/prisma.js';
import { createPool } from '../../src/db/pool.js';

const MIGRATIONS_DIR = fileURLToPath(
  new URL('../../prisma/migrations/', import.meta.url),
);

async function ensureTestDatabase(url) {
  const databaseUrl = new URL(url);
  const databaseName = decodeURIComponent(databaseUrl.pathname.slice(1));

  if (!databaseName.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must target a database ending in "_test"');
  }

  databaseUrl.pathname = '/postgres';
  const pool = createPool(databaseUrl.toString());

  try {
    const { rows } = await pool.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [databaseName],
    );

    if (rows.length === 0) {
      const quotedName = `"${databaseName.replace(/"/g, '""')}"`;
      await pool.query(`CREATE DATABASE ${quotedName}`);
    }
  } finally {
    await pool.end();
  }
}

export async function resetTestDb() {
  const databaseUrl = process.env.TEST_DATABASE_URL
    ?? 'postgres://users:users@127.0.0.1:5432/users_api_test';

  await ensureTestDatabase(databaseUrl);
  process.env.DATABASE_URL = databaseUrl;

  const pool = createPool(databaseUrl);
  try {
    await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    const migrations = (await readdir(MIGRATIONS_DIR, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const migration of migrations) {
      const sql = await readFile(
        path.join(MIGRATIONS_DIR, migration.name, 'migration.sql'),
        'utf8',
      );
      await pool.query(sql);
    }
  } finally {
    await pool.end();
  }

  return createPrisma();
}
