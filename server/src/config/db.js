import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Keep PostgreSQL DATE columns as date-only strings to avoid timezone shifts
// when the API serializes readings and reports as JSON.
pg.types.setTypeParser(1082, (value) => value);

const connectionString = process.env.DATABASE_URL?.trim();

const pool = new Pool({
  ...(connectionString ? { connectionString } : {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'sweety_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  }),
  // Keep total connections reasonable when multiple serverless instances start.
  max: Number(process.env.DB_POOL_MAX) || 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

export const query = (text, params) => pool.query(text, params);

export const getClient = () => pool.connect();

export default pool;
