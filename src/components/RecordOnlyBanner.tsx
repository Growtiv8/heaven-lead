/**
 * RecordOnlyBanner Component
 * 
 * Shows when a deal is classified as RECORD_ONLY.
 * Displays the reason and suggests conversion paths.
 * 
 * Usage in app/(dashboard)/deals/[id]/page.tsx
 */

"use client";

import React from "react";
import type { RulesResult } from "@/src/types/rules";

interface RecordOnlyBannerProps {
  result: RulesResult;
}

export function RecordOnlyBanner({ result }: RecordOnlyBannerProps) {
  const categoryMessages: Record<string, string> = {
    RESPA: "Settlement service referrals cannot receive compensation per RESPA §8. You can still receive attribution and appear on leaderboards.",
    HEALTHCARE:
      "Healthcare referrals are restricted under Anti-Kickback Statute and Stark Law. Record-only attribution is available.",
    SECURITIES:
      "Unregistered securities success-based compensation requires a broker-dealer. Consider partnering with a registered BD.",
    RESIDENTIAL_RE:
      "Residential referrals from unlicensed parties cannot receive compensation. You can gain attribution only.",
    OTHER:
      "This referral cannot be compensated. You will receive record-only attribution.",
  };

  const message = result.recordOnlyCategory
    ? categoryMessages[result.recordOnlyCategory]
    : result.reason;

  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
      <div className="flex items-start gap-3">
        <div className="shrink-0 mt-0.5">
          <svg
            className="w-5 h-5 text-red-600"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-red-900">
            Record-Only Attribution
          </h3>
          <p className="text-sm text-red-800 mt-1">{message}</p>
          <p className="text-xs text-red-700 mt-2 font-medium">
            Reason: {result.reason}
          </p>
        </div>
      </div>

      {/* Conversion CTA (if applicable) */}
      {result.recordOnlyCategory === "RESIDENTIAL_RE" && (
        <div className="mt-4 pt-4 border-t border-red-200">
          <p className="text-sm text-red-900 font-medium mb-2">
            Want to enable payout?
          </p>
          <button className="inline-block px-3 py-2 bg-red-600 text-white text-sm font-medium rounded hover:bg-red-700">
            Find Licensed Partner
          </button>
        </div>
      )}
    </div>
  );
}
