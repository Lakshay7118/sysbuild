import { NextRequest, NextResponse } from 'next/server';
import { proxyFinance } from '../_proxy';

export async function GET(request: NextRequest) {
  return proxyFinance(request, 'finance/invoices');
}

export async function POST(request: NextRequest) {
  return proxyFinance(request, 'finance/invoices');
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...payload } = body;
    if (!id) {
      return NextResponse.json(
        { success: false, error: { code: 'BAD_REQUEST', message: 'Invoice id is required' } },
        { status: 400 }
      );
    }

    return proxyFinance(request, `finance/invoices/${id}`, JSON.stringify(payload));
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to update invoice' } },
      { status: 500 }
    );
  }
}
