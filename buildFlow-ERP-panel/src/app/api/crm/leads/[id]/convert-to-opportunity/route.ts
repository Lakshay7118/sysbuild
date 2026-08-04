import { NextRequest } from 'next/server';
import { proxyCrm } from '../../../_proxy';

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, props: RouteParams) {
  const { id } = await props.params;
  return proxyCrm(request, `leads/${id}/convert-to-opportunity`);
}
