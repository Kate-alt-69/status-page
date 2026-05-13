import { NextRequest, NextResponse } from 'next/server';
import { getLatestHealthChecks, getAllServiceStatus, initializeDatabase } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    initializeDatabase();
    
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '100');
    
    const checks = getLatestHealthChecks(limit);
    const services = getAllServiceStatus();
    
    return NextResponse.json({
      checks,
      services,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
