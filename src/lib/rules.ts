/**
 * Rules Engine
 * Evaluates compliance for each deal using traffic-light system:
 * GREEN (PAID) → payout allowed
 * YELLOW (BROKER_SPLIT) → split disbursement only
 * RED (RECORD_ONLY) → attribution only, no payout
 */

import type { RulesInput, RulesResult } from "@/src/types/rules";

/**
 * Main evaluation function
 * Applies compliance rules in order:
 * 1. RESPA check → RECORD_ONLY
 * 2. Healthcare check → RECORD_ONLY
 * 3. Securities without BD → RECORD_ONLY
 * 4. Residential RE → broker check
 * 5. Allowed lanes → PAID
 * 6. Default → RECORD_ONLY (safety)
 */
export function evaluateRules(input: RulesInput): RulesResult {

  // ===== RESPA (Settlement Service) =====
  if (input.isRespa) {
    return {
      mode: "RECORD_ONLY",
      reason: "RESPA §8 - Settlement service referrals cannot receive compensation",
      recordOnlyCategory: "RESPA",
      guards: ["record_only", "respa_restriction"],
    };
  }

  // ===== Healthcare (Anti-Kickback Statute / Stark) =====
  if (input.isHealthcare) {
    return {
      mode: "RECORD_ONLY",
      reason: "AKS/Stark - Healthcare referral compensation prohibited",
      recordOnlyCategory: "HEALTHCARE",
      guards: ["record_only", "healthcare_restriction"],
    };
  }

  // ===== Unregistered Securities Success-Based =====
  if (input.isSecuritiesSuccess && !input.viaBD) {
    return {
      mode: "RECORD_ONLY",
      reason: "Exchange Act - Unregistered success-based securities compensation requires broker-dealer",
      recordOnlyCategory: "SECURITIES",
      guards: ["record_only", "securities_restriction"],
    };
  }

  // ===== Residential Real Estate (Broker-Split or Record-Only) =====
  if (input.lane === "RESIDENTIAL_RE") {
    if (input.licensedPair) {
      return {
        mode: "BROKER_SPLIT",
        reason: "Licensed broker-to-broker residential referral - split disbursement via CDA",
        recordOnlyCategory: null,
        guards: ["broker_split_only"],
      };
    }
    // Unlicensed finder in residential
    return {
      mode: "RECORD_ONLY",
      reason: "Residential referrals from unlicensed parties - record-only attribution",
      recordOnlyCategory: "RESIDENTIAL_RE",
      guards: ["record_only", "unlicensed_residential"],
    };
  }

  // ===== Allowed Success-Based Lanes (CRE, B2B) =====
  if (input.lane === "CRE" || input.lane === "B2B") {
    return {
      mode: "PAID",
      reason: `${input.lane} referrals - success-based compensation allowed`,
      recordOnlyCategory: null,
      guards: [],
    };
  }

  // ===== LAW (Needs Client Consent) =====
  if (input.lane === "LAW") {
    return {
      mode: "PAID",
      reason: "Legal referrals - success-based allowed with client consent",
      recordOnlyCategory: null,
      guards: ["needs_client_consent"],
    };
  }

  // ===== RIA (Needs Promoter Disclosure) =====
  if (input.lane === "RIA") {
    return {
      mode: "PAID",
      reason: "RIA referrals - success-based allowed with promoter disclosure",
      recordOnlyCategory: null,
      guards: ["needs_promoter_disclosure"],
    };
  }

  // ===== Default Safety: Record-Only =====
  return {
    mode: "RECORD_ONLY",
    reason: "Unknown lane or insufficient compliance data - defaulting to record-only for safety",
    recordOnlyCategory: "OTHER",
    guards: ["default_safety"],
  };
}

/**
 * Helper: Check if deal is eligible for payout
 */
export function isEligibleForPayout(result: RulesResult): boolean {
  return result.mode === "PAID";
}

/**
 * Helper: Check if deal requires broker CDA proof
 */
export function requiresBrokerCDA(result: RulesResult): boolean {
  return result.mode === "BROKER_SPLIT";
}

/**
 * Helper: Check if deal is record-only
 */
export function isRecordOnly(result: RulesResult): boolean {
  return result.mode === "RECORD_ONLY";
}
