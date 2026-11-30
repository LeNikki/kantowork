import path from 'path';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const portValue = process.env.PGPORT ? parseInt(process.env.PGPORT, 10) : 5433;

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: isNaN(portValue) ? 5433 : portValue,
  user: process.env.PGUSER || process.env.POSTGRES_USER,
  password: process.env.PGPASSWORD || process.env.POSTGRES_PASSWORD,
  database: process.env.PGDATABASE || process.env.POSTGRES_DB,
  options: '-c search_path=kantowork,public',
});

pool.on('error', (err: Error) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

export default pool;

