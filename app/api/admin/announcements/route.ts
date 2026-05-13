import { NextRequest, NextResponse } from 'next/server';
import { initDb, getAllAnnouncements, createAnnouncement } from '@/lib/db';

export async function GET() {
  try {
    initDb();
    const announcements = getAllAnnouncements();
    return NextResponse.json({ announcements });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    initDb();
    const { title, message, type, active } = await request.json();

    if (!title?.trim() || !message?.trim()) {
      return NextResponse.json({ error: 'title and message are required' }, { status: 400 });
    }

    const validTypes = ['info', 'warning', 'maintenance', 'incident'];
    const announcementType = validTypes.includes(type) ? type : 'info';

    const announcement = createAnnouncement(
      title.trim(),
      message.trim(),
      announcementType,
      active ? 1 : 0
    );

    return NextResponse.json({ announcement }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
