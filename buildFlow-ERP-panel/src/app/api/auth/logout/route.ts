import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ success: true });

  for (const name of ['active_tenant_id', 'active_tenant_slug', 'is_super_admin', 'enabled_modules', 'role_permissions', 'access_token', 'refresh_token']) {
    response.cookies.set(name, '', { path: '/', maxAge: 0 });
  }

  return response;
}
