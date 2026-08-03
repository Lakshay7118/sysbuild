import { NextRequest } from 'next/server';
import { proxyBackend } from '../_proxy';

export async function POST(request: NextRequest) {
  return proxyBackend(request, 'inventory/movements');
}
