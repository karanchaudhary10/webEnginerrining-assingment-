import 'dotenv/config';
import { execSync } from 'node:child_process';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const { Pool } = pg;

async function ensureTestDatabase(url) {
  const databaseUrl = new URL(url);
  const databaseName = decodeURIComponent(databaseUrl.pathname.slice(1));

  if (!databaseName.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must target a database ending in "_test"');
  }

  databaseUrl.pathname = '/postgres';
  const pool = new Pool({ connectionString: databaseUrl.toString() });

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

async function resetTestSchema(url) {
  const pool = new Pool({ connectionString: url });

  try {
    await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  } finally {
    await pool.end();
  }
}

export async function resetTestDb() {
  const url =
    process.env.TEST_DATABASE_URL ??
    'postgres://users:users@127.0.0.1:5432/users_api_test';

  await ensureTestDatabase(url);
  await resetTestSchema(url);

  execSync('npx prisma migrate deploy', {
    env: {
      ...process.env,
      DATABASE_URL: url,
    },
    stdio: 'inherit',
  });

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url }),
  });

  await prisma.user.deleteMany();

  return prisma;
}