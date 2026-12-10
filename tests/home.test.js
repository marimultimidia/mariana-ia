import { spawn } from 'node:child_process';
import net from 'node:net';
import { createRequire } from 'node:module';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

const require = createRequire(import.meta.url);
const nextBin = require.resolve('next/dist/bin/next');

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

describe('Servidor de produção Next.js', () => {
  let serverProcess;
  let baseUrl;

  beforeAll(async () => {
    const port = await getAvailablePort();
    baseUrl = `http://127.0.0.1:${port}`;
    const stderrChunks = [];

    serverProcess = spawn(
      process.execPath,
      [nextBin, 'start', '-p', String(port), '-H', '127.0.0.1'],
      {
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
      throw error;
    }
  });

  afterAll(async () => {
    await stopServer(serverProcess);
  });

  test('GET / retorna status 200 e exibe "Em construção"', async () => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();
    const mainContent = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? '';

    expect(response.status).toBe(200);
    expect(mainContent).toContain('Em construção');
  });

  test('GET /endereco-que-nao-existe retorna status 404', async () => {
    const response = await fetch(`${baseUrl}/endereco-que-nao-existe`);

    expect(response.status).toBe(404);
  });
});
