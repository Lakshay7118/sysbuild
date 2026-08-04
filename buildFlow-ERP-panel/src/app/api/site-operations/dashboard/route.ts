import { proxyJson, serverError } from '../_utils';

export async function GET(request: Request) {
  try {
    return proxyJson(request, '/site-operations/dashboard');
  } catch (err: any) {
    return serverError(err, 'Failed to fetch site operations dashboard');
  }
}
