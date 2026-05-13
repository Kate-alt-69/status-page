'use client';

import React from 'react';

interface Check {
  id: number;
  timestamp: string;
  status: string;
  response_time_ms: number;
  uptime_percentage: number;
}

interface HistoryChartProps {
  checks: Check[];
}

export default function HistoryChart({ checks }: HistoryChartProps) {
  if (!checks || checks.length === 0) {
    return null;
  }

  const sortedChecks = [...checks].reverse();
  const maxResponseTime = Math.max(...sortedChecks.map(c => c.response_time_ms));
  
  // Group checks by status
  const healthyCount = sortedChecks.filter(c => c.status === 'healthy').length;
  const unhealthyCount = sortedChecks.filter(c => c.status === 'unhealthy').length;
  const uptime = ((healthyCount / sortedChecks.length) * 100).toFixed(2);

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">History & Analytics</h2>

      {/* Statistics */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-green-50 p-4 rounded-lg border-l-4 border-green-500">
          <p className="text-gray-600 text-sm">Healthy Checks</p>
          <p className="text-2xl font-bold text-green-600">{healthyCount}</p>
        </div>
        <div className="bg-red-50 p-4 rounded-lg border-l-4 border-red-500">
          <p className="text-gray-600 text-sm">Failed Checks</p>
          <p className="text-2xl font-bold text-red-600">{unhealthyCount}</p>
        </div>
        <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">
          <p className="text-gray-600 text-sm">Success Rate</p>
          <p className="text-2xl font-bold text-blue-600">{uptime}%</p>
        </div>
      </div>

      {/* Response Time Chart */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Response Time Trend</h3>
        <div className="bg-gray-50 p-4 rounded-lg overflow-x-auto">
          <div className="flex items-end gap-1" style={{ height: '200px', minWidth: '100%' }}>
            {sortedChecks.slice(-50).map((check, idx) => (
              <div
                key={idx}
                className={`flex-1 rounded-t-sm transition-all hover:opacity-75 cursor-pointer ${
                  check.status === 'healthy' ? 'bg-blue-500' : 'bg-red-500'
                }`}
                style={{
                  height: `${(check.response_time_ms / (maxResponseTime || 1)) * 100}%`,
                }}
                title={`${check.response_time_ms}ms - ${new Date(check.timestamp).toLocaleTimeString()}`}
              ></div>
            ))}
          </div>
          <p className="text-xs text-gray-600 mt-2">Showing last 50 checks</p>
        </div>
      </div>

      {/* Recent Checks Table */}
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Checks</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-gray-200">
                <th className="text-left py-2 px-3 text-gray-600">Time</th>
                <th className="text-left py-2 px-3 text-gray-600">Status</th>
                <th className="text-left py-2 px-3 text-gray-600">Response Time</th>
                <th className="text-left py-2 px-3 text-gray-600">Uptime</th>
              </tr>
            </thead>
            <tbody>
              {sortedChecks.slice(0, 20).map((check) => (
                <tr key={check.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-2 px-3 text-gray-700">
                    {new Date(check.timestamp).toLocaleString()}
                  </td>
                  <td className="py-2 px-3">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${
                        check.status === 'healthy'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {check.status}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-gray-700">{check.response_time_ms}ms</td>
                  <td className="py-2 px-3 text-gray-700">
                    {check.uptime_percentage?.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
