import { NextResponse } from 'next/server';
import { db } from '@/lib/mock-store';

export async function GET() {
  return NextResponse.json({
    success: true,
    data: db.companies,
  });
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, status } = body;

    const companyIndex = db.companies.findIndex((c) => c.id === id);
    if (companyIndex === -1) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Company not found' } },
        { status: 404 }
      );
    }

    const company = db.companies[companyIndex];
    if (status !== undefined) company.status = status;

    return NextResponse.json({
      success: true,
      data: company,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update company' } },
      { status: 500 }
    );
  }
}
