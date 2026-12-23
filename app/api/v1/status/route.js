import { query } from '../../../lib/database';

export const dynamic = 'force-dynamic';

/**
 * Retorna a data/hora atual e métricas de saúde do banco de dados PostgreSQL.
 */
export async function GET() {
  try {
    const updatedAt = new Date().toISOString();

    const result = await query(`
      SELECT
        current_setting('server_version') AS version,
        current_setting('max_connections')::int AS max_connections,
        (
          SELECT count(*)::int
          FROM pg_stat_activity
          WHERE datname = current_database()
        ) AS opened_connections;
    `);

    const { version, max_connections, opened_connections } = result.rows[0];

    return Response.json(
      {
        updated_at: updatedAt,
        dependencies: {
          database: {
            version,
            max_connections,
            opened_connections,
          },
        },
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (error) {
    console.error('Erro ao consultar status do banco de dados:', error);

    return Response.json(
      {
        error: 'Não foi possível consultar o status do banco de dados.',
      },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  }
}
