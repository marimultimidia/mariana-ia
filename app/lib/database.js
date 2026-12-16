import { Pool } from 'pg';

const globalForDatabase = globalThis;

/**
 * Resolve a configuração de SSL para a conexão com o PostgreSQL.
 */
function getSSLConfig() {
  if (process.env.POSTGRES_SSL === 'true') {
    return { rejectUnauthorized: false };
  }

  return false;
}

/**
 * Monta as opções de conexão do PostgreSQL a partir das variáveis de ambiente.
 */
export function getDatabaseConfig() {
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

  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: getSSLConfig(),
    };
  }

  throw new Error(
    'Configuração de banco ausente: defina POSTGRES_HOST ou DATABASE_URL.'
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
