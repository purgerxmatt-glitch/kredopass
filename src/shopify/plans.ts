export type PlanTier = "free" | "starter" | "growth" | "scale";

export function normalizePlanTier(raw: string | undefined | null): PlanTier {
  const val = String(raw || "").trim().toLowerCase();
  if (val.includes("scale") || val.includes("agency") || val.includes("plus")) return "scale";
  if (val.includes("growth") || val.includes("pro")) return "growth";
  if (val.includes("starter")) return "starter";
  return "free";
}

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
    languages: 5,
    features: {
      empcoOneClickRewrite: false,
      qrPassports: true,
      eudrVault: false,
      batteryPassport: false,
      sha256AuditExport: false,
      weeklyWatcher: false,
      multiStore: false,
    },
    taglineDe: "Bis 50 Produkte · EmpCo- & GPSR-Scan · Öffentliche QR-Pässe · Zero-JS GPSR-Block",
    taglineEn: "Up to 50 products · EmpCo & GPSR scan · Public QR Passports · Zero-JS GPSR block",
  },
  starter: {
    tier: "starter",
    name: "Starter",
    priceUsdMonthly: 29,
    priceUsdAnnual: 278,
    trialDays: 14,
    maxProducts: 500,
    maxAiExtractionsPerMonth: 30,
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
    taglineDe: "Bis 500 Produkte · 1-Klick EmpCo-Fix & Undo · 30 KI-PDFs/Mo · Magic-Links · Audit-ZIP",
    taglineEn: "Up to 500 products · 1-click EmpCo rewrite & undo · 30 AI PDFs/mo · Magic Links · Audit ZIP",
  },
  growth: {
    tier: "growth",
    name: "Growth",
    priceUsdMonthly: 79,
    priceUsdAnnual: 758,
    trialDays: 14,
    maxProducts: 3000,
    maxAiExtractionsPerMonth: 150,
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
    taglineDe: "Bis 3.000 Produkte · 150 KI-PDFs/Mo · EUDR DDS & Batteriepass (2027) · E-Mail-Vault",
    taglineEn: "Up to 3,000 products · 150 AI PDFs/mo · EUDR DDS & Battery Passport (2027) · Email Vault",
  },
  scale: {
    tier: "scale",
    name: "Scale",
    priceUsdMonthly: 149,
    priceUsdAnnual: 1430,
    trialDays: 14,
    maxProducts: 25000,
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
    taglineDe: "Bis 25.000 Produkte · 1.000 KI-PDFs/Mo · Echtzeit-Wächter · 5-Jahres-Archiv & Prio-Support",
    taglineEn: "Up to 25,000 products · 1,000 AI PDFs/mo · Real-time Watcher · 5-Year Vault & Priority Support",
  },
};
