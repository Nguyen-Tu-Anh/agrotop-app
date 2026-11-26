import mysql from 'mysql2/promise';

export function mysqlTypeCast(field, next) {
  // Hibernate maps Java booleans to BIT(1) in the existing MySQL dump.
  // mysql2 otherwise returns Buffer([0]), which JavaScript treats as truthy.
  if (field.type === 'BIT' && field.length === 1) {
    const buffer = field.buffer();
    return buffer === null ? null : buffer[0] !== 0;
  }
  return next();
}

export function databaseConfig(env = process.env) {
  let config;
  if (env.DATABASE_URL) {
    const url = new URL(env.DATABASE_URL);
    if (url.protocol !== 'mysql:') throw new Error('DATABASE_URL must use mysql://');
    config = { host: url.hostname, port: Number(url.port || 3306), user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password), database: decodeURIComponent(url.pathname.slice(1)) };
  } else if (env.DB_HOST && env.DB_NAME && env.DB_USER) {
    config = { host: env.DB_HOST, port: Number(env.DB_PORT || 3306), user: env.DB_USER,
      password: env.DB_PASSWORD || '', database: env.DB_NAME };
  } else {
    const error = new Error('Set DATABASE_URL or DB_HOST, DB_NAME and DB_USER');
    error.code = 'DB_NOT_CONFIGURED';
    throw error;
  }
  return { ...config, charset: 'utf8mb4', waitForConnections: true, connectionLimit: 10,
    connectTimeout: 10000, dateStrings: true, decimalNumbers: true, supportBigNumbers: true,
    bigNumberStrings: true, multipleStatements: false, typeCast: mysqlTypeCast,
    ...(env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: true } } : {}) };
}

export function pool() {
  // A single pool also survives development hot reloads. Connecting is lazy.
  return globalThis.agrotopDatabasePool ||= mysql.createPool(databaseConfig());
}

export async function query(sql, values = [], connection) {
  const [rows] = await (connection || pool()).execute(sql, values);
  return rows;
}

export async function transaction(work) {
  const connection = await pool().getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Callers supply only hard-coded table and column names, never request keys.
export async function insert(table, data, connection) {
  const columns = Object.keys(data);
  const result = await query(`INSERT INTO \`${table}\` (${columns.map(key => `\`${key}\``).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`, Object.values(data), connection);
  return result.insertId;
}

export async function update(table, id, data, connection) {
  const columns = Object.keys(data);
  if (!columns.length) return;
  return query(`UPDATE \`${table}\` SET ${columns.map(key => `\`${key}\` = ?`).join(', ')} WHERE id = ?`, [...Object.values(data), id], connection);
}

export async function closeDatabase() {
  if (globalThis.agrotopDatabasePool) {
    await globalThis.agrotopDatabasePool.end();
    delete globalThis.agrotopDatabasePool;
  }
}
