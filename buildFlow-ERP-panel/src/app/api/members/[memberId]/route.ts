import { NextResponse } from 'next/server';
import { db, Role } from '@/lib/mock-store';

export async function PATCH(
  request: Request,
  { params }: { params: { memberId: string } }
) {
  try {
    const memberIndex = db.members.findIndex((m) => m.id === params.memberId);

    if (memberIndex === -1) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Member not found' } },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { role } = body;

    if (!role || !['OWNER', 'ADMIN', 'MEMBER'].includes(role)) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_FAILED', message: 'Invalid role value' } },
        { status: 400 }
      );
    }

    const member = db.members[memberIndex];
    member.role = role as Role;

    return NextResponse.json({
      success: true,
      data: member,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update member' } },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { memberId: string } }
) {
  const memberIndex = db.members.findIndex((m) => m.id === params.memberId);

  if (memberIndex === -1) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Member not found' } },
      { status: 404 }
    );
  }

  // Prevent deleting the owner/last member if needed, but for mock, let's just do it
  const deletedMember = db.members.splice(memberIndex, 1)[0];

  return NextResponse.json({
    success: true,
    data: deletedMember,
  });
}
