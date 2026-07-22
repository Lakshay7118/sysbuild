import { NextResponse } from 'next/server';
import { db } from '@/lib/mock-store';

export async function GET() {
  return NextResponse.json({
    success: true,
    data: db.notifications,
  });
}

export async function POST() {
  // Mark all as read
  db.notifications.forEach((n) => {
    n.read = true;
  });

  return NextResponse.json({
    success: true,
    data: db.notifications,
  });
}
