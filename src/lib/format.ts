export type SupportedCurrency = "INR" | "USD";

// Temporary static FX for display/conversion only. Replace with live FX rates when payments go live.
export const USD_TO_INR = 83;

export function currencyForCountry(countryCode?: string | null): SupportedCurrency {
  return (countryCode || "").toUpperCase() === "IN" ? "INR" : "USD";
}

export function localeForCountry(countryCode?: string | null): string {
  return (countryCode || "").toUpperCase() === "IN" ? "en-IN" : "en-US";
}

export function convertFromUsd(amountUsd: number, currency: SupportedCurrency): number {
  const safeAmount = Number(amountUsd);
  const amount = Number.isFinite(safeAmount) ? safeAmount : 0;
  return currency === "INR" ? amount * USD_TO_INR : amount;
}

export function formatMoneyFromUsd(
  amountUsd: number,
  options?: { countryCode?: string | null; currency?: SupportedCurrency; maximumFractionDigits?: number }
) {
  const currency = options?.currency ?? currencyForCountry(options?.countryCode);
  const locale = localeForCountry(options?.countryCode);
  const value = convertFromUsd(amountUsd, currency);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: options?.maximumFractionDigits ?? 0,
  }).format(value);
}

export function detectCountryFromBrowser(): string {
  if (typeof window === "undefined") return "US";
  const lang = (navigator.language || "").toLowerCase();
  let tz = "";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    tz = "";
  }
  if (lang.includes("-in") || lang === "hi" || tz === "Asia/Kolkata" || tz === "Asia/Calcutta") return "IN";
  return "US";
}
