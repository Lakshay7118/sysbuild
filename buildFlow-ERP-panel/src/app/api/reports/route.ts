import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';
import { backendAuthHeaders } from '@/lib/server-auth';

type ReportType = 'projects' | 'procurement' | 'finance';

function listFrom(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
}

function csvValue(value: unknown) {
  const text = value == null ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(rows: any[]) {
  const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  if (!columns.length) return 'No records found\n';
  return [
    columns.map(csvValue).join(','),
    ...rows.map((row) => columns.map((column) => csvValue(row[column])).join(',')),
  ].join('\n') + '\n';
}

export async function GET(request: Request) {
  const type = (new URL(request.url).searchParams.get('type') || 'projects') as ReportType;
  const paths: Record<ReportType, string> = {
    projects: '/projects?limit=1000',
    procurement: '/procurement/orders?limit=1000',
    finance: '/finance/invoices?limit=1000',
  };

  if (!paths[type]) {
    return NextResponse.json({ success: false, error: { code: 'BAD_REQUEST', message: 'Unsupported report type' } }, { status: 400 });
  }

  try {
    const headers = await backendAuthHeaders(request, { 'Content-Type': 'application/json' });
    const response = await fetch(`${BACKEND_URL}${paths[type]}`, { headers, cache: 'no-store' });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success === false) {
      return NextResponse.json(
        { success: false, error: { code: 'BACKEND_ERROR', message: payload?.error?.message || `Failed to generate ${type} report` } },
        { status: response.status || 502 }
      );
    }

    const rows = listFrom(payload).map((row) => ({
      id: row.id,
      name: row.name || row.number || row.code || '',
      status: row.status || '',
      amount: row.totalAmount ?? row.total ?? row.amount ?? row.budget ?? '',
      date: row.createdAt || row.issueDate || row.orderDate || row.updatedAt || '',
    }));

    return new NextResponse(toCsv(rows), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="BuildFlow_${type}_report.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: 'BACKEND_UNAVAILABLE', message: error.message || 'Backend unavailable' } },
      { status: 502 }
    );
  }
}
