import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { saveHealthCheck, updateServiceStatus, initializeDatabase } from '@/lib/db';

const HEALTH_API_URL = 'https://api.httpsbuffcowland.in/health';
const SERVICE_NAME = 'API Health Check';

async function checkHealth() {
  const startTime = Date.now();
  
  try {
    const response = await axios.get(HEALTH_API_URL, {
      timeout: 10000,
    });
    
    const responseTime = Date.now() - startTime;
    const status = response.status === 200 ? 'healthy' : 'unhealthy';
    
    // Extract uptime percentage if available
    let uptimePercentage = 100;
    if (response.data && response.data.uptime) {
      uptimePercentage = response.data.uptime;
    }
    
    const responseJson = JSON.stringify(response.data);
    
    // Save to database
    try {
      initializeDatabase();
      saveHealthCheck(status, responseTime, uptimePercentage, responseJson);
      updateServiceStatus(SERVICE_NAME, status, responseTime, uptimePercentage);
    } catch (dbError) {
      console.error('Database error:', dbError);
    }
    
    return {
      status,
      responseTime,
      uptimePercentage,
      data: response.data,
      timestamp: new Date().toISOString(),
    };
  } catch (error: any) {
    const responseTime = Date.now() - startTime;
    const status = 'unhealthy';
    
    try {
      initializeDatabase();
      saveHealthCheck(status, responseTime, 0, JSON.stringify({ error: error.message }));
      updateServiceStatus(SERVICE_NAME, status, responseTime, 0);
    } catch (dbError) {
      console.error('Database error:', dbError);
    }
    
    return {
      status,
      responseTime,
      uptimePercentage: 0,
      error: error.message,
      timestamp: new Date().toISOString(),
    };
  }
}

export async function GET(request: NextRequest) {
  try {
    const result = await checkHealth();
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
