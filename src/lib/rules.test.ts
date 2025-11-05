import { describe, it, expect } from "vitest";
import { evaluateRules, isRecordOnly, requiresBrokerCDA, isEligibleForPayout } from "@/src/lib/rules";
import type { RulesInput } from "@/src/types/rules";

describe("Rules Engine — Traffic-Light Compliance", () => {
  // ===== RED: RECORD_ONLY =====

  describe("RED (RECORD_ONLY) — No Payout", () => {
    it("should flag RESPA as RECORD_ONLY", () => {
      const input: RulesInput = {
        lane: "CRE",
        state: "CA",
        isRespa: true,
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("RECORD_ONLY");
      expect(result.recordOnlyCategory).toBe("RESPA");
      expect(isRecordOnly(result)).toBe(true);
      expect(result.reason).toContain("RESPA §8");
    });

    it("should flag healthcare as RECORD_ONLY", () => {
      const input: RulesInput = {
        lane: "LAW",
        state: "CA",
        isHealthcare: true,
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("RECORD_ONLY");
      expect(result.recordOnlyCategory).toBe("HEALTHCARE");
      expect(result.reason).toContain("AKS/Stark");
    });

    it("should flag unregistered securities success as RECORD_ONLY", () => {
      const input: RulesInput = {
        lane: "RIA",
        state: "CA",
        isSecuritiesSuccess: true,
        viaBD: false,
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("RECORD_ONLY");
      expect(result.recordOnlyCategory).toBe("SECURITIES");
      expect(result.reason).toContain("broker-dealer");
    });

    it("should flag residential RE unlicensed as RECORD_ONLY", () => {
      const input: RulesInput = {
        lane: "RESIDENTIAL_RE",
        state: "CA",
        licensedPair: false,
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("RECORD_ONLY");
      expect(result.recordOnlyCategory).toBe("RESIDENTIAL_RE");
      expect(result.reason).toContain("unlicensed");
    });
  });

  // ===== YELLOW: BROKER_SPLIT =====

  describe("YELLOW (BROKER_SPLIT) — Licensed-Only Split", () => {
    it("should allow BROKER_SPLIT for licensed residential pair", () => {
      const input: RulesInput = {
        lane: "RESIDENTIAL_RE",
        state: "CA",
        licensedPair: true,
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("BROKER_SPLIT");
      expect(requiresBrokerCDA(result)).toBe(true);
      expect(result.reason).toContain("Licensed broker-to-broker");
    });
  });

  // ===== GREEN: PAID =====

  describe("GREEN (PAID) — Payout Allowed", () => {
    it("should allow payout for CRE lane", () => {
      const input: RulesInput = {
        lane: "CRE",
        state: "CA",
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("PAID");
      expect(isEligibleForPayout(result)).toBe(true);
      expect(result.guards).toHaveLength(0);
    });

    it("should allow payout for B2B lane", () => {
      const input: RulesInput = {
        lane: "B2B",
        state: "NY",
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("PAID");
      expect(isEligibleForPayout(result)).toBe(true);
    });

    it("should allow payout for LAW with client consent guard", () => {
      const input: RulesInput = {
        lane: "LAW",
        state: "CA",
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("PAID");
      expect(result.guards).toContain("needs_client_consent");
    });

    it("should allow payout for RIA with promoter disclosure guard", () => {
      const input: RulesInput = {
        lane: "RIA",
        state: "CA",
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("PAID");
      expect(result.guards).toContain("needs_promoter_disclosure");
    });
  });

  // ===== Regulatory Override: Securities with BD =====

  describe("Securities with Broker-Dealer", () => {
    it("should allow payout for securities through broker-dealer", () => {
      const input: RulesInput = {
        lane: "RIA",
        state: "CA",
        isSecuritiesSuccess: true,
        viaBD: true, // Licensed through BD
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("PAID");
      expect(isEligibleForPayout(result)).toBe(true);
    });
  });

  // ===== Default Safety =====

  describe("Default Safety (Unknown Lane)", () => {
    it("should default to RECORD_ONLY for unknown lane", () => {
      const input: RulesInput = {
        lane: "OTHER",
        state: "CA",
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("RECORD_ONLY");
      expect(result.guards).toContain("default_safety");
    });
  });

  // ===== Priority: RESPA overrides lane =====

  describe("Compliance Priority (RESPA > Lane)", () => {
    it("RESPA should override CRE lane", () => {
      const input: RulesInput = {
        lane: "CRE",
        state: "CA",
        isRespa: true,
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("RECORD_ONLY");
      expect(result.recordOnlyCategory).toBe("RESPA");
    });

    it("Healthcare should override B2B lane", () => {
      const input: RulesInput = {
        lane: "B2B",
        state: "CA",
        isHealthcare: true,
      };
      const result = evaluateRules(input);
      expect(result.mode).toBe("RECORD_ONLY");
      expect(result.recordOnlyCategory).toBe("HEALTHCARE");
    });
  });
});
