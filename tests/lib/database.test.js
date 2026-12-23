import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { getDatabaseConfig } from '../../app/lib/database';

const MANAGED_ENV_KEYS = [
  'DATABASE_URL',
  'POSTGRES_HOST',
  'POSTGRES_PORT',
  'POSTGRES_USER',
  'POSTGRES_DB',
  'POSTGRES_PASSWORD',
  'POSTGRES_SSL',
  'VERCEL',
];

describe('getDatabaseConfig', () => {
  let savedEnv;

  beforeEach(() => {
    savedEnv = {};
    for (const key of MANAGED_ENV_KEYS) {
      savedEnv[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of MANAGED_ENV_KEYS) {
      if (savedEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = savedEnv[key];
      }
    }
  });

  test('prefere DATABASE_URL quando ela e POSTGRES_HOST estão definidas', () => {
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/local_db';
    process.env.POSTGRES_HOST = 'other-host';
    process.env.POSTGRES_USER = 'other-user';

    expect(getDatabaseConfig()).toEqual({
      connectionString: 'postgresql://user:pass@localhost:5432/local_db',
      ssl: false,
    });
  });

  test('habilita SSL automaticamente quando DATABASE_URL usa sslmode=require', () => {
    process.env.DATABASE_URL =
      'postgresql://user:pass@ep-example.aws.neon.tech/neondb?sslmode=require';

    expect(getDatabaseConfig()).toEqual({
      connectionString:
        'postgresql://user:pass@ep-example.aws.neon.tech/neondb?sslmode=require',
      ssl: true,
    });
  });

  test('habilita SSL na Vercel mesmo sem sslmode na DATABASE_URL', () => {
    process.env.DATABASE_URL =
      'postgresql://user:pass@ep-example.aws.neon.tech/neondb';
    process.env.VERCEL = '1';

    expect(getDatabaseConfig()).toEqual({
      connectionString:
        'postgresql://user:pass@ep-example.aws.neon.tech/neondb',
      ssl: true,
    });
  });

  test('usa rejectUnauthorized: false quando POSTGRES_SSL=true', () => {
    process.env.DATABASE_URL =
      'postgresql://user:pass@ep-example.aws.neon.tech/neondb';
    process.env.POSTGRES_SSL = 'true';

    expect(getDatabaseConfig()).toEqual({
      connectionString:
        'postgresql://user:pass@ep-example.aws.neon.tech/neondb',
      ssl: { rejectUnauthorized: false },
    });
  });

  test('mantém SSL desabilitado quando sslmode=disable', () => {
    process.env.DATABASE_URL =
      'postgresql://user:pass@ep-example.aws.neon.tech/neondb?sslmode=disable';
    process.env.VERCEL = '1';

    expect(getDatabaseConfig()).toEqual({
      connectionString:
        'postgresql://user:pass@ep-example.aws.neon.tech/neondb?sslmode=disable',
      ssl: false,
    });
  });

  test('usa credenciais separadas como fallback quando DATABASE_URL está ausente', () => {
    process.env.POSTGRES_HOST = 'localhost';
    process.env.POSTGRES_PORT = '5433';
    process.env.POSTGRES_USER = 'local_user';
    process.env.POSTGRES_DB = 'local_db';
    process.env.POSTGRES_PASSWORD = 'local_password';

    expect(getDatabaseConfig()).toEqual({
      host: 'localhost',
      port: 5433,
      user: 'local_user',
      database: 'local_db',
      password: 'local_password',
      ssl: false,
    });
  });

  test('lança erro quando nenhuma configuração de banco está definida', () => {
    expect(() => getDatabaseConfig()).toThrow(
      'Configuração de banco ausente: defina DATABASE_URL ou POSTGRES_HOST.'
    );
  });
});
