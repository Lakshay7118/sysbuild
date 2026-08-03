import { proxyJson, serverError } from '../../_utils';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    return proxyJson(request, `/site-operations/issues/${id}`);
  } catch (err: any) {
    return serverError(err, 'Failed to fetch site issue');
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    return proxyJson(request, `/site-operations/issues/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  } catch (err: any) {
    return serverError(err, 'Failed to update site issue');
  }
}
