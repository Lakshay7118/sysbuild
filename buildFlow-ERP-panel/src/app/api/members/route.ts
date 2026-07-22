import { NextResponse } from 'next/server';
import { db, Member, Role } from '@/lib/mock-store';

export async function GET() {
  return NextResponse.json({
    success: true,
    data: db.members,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, role } = body;

    if (!name || !email) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_FAILED', message: 'Name and Email are required' } },
        { status: 400 }
      );
    }

    const emailExists = db.members.some((m) => m.email.toLowerCase() === email.toLowerCase());
    if (emailExists) {
      return NextResponse.json(
        { success: false, error: { code: 'CONFLICT', message: 'A member with this email already exists' } },
        { status: 409 }
      );
    }

    const newMember: Member = {
      id: `usr_${Date.now()}`,
      name,
      email,
      role: (role as Role) || 'MEMBER',
      orgId: 'org_acme',
    };

    db.members.push(newMember);

    // Push notification for HR change
    db.notifications.unshift({
      id: `notif_${Date.now()}`,
      title: 'New Member Invited',
      message: `${name} has been added to the organization as a ${role || 'MEMBER'}.`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      data: newMember,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Failed to add member' } },
      { status: 500 }
    );
  }
}
