import { NextResponse } from 'next/server';
import { db, SiteLog } from '@/lib/mock-store';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const companyId = searchParams.get('companyId');

  if (!companyId) {
    return NextResponse.json(
      { success: false, error: { code: 'MISSING_PARAM', message: 'Company ID is required' } },
      { status: 400 }
    );
  }

  const logs = db.siteLogs.filter((log) => log.companyId === companyId);

  return NextResponse.json({
    success: true,
    data: logs,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { companyId, projectName, weather, progressDescription, laborCount, status } = body;

    if (!companyId || !projectName || !weather || !progressDescription || laborCount === undefined) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_FAILED', message: 'Missing site log parameters' } },
        { status: 400 }
      );
    }

    const newLog: SiteLog = {
      id: `sl_${Date.now()}`,
      companyId,
      projectName,
      weather,
      progressDescription,
      laborCount: Number(laborCount),
      status: status || 'NORMAL',
      date: new Date().toISOString().split('T')[0],
    };

    db.siteLogs.unshift(newLog); // Add to the top of list

    return NextResponse.json({
      success: true,
      data: newLog,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Failed to create site log' } },
      { status: 500 }
    );
  }
}
