import { NextRequest } from 'next/server';
import { proxyCrm } from '../_proxy';

export async function GET(request: NextRequest) {
  return proxyCrm(request, 'my-meetings');
}
