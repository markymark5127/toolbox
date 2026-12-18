// Global site settings. Change the name/tagline here; the URL comes from SITE_URL.
export const SITE = {
  name: 'Tap the Tool',
  tagline: 'Free tools that run on your phone. No sign-up, no uploads.',
  description:
    'Free, fast tools for images, PDFs, health, money, home projects, gaming and code. Everything runs in your browser — no account, and your files never leave your device.',
  themeColor: '#f4f6fc',
  // AdSense publisher id. Turns on the ad script (auto ads) and /ads.txt.
  // A PUBLIC_ADSENSE_CLIENT build variable overrides it; set it to "off" to disable ads.
  adsenseClient: ((v) => (v === 'off' ? undefined : v))(
    (import.meta.env.PUBLIC_ADSENSE_CLIENT as string | undefined) || 'ca-pub-6923051488488125',
  ),
  // AdSense ad unit slot ids for the in-page placements (AdSense → Ads → By ad unit → Display ads).
  // Units: "After tool", "In content", "Lists". An empty id turns that placement off.
  // PUBLIC_AD_SLOT_* build variables override these.
  adSlots: {
    /** Tool pages: under the tool, after the user has their result. */
    afterTool: (import.meta.env.PUBLIC_AD_SLOT_AFTER_TOOL as string | undefined) || '8315572194',
    /** Tool pages: between "About this tool" and the FAQ. */
    inContent: (import.meta.env.PUBLIC_AD_SLOT_IN_CONTENT as string | undefined) || '1750163843',
    /** Home and category pages: between tool lists. */
    list: (import.meta.env.PUBLIC_AD_SLOT_LIST as string | undefined) || '5497837164',
  },
  // Optional: Cloudflare Web Analytics token (PUBLIC_CF_ANALYTICS_TOKEN).
  cfAnalyticsToken: import.meta.env.PUBLIC_CF_ANALYTICS_TOKEN as string | undefined,
};
