'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { RecordOnlyBanner } from '@/components/RecordOnlyBanner';
import { EvidenceUploader } from '@/components/EvidenceUploader';

interface DealDetail {
  id: string;
  code: string;
  lane: string;
  state: string;
  status: string;
  compModel: string;
  recordOnly: boolean;
  evidence: Array<{
    id: string;
    kind: string;
    fileUrl: string;
    status: string;
  }>;
  createdAt: string;
}

export default function DealDetailPage() {
  const params = useParams();
  const dealId = params.id as string;
  const [deal, setDeal] = useState<DealDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutMessage, setPayoutMessage] = useState('');

  useEffect(() => {
    const fetchDeal = async () => {
      try {
        // In a real app, you'd fetch from GET /api/deals/[id]
        // For now showing the structure
        setDeal(null);
      } catch {
        setError('Failed to load deal');
      } finally {
        setLoading(false);
      }
    };

    fetchDeal();
  }, [dealId]);

  const handlePayout = async () => {
    setPayoutLoading(true);
    setPayoutMessage('');
    try {
      const response = await fetch(`/api/payouts/stripe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dealId }),
      });

      const data = await response.json();

      if (response.ok) {
        setPayoutMessage(`✓ Payout processed: ${data.payoutId}`);
      } else {
        setPayoutMessage(`⚠️ ${data.reason || 'Unable to process payout'}`);
      }
    } catch {
      setPayoutMessage('Error processing payout');
    } finally {
      setPayoutLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8">Loading deal...</div>;
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-600">
        {error}
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
        <p className="text-gray-500">Deal not found</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Deal {deal.code}</h1>
        <p className="text-gray-600">Created {new Date(deal.createdAt).toLocaleDateString()}</p>
      </div>

      {deal.recordOnly && (
        <RecordOnlyBanner
          result={{ 
            mode: 'RECORD_ONLY', 
            reason: 'Compliance restriction applies',
            recordOnlyCategory: deal.lane === 'RESPA' ? 'RESPA' : 'OTHER'
          }}
        />
      )}

      {/* Deal Info Grid */}
      <div className="grid grid-cols-2 gap-4 mb-8 bg-white p-6 rounded-lg border border-gray-200">
        <div>
          <p className="text-sm text-gray-600">Lane</p>
          <p className="text-lg font-semibold text-gray-900">{deal.lane}</p>
        </div>
        <div>
          <p className="text-sm text-gray-600">State</p>
          <p className="text-lg font-semibold text-gray-900">{deal.state}</p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Status</p>
          <p className="text-lg font-semibold text-gray-900">{deal.status}</p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Compensation Model</p>
          <p className="text-lg font-semibold text-gray-900">{deal.compModel}</p>
        </div>
      </div>

      {/* Evidence Section */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Evidence & Documents</h2>
        <EvidenceUploader dealId={dealId} />

        {deal.evidence.length > 0 && (
          <div className="mt-6 space-y-2">
            <p className="text-sm font-medium text-gray-700">Uploaded Files:</p>
            {deal.evidence.map((file) => (
              <div key={file.id} className="flex items-center justify-between p-3 bg-gray-50 rounded border border-gray-200">
                <div>
                  <p className="text-sm font-medium text-gray-900">{file.kind}</p>
                  <p className="text-xs text-gray-500">{file.fileUrl}</p>
                </div>
                <span className={`text-xs font-semibold px-2 py-1 rounded ${
                  file.status === 'VERIFIED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {file.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payout Section */}
      {!deal.recordOnly && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Payout Processing</h2>

          {payoutMessage && (
            <div className={`p-4 rounded-lg mb-4 ${
              payoutMessage.startsWith('✓')
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-yellow-50 text-yellow-700 border border-yellow-200'
            }`}>
              {payoutMessage}
            </div>
          )}

          <button
            onClick={handlePayout}
            disabled={payoutLoading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {payoutLoading ? 'Processing...' : 'Process Payout →'}
          </button>
        </div>
      )}
    </div>
  );
}
