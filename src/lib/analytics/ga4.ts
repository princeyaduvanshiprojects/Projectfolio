export const DEFAULT_GA_MEASUREMENT_ID = "G-RPMDX9LC26";

export const GA_MEASUREMENT_ID =
  (typeof process !== "undefined" &&
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim()) ||
  DEFAULT_GA_MEASUREMENT_ID;

const VALID_MEASUREMENT_ID_RE = /^G-[A-Z0-9]{4,}$/i;
const SENSITIVE_PARAM_KEYS = new Set([
  "code",
  "token",
  "token_hash",
  "access_token",
  "refresh_token",
  "invitation_token",
  "email",
  "e",
  "password",
  "phone",
  "error_description",
  "next",
  "state",
]);
const SENSITIVE_PARAM_KEY_RE =
  /email|password|pass|token|secret|phone|whatsapp|message|credential|auth|key/i;

const PRODUCTION_ANALYTICS_HOSTS = new Set([
  "projectfolio.store",
  "www.projectfolio.store",
]);

const PENDING_OAUTH_KEY = "pf_ga_pending_oauth_mode";
const RECENT_AUTH_EVENT_KEY = "pf_ga_recent_auth_event";

interface QueuedEvent {
  name: string;
  params: Record<string, string | number | boolean>;
}

let gtagConfigReady = false;
const pendingEventQueue: QueuedEvent[] = [];
const MAX_QUEUED_EVENTS = 50;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function isValidMeasurementId(id: string | undefined | null): id is string {
  return Boolean(id && VALID_MEASUREMENT_ID_RE.test(id.trim()));
}

export function isProductionAnalyticsHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return PRODUCTION_ANALYTICS_HOSTS.has(normalized);
}

/**
 * Only enable GA4 delivery in production builds on the live production host,
 * unless explicitly opted in via NEXT_PUBLIC_GA_ENABLE_DEV=true.
 * Prevents local development, preview frames, and Vercel preview traffic
 * from polluting production GA4 metrics.
 */
export function isAnalyticsEnabled(): boolean {
  if (typeof window === "undefined") return false;
  if (!isValidMeasurementId(GA_MEASUREMENT_ID)) return false;

  if (process.env.NEXT_PUBLIC_GA_ENABLE_DEV === "true") {
    return true;
  }

  if (process.env.NODE_ENV !== "production") {
    return false;
  }

  return isProductionAnalyticsHost(window.location.hostname);
}

function looksLikePii(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  // Email address
  if (/[^\s@]+@[^\s@]+\.[^\s@]{2,}/.test(trimmed)) return true;
  // Phone-like sequences of 8+ digits
  if (trimmed.replace(/\D/g, "").length >= 8 && /^[+\d\s().-]+$/.test(trimmed)) {
    return true;
  }
  return false;
}

/**
 * Removes secrets, invitation tokens, OAuth codes, and PII-like values from
 * URLs before reporting page_path / page_location to Google Analytics.
 */
export function sanitizeAnalyticsPath(pathname: string, search = ""): string {
  let cleanPath = pathname || "/";

  // Never send raw invitation tokens to GA4
  if (cleanPath.startsWith("/invitations/")) {
    cleanPath = "/invitations/[redacted]";
  } else if (cleanPath.startsWith("/reset-password/")) {
    cleanPath = "/reset-password/[redacted]";
  }

  const rawSearch = search.startsWith("?") ? search.slice(1) : search;
  if (!rawSearch) return cleanPath;

  const incoming = new URLSearchParams(rawSearch);
  const safeParams = new URLSearchParams();

  incoming.forEach((value, key) => {
    const lowerKey = key.toLowerCase();
    if (SENSITIVE_PARAM_KEYS.has(lowerKey) || SENSITIVE_PARAM_KEY_RE.test(lowerKey)) {
      return;
    }
    if (looksLikePii(value)) {
      safeParams.set(key, "[redacted]");
      return;
    }
    safeParams.set(key, value.slice(0, 100));
  });

  const qs = safeParams.toString();
  return qs ? `${cleanPath}?${qs}` : cleanPath;
}

export function sanitizeEventParams(
  params?: Record<string, string | number | boolean | undefined | null>
): Record<string, string | number | boolean> {
  if (!params) return {};
  const cleaned: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (SENSITIVE_PARAM_KEY_RE.test(key)) continue;

    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed || looksLikePii(trimmed)) continue;
      cleaned[key] = trimmed.slice(0, 100);
    } else if (typeof value === "number" && Number.isFinite(value)) {
      cleaned[key] = value;
    } else if (typeof value === "boolean") {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export function markGtagConfigReady(): void {
  try {
    if (!isAnalyticsEnabled()) return;
    if (typeof window.gtag !== "function") return;
    gtagConfigReady = true;
    while (pendingEventQueue.length > 0) {
      const item = pendingEventQueue.shift();
      if (item) {
        window.gtag("event", item.name, item.params);
      }
    }
  } catch {
    // Never crash application if analytics is blocked
  }
}

export function sendGtagEvent(
  eventName: string,
  params?: Record<string, string | number | boolean | undefined | null>
): boolean {
  try {
    if (!isAnalyticsEnabled()) return false;
    const safeParams = sanitizeEventParams(params);

    if (!gtagConfigReady || typeof window.gtag !== "function") {
      if (pendingEventQueue.length < MAX_QUEUED_EVENTS) {
        pendingEventQueue.push({ name: eventName, params: safeParams });
      }
      return false;
    }

    window.gtag("event", eventName, safeParams);
    return true;
  } catch {
    return false;
  }
}

export function trackPageView(pathname: string, search = ""): boolean {
  try {
    if (!isAnalyticsEnabled()) return false;
    if (!gtagConfigReady || typeof window.gtag !== "function") return false;

    const pagePath = sanitizeAnalyticsPath(pathname, search);
    const pageLocation = `${window.location.origin}${pagePath}`;

    window.gtag("event", "page_view", {
      page_title: typeof document !== "undefined" ? document.title : undefined,
      page_path: pagePath,
      page_location: pageLocation,
    });
    return true;
  } catch {
    return false;
  }
}

// --- Pending OAuth & Auth Deduplication Helpers (no secrets stored) ---

export function setPendingOAuthMode(mode: "login" | "signup"): void {
  try {
    if (typeof window === "undefined") return;
    window.sessionStorage.setItem(
      PENDING_OAUTH_KEY,
      JSON.stringify({ mode, ts: Date.now() })
    );
  } catch {
    // Ignore storage unavailability
  }
}

export function consumePendingOAuthMode(): "login" | "signup" | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.sessionStorage.getItem(PENDING_OAUTH_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(PENDING_OAUTH_KEY);
    const parsed = JSON.parse(raw) as { mode?: string; ts?: number };
    if (!parsed?.ts || Date.now() - parsed.ts > 15 * 60 * 1000) {
      return null;
    }
    return parsed.mode === "signup" ? "signup" : parsed.mode === "login" ? "login" : null;
  } catch {
    return null;
  }
}

export function markRecentAuthEvent(eventName: "login" | "sign_up"): void {
  try {
    if (typeof window === "undefined") return;
    window.sessionStorage.setItem(
      RECENT_AUTH_EVENT_KEY,
      JSON.stringify({ eventName, ts: Date.now() })
    );
  } catch {
    // Ignore
  }
}

export function wasRecentAuthEventTracked(eventName: "login" | "sign_up"): boolean {
  try {
    if (typeof window === "undefined") return false;
    const raw = window.sessionStorage.getItem(RECENT_AUTH_EVENT_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { eventName?: string; ts?: number };
    if (!parsed?.ts || Date.now() - parsed.ts > 15_000) {
      window.sessionStorage.removeItem(RECENT_AUTH_EVENT_KEY);
      return false;
    }
    return parsed.eventName === eventName;
  } catch {
    return false;
  }
}

// --- Typed Domain Event Helpers ---

export function trackSignUp(method: "email" | "google"): void {
  markRecentAuthEvent("sign_up");
  sendGtagEvent("sign_up", { method });
}

export function trackLogin(method: "email" | "google"): void {
  markRecentAuthEvent("login");
  sendGtagEvent("login", { method });
}

export function trackLogout(): void {
  sendGtagEvent("logout");
}

export function trackProjectView(params: {
  projectSlug: string;
  category?: string | null;
  projectType?: string | null;
  status?: string | null;
}): void {
  sendGtagEvent("project_view", {
    project_slug: params.projectSlug,
    category: params.category || undefined,
    project_type: params.projectType || undefined,
    status: params.status || undefined,
  });
}

export function trackProjectCreate(params: {
  projectType: string;
  status: string;
  visibility: string;
  isDraft: boolean;
}): void {
  sendGtagEvent("project_create", {
    project_type: params.projectType,
    project_status: params.status,
    visibility: params.visibility,
    is_draft: params.isDraft,
  });
}

export function trackProjectSubmit(params: {
  mode: "create" | "edit";
  projectType: string;
  status: string;
  visibility: string;
}): void {
  sendGtagEvent("project_submit", {
    submit_mode: params.mode,
    project_type: params.projectType,
    project_status: params.status,
    visibility: params.visibility,
  });
}

let lastTrackedSearchSig = "";

export function trackProjectSearch(params: {
  searchTerm?: string;
  category?: string;
  projectType?: string;
  tech?: string;
  status?: string;
  team?: string;
  sort?: string;
}): void {
  const cleanTerm = (params.searchTerm || "").trim();
  const safeTerm = cleanTerm && !looksLikePii(cleanTerm) ? cleanTerm.slice(0, 100) : "";

  const sig = JSON.stringify({
    q: safeTerm,
    c: params.category || "",
    t: params.projectType || "",
    k: params.tech || "",
    s: params.status || "",
    m: params.team || "",
    o: params.sort || "",
  });

  if (sig === lastTrackedSearchSig) return;
  lastTrackedSearchSig = sig;

  if (safeTerm) {
    sendGtagEvent("search", {
      search_term: safeTerm,
    });
  }

  sendGtagEvent("project_search", {
    search_term: safeTerm || undefined,
    has_query: Boolean(safeTerm),
    category: params.category || undefined,
    project_type: params.projectType || undefined,
    tech: params.tech || undefined,
    project_status: params.status || undefined,
    team_mode: params.team || undefined,
    sort_by: params.sort || undefined,
  });
}

export function trackCollaborationInviteSent(params: {
  role: string;
  deliveryStatus: string;
}): void {
  sendGtagEvent("collaboration_invite_sent", {
    contributor_role: params.role,
    delivery_status: params.deliveryStatus,
  });
}

export function trackCollaborationInviteAccepted(params?: {
  source?: "dashboard" | "invite_link";
}): void {
  sendGtagEvent("collaboration_invite_accepted", {
    source: params?.source || "dashboard",
  });
}

export function trackProfileView(params: {
  profileHandle: string;
  projectsCount?: number;
  contributionsCount?: number;
}): void {
  sendGtagEvent("profile_view", {
    profile_handle: params.profileHandle,
    projects_count: params.projectsCount,
    contributions_count: params.contributionsCount,
  });
}

export interface SafeOutboundInfo {
  linkType: string;
  destinationHost: string;
}

/**
 * Extracts strictly non-PII domain/category metadata from outbound links.
 * Never returns email addresses, phone digits (wa.me / tel:), tokens, or paths.
 */
export function extractSafeOutboundInfo(
  rawHref: string | null | undefined,
  currentOrigin?: string
): SafeOutboundInfo | null {
  if (!rawHref) return null;
  const href = rawHref.trim();
  if (!href || href.startsWith("#") || href.startsWith("javascript:")) {
    return null;
  }

  const lower = href.toLowerCase();
  if (lower.startsWith("mailto:")) {
    return { linkType: "email", destinationHost: "mailto" };
  }
  if (lower.startsWith("tel:")) {
    return { linkType: "phone", destinationHost: "tel" };
  }

  if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
    return null;
  }

  try {
    const parsed = new URL(href);
    const origin =
      currentOrigin ||
      (typeof window !== "undefined" ? window.location.origin : "");
    if (origin && parsed.origin === origin) {
      return null;
    }

    const host = parsed.hostname.toLowerCase();
    if (host === "wa.me" || host.endsWith(".wa.me") || host === "api.whatsapp.com") {
      return { linkType: "whatsapp", destinationHost: "wa.me" };
    }
    if (host === "github.com" || host.endsWith(".github.com")) {
      return { linkType: "github", destinationHost: host };
    }
    if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
      return { linkType: "linkedin", destinationHost: host };
    }
    return { linkType: "external", destinationHost: host };
  } catch {
    return null;
  }
}

export function trackOutboundLinkClick(info: SafeOutboundInfo): void {
  sendGtagEvent("outbound_link_click", {
    link_type: info.linkType,
    destination_host: info.destinationHost,
  });
}
