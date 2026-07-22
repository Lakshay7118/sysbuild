import { NextResponse } from 'next/server';
import { db } from '@/lib/mock-store';

export async function GET(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const org = db.companies.find((c) => c.slug === params.slug);
  if (!org) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Company tenant not found' } },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: {
      organization: org,
    },
  });
}
