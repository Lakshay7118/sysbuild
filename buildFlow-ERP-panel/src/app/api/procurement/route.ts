import { NextResponse } from 'next/server';
import { db, ProcurementRequest } from '@/lib/mock-store';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const companyId = searchParams.get('companyId');

  if (!companyId) {
    return NextResponse.json(
      { success: false, error: { code: 'MISSING_PARAM', message: 'Company ID is required' } },
      { status: 400 }
    );
  }

  const items = db.procurementRequests.filter((item) => item.companyId === companyId);

  return NextResponse.json({
    success: true,
    data: items,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { companyId, itemName, quantity, unit, vendor, cost, requestedBy } = body;

    if (!companyId || !itemName || !quantity || !unit || !vendor || !cost) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_FAILED', message: 'Missing procurement parameters' } },
        { status: 400 }
      );
    }

    const newRequest: ProcurementRequest = {
      id: `pr_${Date.now()}`,
      companyId,
      itemName,
      quantity: Number(quantity),
      unit,
      vendor,
      cost: Number(cost),
      status: 'PENDING_APPROVAL',
      requestedBy: requestedBy || 'Site Lead',
      date: new Date().toISOString().split('T')[0],
    };

    db.procurementRequests.push(newRequest);

    return NextResponse.json({
      success: true,
      data: newRequest,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Failed to create procurement request' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, status } = body;

    const requestIndex = db.procurementRequests.findIndex((pr) => pr.id === id);
    if (requestIndex === -1) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Procurement request not found' } },
        { status: 404 }
      );
    }

    const pr = db.procurementRequests[requestIndex];
    if (status !== undefined) pr.status = status;

    return NextResponse.json({
      success: true,
      data: pr,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update procurement request' } },
      { status: 500 }
    );
  }
}
