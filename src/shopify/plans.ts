export type PlanTier = "free" | "starter" | "pro" | "agency";

export interface PlanDefinition {
  tier: PlanTier;
  name: string;
  priceUsdMonthly: number;
  priceUsdAnnual: number;
  trialDays: number;
  maxProducts: number;
  maxAiExtractionsPerMonth: number;
  maxSupplierLinks: number;
  languages: number;
  features: {
    empcoOneClickRewrite: boolean;
    qrPassports: boolean;
    eudrVault: boolean;
    batteryPassport: boolean;
    sha256AuditExport: boolean;
    weeklyWatcher: boolean;
    multiStore: boolean;
  };
  taglineDe: string;
  taglineEn: string;
}

export const PLANS: Record<PlanTier, PlanDefinition> = {
  free: {
    tier: "free",
    name: "Free",
    priceUsdMonthly: 0,
    priceUsdAnnual: 0,
    trialDays: 0,
    maxProducts: 50,
    maxAiExtractionsPerMonth: 3,
    maxSupplierLinks: 1,
    languages: 2,
    features: {
      empcoOneClickRewrite: false,
      qrPassports: false,
      eudrVault: false,
      batteryPassport: false,
      sha256AuditExport: false,
      weeklyWatcher: false,
      multiStore: false,
    },
    taglineDe: "Kostenloser Risiko-Scan (50 Produkte) + GPSR-Block (25 Produkte)",
    taglineEn: "Free risk scan (50 products) + GPSR storefront block (25 products)",
  },
  starter: {
    tier: "starter",
    name: "Starter",
    priceUsdMonthly: 29,
    priceUsdAnnual: 290,
    trialDays: 14,
    maxProducts: 250,
    maxAiExtractionsPerMonth: 50,
    maxSupplierLinks: 25,
    languages: 5,
    features: {
      empcoOneClickRewrite: true,
      qrPassports: true,
      eudrVault: true,
      batteryPassport: true,
      sha256AuditExport: true,
      weeklyWatcher: true,
      multiStore: false,
    },
    taglineDe: "Für wachsende EU-Shops: EmpCo 1-Klick-Fix, PDF-Agent, QR-Pässe & EUDR",
    taglineEn: "For growing EU brands: EmpCo 1-click fix, PDF agent, QR passports & EUDR",
  },
  pro: {
    tier: "pro",
    name: "Pro",
    priceUsdMonthly: 79,
    priceUsdAnnual: 790,
    trialDays: 14,
    maxProducts: 2000,
    maxAiExtractionsPerMonth: 250,
    maxSupplierLinks: 250,
    languages: 24,
    features: {
      empcoOneClickRewrite: true,
      qrPassports: true,
      eudrVault: true,
      batteryPassport: true,
      sha256AuditExport: true,
      weeklyWatcher: true,
      multiStore: false,
    },
    taglineDe: "Bis 2.000 Produkte, 24 EU-Sprachen, unbegrenzte Lieferanten-Links & Audit-ZIP",
    taglineEn: "Up to 2,000 products, 24 EU languages, unlimited supplier links & audit ZIP",
  },
  agency: {
    tier: "agency",
    name: "Agency / Plus",
    priceUsdMonthly: 149,
    priceUsdAnnual: 1490,
    trialDays: 14,
    maxProducts: 100000,
    maxAiExtractionsPerMonth: 1000,
    maxSupplierLinks: 10000,
    languages: 24,
    features: {
      empcoOneClickRewrite: true,
      qrPassports: true,
      eudrVault: true,
      batteryPassport: true,
      sha256AuditExport: true,
      weeklyWatcher: true,
      multiStore: true,
    },
    taglineDe: "Unlimited Produkte, Shopify Plus, Multi-Store-Vorlagen & Prioritäts-Support",
    taglineEn: "Unlimited products, Shopify Plus, multi-store templates & priority support",
  },
};
