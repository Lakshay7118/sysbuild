import { NextResponse } from 'next/server';
import { db } from '@/lib/mock-store';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const companyId = searchParams.get('companyId');

  if (!companyId) {
    return NextResponse.json(
      { success: false, error: { code: 'MISSING_PARAM', message: 'Company ID is required' } },
      { status: 400 }
    );
  }

  const items = db.invoices.filter((item) => item.companyId === companyId);

  return NextResponse.json({
    success: true,
    data: items,
  });
}
