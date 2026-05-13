'use client';

import React from 'react';

interface HealthStatusProps {
  data: {
    status: string;
    responseTime: number;
    uptimePercentage: number;
    data: any;
    timestamp: string;
    error?: string;
  };
  onRefresh: () => void;
}

export default function HealthStatus({ data, onRefresh }: HealthStatusProps) {
  const isHealthy = data.status === 'healthy';

  return (
    <div
      className={`rounded-lg shadow-2xl p-8 mb-6 border-l-8 transform transition-all duration-300 ${
        isHealthy
          ? 'bg-green-50 border-green-500 hover:shadow-2xl'
          : 'bg-red-50 border-red-500 hover:shadow-2xl'
      }`}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Status */}
        <div>
          <p className="text-gray-600 text-sm font-semibold uppercase tracking-wider">
            Status
          </p>
          <div className="flex items-center mt-2">
            <div
              className={`w-4 h-4 rounded-full animate-pulse mr-3 ${
                isHealthy ? 'bg-green-500' : 'bg-red-500'
              }`}
            ></div>
            <p
              className={`text-3xl font-bold ${
                isHealthy ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {data.status.toUpperCase()}
            </p>
          </div>
        </div>

        {/* Response Time */}
        <div>
          <p className="text-gray-600 text-sm font-semibold uppercase tracking-wider">
            Response Time
          </p>
          <p className="text-3xl font-bold text-blue-600 mt-2">{data.responseTime}ms</p>
        </div>

        {/* Uptime */}
        <div>
          <p className="text-gray-600 text-sm font-semibold uppercase tracking-wider">
            Uptime
          </p>
          <p className="text-3xl font-bold text-purple-600 mt-2">
            {data.uptimePercentage?.toFixed(2)}%
          </p>
        </div>
      </div>

      {data.error && (
        <div className="mt-6 p-4 bg-red-100 border border-red-300 rounded-lg">
          <p className="text-red-800 font-semibold">Error:</p>
          <p className="text-red-700 text-sm mt-1">{data.error}</p>
        </div>
      )}

      {data.data && Object.keys(data.data).length > 0 && (
        <div className="mt-6 p-4 bg-gray-100 rounded-lg">
          <p className="text-gray-800 font-semibold mb-2">API Response:</p>
          <pre className="text-xs text-gray-700 overflow-auto max-h-40 bg-white p-2 rounded border border-gray-300">
            {JSON.stringify(data.data, null, 2)}
          </pre>
        </div>
      )}

      <div className="mt-6 flex gap-3">
        <button
          onClick={onRefresh}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
        >
          Refresh Now
        </button>
        <p className="text-gray-600 text-sm self-center">
          Last checked: {new Date(data.timestamp).toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
}
