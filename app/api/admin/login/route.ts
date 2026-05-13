import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE, generateAdminToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { secret } = await request.json();
    const expected = process.env.DASHBOARD_SECRET ?? 'changeme';

    if (!secret || secret !== expected) {
      return NextResponse.json({ error: 'Invalid secret' }, { status: 401 });
    }

    const token = await generateAdminToken(expected);

    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
    return res;
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
