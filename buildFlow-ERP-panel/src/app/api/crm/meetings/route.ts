import { NextRequest, NextResponse } from 'next/server';
import { proxyCrm } from '../_proxy';

export async function GET(request: NextRequest) {
  return proxyCrm(request, 'activities');
}

export async function POST(request: NextRequest) {
  return proxyCrm(request, 'activities');
}

export async function PATCH(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json(
      { success: false, error: { code: 'BAD_REQUEST', message: 'Meeting ID required' } },
      { status: 400 }
    );
  }

  return proxyCrm(request, `activities/${id}`);
}

export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json(
      { success: false, error: { code: 'BAD_REQUEST', message: 'Meeting ID required' } },
      { status: 400 }
    );
  }

  return proxyCrm(request, `activities/${id}`);
}
