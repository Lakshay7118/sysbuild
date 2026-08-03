import { NextRequest } from 'next/server';
import { proxyFinance } from '../_proxy';

export async function GET(request: NextRequest) {
  return proxyFinance(request, 'finance/accounts');
}

export async function POST(request: NextRequest) {
  return proxyFinance(request, 'finance/accounts');
}
