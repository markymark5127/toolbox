// Global site settings. Change the name/tagline here; the URL comes from SITE_URL.
export const SITE = {
  name: 'Tap the Tool',
  tagline: 'Free tools that run on your phone. No sign-up, no uploads.',
  description:
    'Free, fast tools for images, PDFs, health, money, home projects, gaming and code. Everything runs in your browser — no account, and your files never leave your device.',
  themeColor: '#2563eb',
  // AdSense publisher id. Turns on the ad script (auto ads) and /ads.txt.
  // A PUBLIC_ADSENSE_CLIENT build variable overrides it; set it to "off" to disable ads.
  adsenseClient: ((v) => (v === 'off' ? undefined : v))(
    (import.meta.env.PUBLIC_ADSENSE_CLIENT as string | undefined) || 'ca-pub-6923051488488125',
  ),
  // Optional: Cloudflare Web Analytics token (PUBLIC_CF_ANALYTICS_TOKEN).
  cfAnalyticsToken: import.meta.env.PUBLIC_CF_ANALYTICS_TOKEN as string | undefined,
};
