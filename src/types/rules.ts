/**
 * Rules Engine Types
 * Defines the compliance traffic-light system: PAID, BROKER_SPLIT, RECORD_ONLY
 */

export type Lane = 
  | "CRE"
  | "B2B"
  | "LAW"
  | "RIA"
  | "RESIDENTIAL_RE"
  | "OTHER";

export type TrafficMode = 
  | "PAID"
  | "BROKER_SPLIT"
  | "RECORD_ONLY";

export type RecordOnlyCategory =
  | "RESPA"
  | "HEALTHCARE"
  | "SECURITIES"
  | "RESIDENTIAL_RE"
  | "OTHER"
  | null;

export interface RulesInput {
  lane: Lane;
  state: string;
  isRespa?: boolean;
  isHealthcare?: boolean;
  isSecuritiesSuccess?: boolean;
  isResidential?: boolean;
  licensedPair?: boolean;
  viaBD?: boolean;
  receiverLicenses?: string[];
}

export interface RulesResult {
  mode: TrafficMode;
  reason: string;
  recordOnlyCategory?: RecordOnlyCategory;
  guards: string[];
}

export interface RulesConfig {
  switches: {
    record_only: string[];
    broker_split_only: string[];
    success_allowed: string[];
    needs_client_consent: string[];
    needs_promoter_disclosure: string[];
  };
}

export const DEFAULT_RULES_CONFIG: RulesConfig = {
  switches: {
    record_only: ["RESPA", "HEALTHCARE", "UNREGISTERED_SECURITIES_SUCCESS"],
    broker_split_only: ["RESIDENTIAL_RE"],
    success_allowed: ["CRE", "B2B"],
    needs_client_consent: ["LAW"],
    needs_promoter_disclosure: ["RIA"],
  },
};
