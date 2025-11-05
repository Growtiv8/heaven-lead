'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { generateVCard, getVCardFilename } from '@/lib/vcard';

interface HaloLinkData {
  id: string;
  slug: string;
  lane: string;
  state: string;
  finderDisplay: string;
  finderName: string;
  finderEmail: string;
  finderPhone: string;
  finderCompany?: string;
  finderTitle?: string;
  termsJson: {
    intro: string;
    terms: string[];
  };
  status: 'SENT' | 'ACCEPTED' | 'EXPIRED';
  publicLink?: string;
  expiresAt: string;
}

export default function PublicHaloLinkPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [link, setLink] = useState<HaloLinkData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [signing, setSigning] = useState(false);

  useEffect(() => {
    const fetchLink = async () => {
      try {
        const response = await fetch(`/api/halo-links/${slug}`);
        
        if (!response.ok) {
          if (response.status === 410) {
            setError('This link has expired');
          } else if (response.status === 404) {
            setError('Link not found or has been removed');
          } else {
            setError('Failed to load link');
          }
          return;
        }

        const data = await response.json() as HaloLinkData;
        setLink(data);
      } catch {
        setError('Failed to load link. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchLink();
  }, [slug]);

  const handleDownloadVCard = () => {
    if (!link) return;

    const vcardContent = generateVCard({
      name: link.finderName,
      email: link.finderEmail,
      phone: link.finderPhone,
      company: link.finderCompany,
      title: link.finderTitle,
    });

    const blob = new Blob([vcardContent], { type: 'text/vcard' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = getVCardFilename(link.finderName);
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const handleSign = async () => {
    if (!link?.publicLink) {
      setError('Document link not available');
      return;
    }

    setSigning(true);
    try {
      // In a real app, this would open the HighLevel document
      // For MVP, we'll redirect to the document and simulate the webhook
      window.open(link.publicLink, '_blank');

      // Show message
      setRevealed(true);
      alert(
        'Document opened in new window. After signing, the contact will be revealed and you will receive a confirmation email.'
      );
    } catch {
      setError('Failed to open document');
    } finally {
      setSigning(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading introduction...</p>
        </div>
      </div>
    );
  }

  if (error || !link) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md bg-white p-8 rounded-lg shadow-lg">
          <div className="text-center">
            <div className="text-4xl mb-4">❌</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Link Not Found</h1>
            <p className="text-gray-600">{error || 'This introduction link is no longer available.'}</p>
          </div>
        </div>
      </div>
    );
  }

  // Check if expired
  if (new Date() > new Date(link.expiresAt)) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md bg-white p-8 rounded-lg shadow-lg">
          <div className="text-center">
            <div className="text-4xl mb-4">⏰</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Link Expired</h1>
            <p className="text-gray-600">This introduction link expired on {new Date(link.expiresAt).toLocaleDateString()}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-6 py-4">
          <h1 className="text-2xl font-bold text-blue-600">Heaven Lead</h1>
          <p className="text-sm text-gray-500">Introduction & Referral</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-6 py-12">
        {/* Card */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {/* Status Badge */}
          <div className="bg-linear-to-r from-blue-600 to-indigo-600 px-6 py-4 text-white">
            <p className="text-sm font-medium">Referral Introduction</p>
            <p className="text-2xl font-bold mt-1">{link.lane} • {link.state}</p>
          </div>

          {/* Content */}
          <div className="p-8 space-y-6">
            {/* Finder Info (Obscured before sign, Revealed after) */}
            <div>
              <p className="text-sm text-gray-600 mb-2">Professional Contact</p>
              {!revealed ? (
                <div className="bg-gray-100 px-4 py-4 rounded-lg border-2 border-dashed border-gray-300">
                  <p className="text-gray-700 font-medium">👤 {link.finderDisplay}</p>
                  <p className="text-xs text-gray-500 mt-2">Details will be revealed after you sign the agreement</p>
                </div>
              ) : (
                <div className="bg-green-50 px-4 py-4 rounded-lg border-2 border-green-300">
                  <p className="text-lg font-bold text-gray-900">{link.finderName}</p>
                  {link.finderTitle && <p className="text-sm text-gray-700">{link.finderTitle}</p>}
                  {link.finderCompany && <p className="text-sm text-gray-700">{link.finderCompany}</p>}
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-gray-700">
                      <a href={`mailto:${link.finderEmail}`} className="text-blue-600 hover:underline">
                        {link.finderEmail}
                      </a>
                    </p>
                    <p className="text-sm text-gray-700">
                      <a href={`tel:${link.finderPhone}`} className="text-blue-600 hover:underline">
                        {link.finderPhone}
                      </a>
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Lane & State Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">Industry Lane</p>
                <p className="text-lg font-bold text-gray-900">{link.lane}</p>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">Geography</p>
                <p className="text-lg font-bold text-gray-900">{link.state}</p>
              </div>
            </div>

            {/* Terms */}
            {link.termsJson && (
              <div>
                <p className="text-sm font-semibold text-gray-900 mb-3">Terms & Conditions</p>
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-2">
                  <p className="text-sm text-gray-700">{link.termsJson.intro}</p>
                  <ul className="space-y-2 mt-3">
                    {Array.isArray(link.termsJson.terms) &&
                      link.termsJson.terms.map((term, i) => (
                        <li key={i} className="flex gap-2 text-sm text-gray-700">
                          <span className="text-blue-600 shrink-0">✓</span>
                          <span>{term}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-4 border-t border-gray-200 space-y-3">
              {!revealed ? (
                <>
                  <button
                    onClick={handleDownloadVCard}
                    className="w-full px-6 py-3 bg-white border-2 border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 transition font-semibold"
                  >
                    📥 Download Contact Card (vCard)
                  </button>
                  <button
                    onClick={handleSign}
                    disabled={signing}
                    className="w-full px-6 py-3 bg-linear-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition font-semibold text-lg"
                  >
                    {signing ? 'Opening Document...' : '📝 Sign & Reveal Contact'}
                  </button>
                </>
              ) : (
                <div className="bg-green-50 border border-green-300 rounded-lg p-4 text-center">
                  <p className="text-green-900 font-semibold mb-2">✓ Introduction Accepted</p>
                  <p className="text-sm text-green-700">
                    The contact has been revealed. Check your email for a confirmation and next steps.
                  </p>
                </div>
              )}
            </div>

            {/* Footer Info */}
            <div className="text-center pt-4">
              <p className="text-xs text-gray-500">
                Expires: {new Date(link.expiresAt).toLocaleDateString()} •{' '}
                <Link href="/" className="text-blue-600 hover:underline">
                  Back to Heaven Lead
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
