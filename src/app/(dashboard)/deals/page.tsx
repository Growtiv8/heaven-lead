'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Deal {
  id: string;
  code: string;
  lane: string;
  state: string;
  status: string;
  compModel: string;
  recordOnly: boolean;
  createdAt: string;
}

export default function DealsPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDeals = async () => {
      try {
        // In a real app, you'd have a GET /api/deals endpoint
        // For now, we'll simulate with empty state
        setDeals([]);
      } catch {
        setError('Failed to load deals');
      } finally {
        setLoading(false);
      }
    };

    fetchDeals();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'PAID':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTrafficLightColor = (recordOnly: boolean) => {
    return recordOnly ? '🔴' : '🟢';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Deals</h1>
        <p className="text-gray-600 mt-1 text-sm md:text-base">
          Track all referral deals and their payout status
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm md:text-base">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Loading deals...</p>
        </div>
      ) : deals.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <p className="text-gray-500 mb-4">No deals yet</p>
          <p className="text-sm text-gray-400">
            Create halo links to start tracking referral deals
          </p>
          <Link
            href="/halo-links"
            className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm md:text-base"
          >
            Create First Intro Link →
          </Link>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Code</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Lane</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">State</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Mode</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Created</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {deals.map((deal) => (
                  <tr key={deal.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{deal.code}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{deal.lane}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{deal.state}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(deal.status)}`}>
                        {deal.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{getTrafficLightColor(deal.recordOnly)}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(deal.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right text-sm">
                      <Link href={`/deals/${deal.id}`} className="text-blue-600 hover:text-blue-700 font-medium">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {deals.map((deal) => (
              <Link
                key={deal.id}
                href={`/deals/${deal.id}`}
                className="block bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{deal.code}</p>
                    <p className="text-sm text-gray-500">
                      {deal.lane} · {deal.state}
                    </p>
                  </div>
                  <span className={`ml-2 shrink-0 inline-block px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(deal.status)}`}>
                    {deal.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">
                    {new Date(deal.createdAt).toLocaleDateString()}
                  </span>
                  <span className="text-xl">{getTrafficLightColor(deal.recordOnly)}</span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
