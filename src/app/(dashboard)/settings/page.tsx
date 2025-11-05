'use client';

import { useSession } from 'next-auth/react';

export default function SettingsPage() {
  const { data: session } = useSession();

  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Settings</h1>

      {/* Account Information */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Account Information</h2>
        <div className="space-y-4">
          <div>
            <p className="text-sm text-gray-600">Email</p>
            <p className="text-lg font-medium text-gray-900">{session?.user?.email}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Name</p>
            <p className="text-lg font-medium text-gray-900">{session?.user?.name || 'Not set'}</p>
          </div>
        </div>
      </div>

      {/* Organization */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Organization</h2>
        <p className="text-sm text-gray-600 mb-4">Team management coming soon</p>
        <button disabled className="px-4 py-2 bg-gray-300 text-gray-600 rounded-lg cursor-not-allowed">
          Invite Team Member (Coming Soon)
        </button>
      </div>

      {/* Integrations */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Integrations</h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded border border-gray-200">
            <div>
              <p className="font-medium text-gray-900">Stripe</p>
              <p className="text-sm text-gray-600">Payout processing</p>
            </div>
            <span className="text-sm text-yellow-600 font-medium">Configured</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded border border-gray-200">
            <div>
              <p className="font-medium text-gray-900">HighLevel</p>
              <p className="text-sm text-gray-600">E-signature documents</p>
            </div>
            <span className="text-sm text-yellow-600 font-medium">Configured</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded border border-gray-200">
            <div>
              <p className="font-medium text-gray-900">Supabase</p>
              <p className="text-sm text-gray-600">Evidence file storage</p>
            </div>
            <span className="text-sm text-yellow-600 font-medium">Configured</span>
          </div>
        </div>
      </div>
    </div>
  );
}
