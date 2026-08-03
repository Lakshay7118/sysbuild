import { proxyJson, serverError } from '../../_utils';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    return proxyJson(request, `/site-operations/inspections/${id}`);
  } catch (err: any) {
    return serverError(err, 'Failed to fetch inspection');
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    return proxyJson(request, `/site-operations/inspections/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  } catch (err: any) {
    return serverError(err, 'Failed to update inspection');
  }
}
