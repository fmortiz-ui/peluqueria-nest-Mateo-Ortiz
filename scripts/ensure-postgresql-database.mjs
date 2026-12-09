import 'dotenv/config';
import pg from 'pg';

const url = new URL(process.env.DATABASE_URL);
const databaseName = url.pathname.slice(1);

if (!databaseName) {
  throw new Error('DATABASE_URL must include a database name');
}

if (!/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(databaseName)) {
  throw new Error('Invalid PostgreSQL database name');
}

const admin = new pg.Client({
  host: url.hostname,
  port: Number(url.port || 5432),
  database: 'postgres',
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  ssl: false,
});

await admin.connect();
const result = await admin.query(
  'SELECT 1 FROM pg_database WHERE datname = $1',
  [databaseName],
);

if (!result.rowCount) {
  await admin.query(`CREATE DATABASE ${JSON.stringify(databaseName).replaceAll('"', '')}`);
  console.log(`Base creada: ${databaseName}`);
} else {
  console.log(`Base existente: ${databaseName}`);
}

await admin.end();
