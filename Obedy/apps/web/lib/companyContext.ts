export const COMPANY_CONTEXT_KEY = "company_context";

export type CompanyContext = {
  companyId: string;
  slug: string;
  name: string;
  billingModel: string;
};

export function getCompanyContext(): CompanyContext | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(COMPANY_CONTEXT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CompanyContext;
  } catch {
    return null;
  }
}

export function setCompanyContext(ctx: CompanyContext | null): void {
  if (typeof window === "undefined") return;
  if (ctx) window.localStorage.setItem(COMPANY_CONTEXT_KEY, JSON.stringify(ctx));
  else window.localStorage.removeItem(COMPANY_CONTEXT_KEY);
}
