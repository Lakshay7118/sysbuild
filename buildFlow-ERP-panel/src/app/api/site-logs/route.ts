import { proxyJson, serverError } from '../site-operations/_utils';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.toString();
    return proxyJson(request, `/site-operations/logs${query ? `?${query}` : ''}`);
  } catch (err: any) {
    return serverError(err, 'Failed to fetch site logs');
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    return proxyJson(request, '/site-operations/logs', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  } catch (err: any) {
    return serverError(err, 'Failed to create site log');
  }
}
