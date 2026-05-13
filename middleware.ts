import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE, verifyAdminToken } from '@/lib/auth';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Login/logout are always public
  if (
    pathname === '/api/admin/login' ||
    pathname === '/api/admin/logout'
  ) {
    return NextResponse.next();
  }

  // Protect all /api/admin/* routes server-side
  if (pathname.startsWith('/api/admin')) {
    const secret = process.env.DASHBOARD_SECRET ?? 'changeme';
    const token = request.cookies.get(ADMIN_COOKIE)?.value;
    const ok = await verifyAdminToken(token, secret);
    if (!ok) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/admin/:path*'],
};
