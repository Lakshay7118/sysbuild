import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

async function proxySalesQuotation(request: NextRequest, path = 'sales/quotations') {
  try {
    const query = request.nextUrl.searchParams.toString();
    const id = request.nextUrl.searchParams.get('id');
    const method = request.method;
    const targetPath = method === 'DELETE' && id ? `sales/quotations/${id}` : path;
    const shouldForwardQuery = query && path === 'sales/quotations' && method !== 'DELETE';
    const authHeader = request.headers.get('Authorization') || request.headers.get('authorization') || '';
    const cookieToken = request.cookies.get('access_token')?.value;
    const response = await fetch(`${BACKEND_URL}/${targetPath}${shouldForwardQuery ? `?${query}` : ''}`, {
      method,
      headers: {
        'Content-Type': request.headers.get('Content-Type') || 'application/json',
        Authorization: authHeader || (cookieToken ? `Bearer ${cookieToken}` : ''),
        'x-tenant-id': request.headers.get('x-tenant-id') || '',
      },
      body: ['GET', 'HEAD', 'DELETE'].includes(method) ? undefined : await request.text(),
      cache: 'no-store',
    });

    const text = await response.text();
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json') && text) {
      return NextResponse.json(JSON.parse(text), { status: response.status });
    }

    return new NextResponse(text, {
      status: response.status,
      headers: { 'content-type': contentType || 'text/plain' },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: 'PROXY_ERROR', message: error.message || 'Sales quotation backend unavailable' } },
      { status: 502 }
    );
  }
}

export async function GET(request: NextRequest) {
  return proxySalesQuotation(request);
}

export async function POST(request: NextRequest) {
  return proxySalesQuotation(request);
}

export async function PATCH(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json(
      { success: false, error: { code: 'BAD_REQUEST', message: 'Quotation ID required' } },
      { status: 400 }
    );
  }

  return proxySalesQuotation(request, `sales/quotations/${id}`);
}

export async function DELETE(request: NextRequest) {
  if (!request.nextUrl.searchParams.get('id')) {
    return NextResponse.json(
      { success: false, error: { code: 'BAD_REQUEST', message: 'Quotation ID required' } },
      { status: 400 }
    );
  }

  return proxySalesQuotation(request);
}
