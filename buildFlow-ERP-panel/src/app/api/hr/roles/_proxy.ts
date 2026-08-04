import { NextResponse } from 'next/server';

export type ProxyPayload = {
  response: Response;
  text: string;
  data: any;
};

export async function readProxyPayload(response: Response): Promise<ProxyPayload> {
  const text = await response.text();
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') && text ? JSON.parse(text) : null;

  return { response, text, data };
}

export function isRouteNotFound(payload: ProxyPayload) {
  if (payload.response.status !== 404) return false;

  const message =
    payload.data?.error?.message ||
    payload.data?.message ||
    payload.text ||
    '';

  return typeof message === 'string' && message.toLowerCase().includes('route') && message.toLowerCase().includes('not found');
}

export function toProxyResponse(payload: ProxyPayload) {
  const contentType = payload.response.headers.get('content-type') || '';

  if (payload.data) {
    return NextResponse.json(payload.data, { status: payload.response.status });
  }

  return new NextResponse(payload.text, {
    status: payload.response.status,
    headers: { 'content-type': contentType || 'text/plain' },
  });
}
