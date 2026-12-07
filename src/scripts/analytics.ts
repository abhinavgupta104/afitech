/**
 * Google Analytics 4 and Microsoft Clarity, behind the visitor's cookie choice.
 *
 * Loaded as a module file, not the vendors' inline snippets: public/.htaccess
 * sends `script-src 'self'` plus the two vendors' domains, which blocks inline
 * code.
 *
 * Consent works like this:
 *   - Advertising storage is denied for everyone. The site runs no ads.
 *   - Visitors in the EEA, the UK and Switzerland start with analytics denied
 *     (Google Consent Mode v2 region default; Clarity applies the same rule to
 *     those countries itself). Nothing is stored until they accept.
 *   - Everyone else starts with analytics allowed, which Indian law permits
 *     today, and can decline from the banner or the footer's "Cookie
 *     settings" at any time.
 *   - A visitor who declines gets neither tool on later pages, and the current
 *     page stops sending.
 * The choice is kept in localStorage for a year, then asked again. The privacy
 * policy (src/pages/privacy-policy.astro) describes exactly this; change both
 * together.
 */
import { analytics } from '../data/site';

export type Choice = 'granted' | 'denied';

type Gtag = (...args: unknown[]) => void;
type Clarity = ((...args: unknown[]) => void) & { q?: unknown[] };

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: Gtag;
    clarity?: Clarity;
    [key: `ga-disable-${string}`]: boolean;
  }
}

const KEY = 'afi-consent';
const YEAR = 365 * 24 * 60 * 60 * 1000;

/** ISO codes of the EEA, the UK and Switzerland. */
const OPT_IN_REGIONS = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU',
  'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES',
  'SE', 'IS', 'LI', 'NO', 'GB', 'CH',
];

const live = location.hostname === analytics.host;
let loaded = false;

export function storedChoice(): Choice | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const { v, t } = JSON.parse(raw) as { v?: string; t?: number };
    if ((v === 'granted' || v === 'denied') && typeof t === 'number' && Date.now() - t < YEAR) return v;
  } catch {
    /* storage blocked or corrupt: treat as no choice */
  }
  return null;
}

function remember(choice: Choice) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: choice, t: Date.now() }));
  } catch {
    /* private mode: the choice lasts for this page only */
  }
}

function addScript(src: string) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.append(s);
}

/** The cookies both tools set on this domain, so a decline removes them. */
function clearCookies() {
  const names = document.cookie
    .split(';')
    .map((c) => c.split('=')[0].trim())
    .filter((n) => /^(_ga|_gid|_gat|_clck|_clsk|CLID|MUID)/.test(n));
  const host = location.hostname;
  for (const n of names) {
    for (const domain of ['', `; domain=${host}`, `; domain=.${host}`]) {
      document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    }
  }
}

function load(choice: Choice | null) {
  if (loaded || !live) return;
  loaded = true;

  if (analytics.ga4) {
    window.dataLayer = window.dataLayer || [];
    // gtag must queue the `arguments` object itself, not an array copy.
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
    const noAds = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
    window.gtag('consent', 'default', { ...noAds, analytics_storage: 'denied', region: OPT_IN_REGIONS, wait_for_update: 500 });
    window.gtag('consent', 'default', { ...noAds, analytics_storage: 'granted' });
    if (choice) window.gtag('consent', 'update', { analytics_storage: choice });
    window.gtag('js', new Date());
    window.gtag('config', analytics.ga4);
    addScript(`https://www.googletagmanager.com/gtag/js?id=${analytics.ga4}`);
  }

  if (analytics.clarity) {
    window.clarity =
      window.clarity ||
      (function clarity() {
        // eslint-disable-next-line prefer-rest-params
        (window.clarity!.q = window.clarity!.q || []).push(arguments);
      } as Clarity);
    if (choice) window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: choice });
    addScript(`https://www.clarity.ms/tag/${analytics.clarity}`);
  }
}

/** Applies a choice made in the banner, now and on later pages. */
export function setChoice(choice: Choice) {
  remember(choice);
  if (choice === 'granted') {
    if (analytics.ga4) window[`ga-disable-${analytics.ga4}`] = false;
    if (!loaded) return load(choice);
    window.gtag?.('consent', 'update', { analytics_storage: 'granted' });
    window.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    return;
  }
  window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
  window.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
  window.clarity?.('stop');
  if (analytics.ga4) window[`ga-disable-${analytics.ga4}`] = true;
  clearCookies();
}

/** Sends one event to GA4 and tags the Clarity session with the same name. */
export function track(name: string, params: Record<string, string | number> = {}) {
  window.gtag?.('event', name, params);
  window.clarity?.('event', name);
}

// Start-up: a visitor who declined gets nothing loaded at all.
const choice = storedChoice();
if (choice !== 'denied') load(choice);

// Calls, WhatsApp and email are how most buyers reach AFI, so each tap is
// counted, with where on the page the link sat.
document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element | null)?.closest?.('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') ?? '';
    const where = link.closest('header') ? 'header' : link.closest('footer') ? 'footer' : 'page';
    if (href.startsWith('tel:')) track('click_to_call', { link_location: where });
    else if (href.startsWith('mailto:')) track('email_click', { link_location: where });
    else if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) track('whatsapp_click', { link_location: where });
  },
  { capture: true }
);
