import { NextRequest } from 'next/server';
import { proxyResources } from '../_proxy';

export async function GET(request: NextRequest) {
  return proxyResources(request, 'resources/work-orders');
}

export async function POST(request: NextRequest) {
  return proxyResources(request, 'resources/work-orders');
}
