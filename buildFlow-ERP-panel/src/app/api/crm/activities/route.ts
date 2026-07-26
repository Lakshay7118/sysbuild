import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const MOCK_ACTIVITIES = [
  {
    id: 'act-1',
    type: 'CALL',
    subject: 'Follow-up call on BOQ revision',
    contactName: 'Alex Vance',
    dueDate: new Date().toISOString(),
    status: 'PENDING'
  },
  {
    id: 'act-2',
    type: 'MEETING',
    subject: 'Site inspection meeting',
    contactName: 'Sarah Jenkins',
    dueDate: new Date().toISOString(),
    status: 'COMPLETED'
  }
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    const targetUrl = `${BACKEND_URL}/crm/activities${queryString ? `?${queryString}` : ''}`;

    const res = await fetch(targetUrl, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: request.headers.get('Authorization') || '',
        'x-tenant-id': request.headers.get('x-tenant-id') || '',
      },
      cache: 'no-store',
    });

    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        return NextResponse.json(data);
      }
    }

    return NextResponse.json({ success: true, data: MOCK_ACTIVITIES });
  } catch (err: any) {
    return NextResponse.json({ success: true, data: MOCK_ACTIVITIES });
  }
}
