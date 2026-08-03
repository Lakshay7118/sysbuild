import { NextRequest } from 'next/server';
import { proxyCrm } from '../_proxy';

export async function GET(request: NextRequest) {
  return proxyCrm(request, 'customers');
}

export async function POST(request: NextRequest) {
  return proxyCrm(request, 'customers');
}

export async function PATCH(request: NextRequest) {
  return proxyCrm(request, 'customers');
}
