// Global site settings. Change the name/tagline here; the URL comes from SITE_URL.
export const SITE = {
  name: 'Tap the Tool',
  tagline: 'Free tools that run on your phone. No sign-up, no uploads.',
  description:
    'Free, fast tools for images, PDFs, health, money, home projects, gaming and code. Everything runs in your browser — no account, and your files never leave your device.',
  themeColor: '#2563eb',
  // AdSense publisher id, e.g. "ca-pub-1234567890". Paste it here once approved
  // (or set PUBLIC_ADSENSE_CLIENT as a *build* variable). Turns on ads and /ads.txt.
  adsenseClient: (import.meta.env.PUBLIC_ADSENSE_CLIENT as string | undefined) || undefined,
  // Optional: Cloudflare Web Analytics token (PUBLIC_CF_ANALYTICS_TOKEN).
  cfAnalyticsToken: import.meta.env.PUBLIC_CF_ANALYTICS_TOKEN as string | undefined,
};
