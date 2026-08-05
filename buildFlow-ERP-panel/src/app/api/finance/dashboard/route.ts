import { NextRequest } from 'next/server';
import { proxyFinance } from '../_proxy';

export async function GET(request: NextRequest) {
  return proxyFinance(request, 'finance/dashboard');
}
