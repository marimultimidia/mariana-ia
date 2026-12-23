import { Pool } from 'pg';

const globalForDatabase = globalThis;

/**
 * Resolve a configuração de SSL para a conexão com o PostgreSQL.
 */
function getSSLConfig(connectionString) {
  if (process.env.POSTGRES_SSL === 'true') {
    return { rejectUnauthorized: false };
  }

  if (process.env.POSTGRES_SSL === 'false') {
    return false;
  }

  if (connectionString) {
    try {
      const url = new URL(connectionString);
      const sslMode = url.searchParams.get('sslmode');
      const sslParam = url.searchParams.get('ssl');

      if (sslMode === 'disable' || sslParam === 'false' || sslParam === '0') {
        return false;
      }

      if (sslMode === 'no-verify' || sslParam === 'no-verify') {
        return { rejectUnauthorized: false };
      }

      if (sslMode || sslParam === 'true' || sslParam === '1') {
        return true;
      }
    } catch {
      // Ignora URLs inválidas e segue para o fallback abaixo.
    }
  }

  if (process.env.VERCEL) {
    return true;
  }

  return false;
}

/**
 * Monta as opções de conexão do PostgreSQL a partir das variáveis de ambiente.
 */
export function getDatabaseConfig() {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    return {
      connectionString: databaseUrl,
      ssl: getSSLConfig(databaseUrl),
    };
  }

  if (process.env.POSTGRES_HOST) {
    return {
      host: process.env.POSTGRES_HOST,
      port: Number(process.env.POSTGRES_PORT || 5432),
      user: process.env.POSTGRES_USER,
      database: process.env.POSTGRES_DB,
      password: process.env.POSTGRES_PASSWORD,
      ssl: getSSLConfig(),
    };
  }

  throw new Error(
    'Configuração de banco ausente: defina DATABASE_URL ou POSTGRES_HOST.'
  );
}

/**
 * Retorna a instância singleton do pool de conexões com o PostgreSQL.
 */
function getPool() {
  if (!globalForDatabase.postgresPool) {
    globalForDatabase.postgresPool = new Pool(getDatabaseConfig());
  }

  return globalForDatabase.postgresPool;
}

/**
 * Executa uma consulta SQL no PostgreSQL utilizando o pool compartilhado.
 */
export async function query(queryObject, values) {
  return getPool().query(queryObject, values);
}
