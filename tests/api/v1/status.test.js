import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import { createRequire } from 'node:module';
import path from 'node:path';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

const require = createRequire(import.meta.url);
const nextBin = require.resolve('next/dist/bin/next');

/**
 * Carrega variáveis de um arquivo .env sem sobrescrever variáveis já definidas.
 */
function loadEnvDefaults(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const content = fs.readFileSync(filePath, 'utf8');
  const env = {};

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const separatorIndex = line.indexOf('=');
    if (separatorIndex === -1) continue;

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();
    env[key] = value;
  }

  return env;
}

/**
 * Reserva temporariamente a porta 0 no loopback para obter uma porta livre.
 */
function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close((err) => {
        if (err) return reject(err);
        resolve(address.port);
      });
    });
  });
}

/**
 * Aguarda o servidor HTTP responder, falhando rápido se o processo encerrar antes.
 */
async function waitForServer(baseUrl, childProcess, stderrChunks) {
  const deadline = Date.now() + 20000;

  while (Date.now() < deadline) {
    if (childProcess.exitCode !== null) {
      throw new Error(
        `Servidor Next.js encerrou inesperadamente (código ${childProcess.exitCode}):\n${stderrChunks.join('')}`
      );
    }

    try {
      const response = await fetch(baseUrl);
      if (response.ok || response.status >= 400) {
        return;
      }
    } catch {
      // Servidor ainda iniciando; tenta novamente após breve pausa.
    }

    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  throw new Error(
    `Tempo esgotado aguardando o servidor em ${baseUrl}:\n${stderrChunks.join('')}`
  );
}

/**
 * Encerra o processo do servidor de produção e aguarda sua finalização.
 */
function stopServer(childProcess) {
  if (!childProcess || childProcess.exitCode !== null) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const forceKillTimer = setTimeout(() => {
      if (childProcess.exitCode === null) {
        childProcess.kill('SIGKILL');
      }
    }, 5000);

    childProcess.once('exit', () => {
      clearTimeout(forceKillTimer);
      resolve();
    });

    childProcess.kill('SIGTERM');
  });
}

/**
 * Cria um cliente PostgreSQL conectado diretamente ao banco real de testes.
 */
function createDatabaseClient(env) {
  if (env.POSTGRES_HOST) {
    return new Client({
      host: env.POSTGRES_HOST,
      port: Number(env.POSTGRES_PORT || 5432),
      user: env.POSTGRES_USER,
      database: env.POSTGRES_DB,
      password: env.POSTGRES_PASSWORD,
      ssl: env.POSTGRES_SSL === 'true' ? { rejectUnauthorized: false } : false,
    });
  }

  return new Client({
    connectionString: env.DATABASE_URL,
    ssl: env.POSTGRES_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });
}

describe('GET /api/v1/status (E2E)', () => {
  let serverProcess;
  let dbClient;
  let baseUrl;

  beforeAll(async () => {
    const envDefaults = loadEnvDefaults(
      path.resolve(process.cwd(), '.env.development')
    );
    const testEnv = { ...envDefaults, ...process.env };

    dbClient = createDatabaseClient(testEnv);
    await dbClient.connect();

    const port = await getAvailablePort();
    baseUrl = `http://127.0.0.1:${port}`;
    const stderrChunks = [];

    serverProcess = spawn(
      process.execPath,
      [nextBin, 'start', '-p', String(port), '-H', '127.0.0.1'],
      {
        env: testEnv,
        stdio: ['ignore', 'ignore', 'pipe'],
      }
    );

    serverProcess.stderr.on('data', (chunk) => {
      stderrChunks.push(chunk.toString());
    });

    try {
      await waitForServer(baseUrl, serverProcess, stderrChunks);
    } catch (error) {
      await stopServer(serverProcess);
      await dbClient.end();
      throw error;
    }
  });

  afterAll(async () => {
    await stopServer(serverProcess);
    if (dbClient) {
      await dbClient.end();
    }
  });

  test('retorna status 200, data atual e métricas reais do banco de dados', async () => {
    const requestStartedAt = Date.now();
    const response = await fetch(`${baseUrl}/api/v1/status`);
    const requestFinishedAt = Date.now();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');

    const body = await response.json();

    expect(body.updated_at).toBeDefined();
    const parsedUpdatedAt = new Date(body.updated_at);
    expect(parsedUpdatedAt.toISOString()).toBe(body.updated_at);
    expect(parsedUpdatedAt.getTime()).toBeGreaterThanOrEqual(
      requestStartedAt - 1000
    );
    expect(parsedUpdatedAt.getTime()).toBeLessThanOrEqual(
      requestFinishedAt + 1000
    );

    const dbMetricsResult = await dbClient.query(`
      SELECT
        current_setting('server_version') AS version,
        current_setting('max_connections')::int AS max_connections;
    `);
    const expectedDb = dbMetricsResult.rows[0];

    expect(body.dependencies?.database).toBeDefined();
    expect(body.dependencies.database.version).toBe(expectedDb.version);
    expect(body.dependencies.database.version).toBe('19.0');
    expect(body.dependencies.database.max_connections).toBe(
      expectedDb.max_connections
    );
    expect(
      Number.isInteger(body.dependencies.database.opened_connections)
    ).toBe(true);
    expect(
      body.dependencies.database.opened_connections
    ).toBeGreaterThanOrEqual(2);
  });

  test('teste novo sem expect para validar regra do Vitest no ESLint', async () => {
    await fetch(`${baseUrl}/api/v1/status`);
  });
});
