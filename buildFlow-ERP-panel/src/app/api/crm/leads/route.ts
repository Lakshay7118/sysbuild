import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const MOCK_LEADS = [
  {
    id: 'lead-1',
    companyName: 'Apex Developments',
    ownerName: 'Alex Vance',
    email: 'alex@apexdev.com',
    phone: '+91 98765 43210',
    value: 4500000,
    status: 'QUALIFIED',
    source: 'Web',
    employee: 'Sarah Connor',
    priority: 'HIGH',
    notes: ['Interested in commercial structural package', 'Follow-up scheduled for next week'],
    attachments: [],
    createdAt: new Date().toISOString()
  },
  {
    id: 'lead-2',
    companyName: 'Vortex Tech Park',
    ownerName: 'Robert Dow',
    email: 'robert@vortex.io',
    phone: '+91 98123 45678',
    value: 8900000,
    status: 'CONTACTED',
    source: 'Referral',
    employee: 'Alex Rivera',
    priority: 'MEDIUM',
    notes: ['Initial scope discussion completed'],
    attachments: [],
    createdAt: new Date().toISOString()
  },
  {
    id: 'lead-3',
    companyName: 'Metro Transit Hub',
    ownerName: 'Sarah Jenkins',
    email: 'sjenkins@metrotransit.org',
    phone: '+91 99887 76655',
    value: 12000000,
    status: 'NEW',
    source: 'Ads',
    employee: 'Michael Chen',
    priority: 'HIGH',
    notes: ['RFQ submitted'],
    attachments: [],
    createdAt: new Date().toISOString()
  }
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    const targetUrl = `${BACKEND_URL}/crm/leads${queryString ? `?${queryString}` : ''}`;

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

    // Fallback to mock data if backend returned error / non-json / not ready
    return NextResponse.json({ success: true, data: MOCK_LEADS });
  } catch (err: any) {
    return NextResponse.json({ success: true, data: MOCK_LEADS });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const targetUrl = `${BACKEND_URL}/crm/leads`;

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: request.headers.get('Authorization') || '',
        'x-tenant-id': request.headers.get('x-tenant-id') || '',
      },
      body: JSON.stringify(body),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data, { status: res.status });
    }

    // Fallback created lead response
    const newLead = {
      id: `lead-${Date.now()}`,
      companyName: body.companyName || body.company_name || 'New Lead',
      ownerName: body.ownerName || body.contactPerson || 'Contact Person',
      email: body.email || '',
      phone: body.phone || '',
      value: Number(body.value) || 0,
      status: body.status || 'NEW',
      source: body.source || 'Web',
      employee: body.employee || 'Unassigned',
      priority: body.priority || 'MEDIUM',
      notes: body.notes ? [body.notes] : [],
      attachments: [],
      createdAt: new Date().toISOString()
    };

    return NextResponse.json({ success: true, data: newLead }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to create lead' } },
      { status: 500 }
    );
  }
}
