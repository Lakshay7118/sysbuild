import { NextRequest } from 'next/server';
import { proxyDocuments } from '../_proxy';

export async function GET(request: NextRequest) {
  return proxyDocuments(request, 'documents/stats');
}
