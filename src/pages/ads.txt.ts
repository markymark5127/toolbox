import type { APIRoute } from 'astro';
import { SITE } from '../site';

// AdSense requires /ads.txt. Built from PUBLIC_ADSENSE_CLIENT ("ca-pub-123…").
export const GET: APIRoute = () => {
  const pub = SITE.adsenseClient?.replace(/^ca-/, '');
  const body = pub
    ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`
    : '# No ad sellers authorized yet.\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain' } });
};
