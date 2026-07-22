import { NextResponse } from 'next/server';
import { db, BoqItem } from '@/lib/mock-store';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const companyId = searchParams.get('companyId');

  if (!companyId) {
    return NextResponse.json(
      { success: false, error: { code: 'MISSING_PARAM', message: 'Company ID is required' } },
      { status: 400 }
    );
  }

  const items = db.boqItems.filter((item) => item.companyId === companyId);

  return NextResponse.json({
    success: true,
    data: items,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { companyId, code, description, unit, quantity, rate } = body;

    if (!companyId || !code || !description || !unit || quantity === undefined || rate === undefined) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_FAILED', message: 'All BOQ parameters are required' } },
        { status: 400 }
      );
    }

    const newBoq: BoqItem = {
      id: `boq_${Date.now()}`,
      companyId,
      code,
      description,
      unit,
      quantity: Number(quantity),
      rate: Number(rate),
      total: Number(quantity) * Number(rate),
    };

    db.boqItems.push(newBoq);

    return NextResponse.json({
      success: true,
      data: newBoq,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Failed to add BOQ item' } },
      { status: 500 }
    );
  }
}
