import { proxyJson, serverError } from '../../../_utils';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    return proxyJson(request, `/site-operations/inspections/${id}/complete`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  } catch (err: any) {
    return serverError(err, 'Failed to complete inspection');
  }
}
