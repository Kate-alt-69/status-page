import { NextResponse } from 'next/server';
import { initDb, getActiveAnnouncements } from '@/lib/db';

export async function GET() {
  try {
    initDb();
    const announcements = getActiveAnnouncements();
    return NextResponse.json({ announcements });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
