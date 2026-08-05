import { NextRequest } from 'next/server';
import { proxyDocuments } from '../../_proxy';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyDocuments(request, `documents/${id}/approve`);
}
