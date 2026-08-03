import { proxyJson, serverError } from '../_utils';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.toString();
    return proxyJson(request, `/site-operations/issues${query ? `?${query}` : ''}`);
  } catch (err: any) {
    return serverError(err, 'Failed to fetch site issues');
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    return proxyJson(request, '/site-operations/issues', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  } catch (err: any) {
    return serverError(err, 'Failed to create site issue');
  }
}
