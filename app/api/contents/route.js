import { getContentsSummary } from '../../lib/contents';

export const dynamic = 'force-dynamic';

export async function GET() {
  const summary = await getContentsSummary();

  return Response.json(summary, {
    headers: {
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}
