import { NextRequest } from 'next/server';
import { proxyCrm } from '../../_proxy';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, props: RouteParams) {
  const { id } = await props.params;
  return proxyCrm(request, `opportunities/${id}`);
}

export async function PATCH(request: NextRequest, props: RouteParams) {
  const { id } = await props.params;
  return proxyCrm(request, `opportunities/${id}`);
}

export async function DELETE(request: NextRequest, props: RouteParams) {
  const { id } = await props.params;
  return proxyCrm(request, `opportunities/${id}`);
}
