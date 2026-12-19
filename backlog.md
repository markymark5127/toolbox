# Tool backlog

Scored 1–5 each. **Score = Demand × Winnable × Ad value ÷ Effort.** Higher is better.
Demand/Winnable start as estimates — replace with keyword data (volume, difficulty) and Search Console impressions as they come in.

| Tool | Category | Demand | Winnable | Ad value | Effort | Score | Notes |
|---|---|---|---|---|---|---|---|
| PDF to JPG / PNG | pdf | 5 | 2 | 3 | 3 | 10.0 | pdf.js render to canvas; lazy-load |
| Mortgage calculator | money | 5 | 1 | 5 | 2 | 12.5 | Huge competition but very high ad value |
| Loan / auto loan payment | money | 4 | 2 | 5 | 2 | 20.0 | Amortization table |
| Compound interest | money | 4 | 2 | 5 | 2 | 20.0 | |
| Percentage calculator (3 modes) | money | 5 | 2 | 2 | 1 | 20.0 | "what is X% of Y", % change |
| Age calculator | everyday | 4 | 2 | 2 | 1 | 16.0 | Would need an "everyday" category |
| Date difference / days until | everyday | 4 | 2 | 2 | 1 | 16.0 | |
| Unit converter (length/weight/temp) | everyday | 5 | 1 | 2 | 2 | 5.0 | Maybe one page per pair later |
| Macro calculator | health | 4 | 3 | 3 | 2 | 18.0 | Protein/carbs/fat from TDEE |
| Body fat % (US Navy) | health | 4 | 3 | 3 | 2 | 18.0 | |
| Pace calculator (running) | health | 3 | 3 | 2 | 2 | 9.0 | |
| Drywall calculator | diy | 3 | 4 | 4 | 2 | 24.0 | sheets + mud + tape |
| Mulch / gravel / topsoil | diy | 3 | 4 | 4 | 2 | 24.0 | cubic yards + bags |
| Tile calculator | diy | 3 | 4 | 4 | 2 | 24.0 | |
| HVAC BTU calculator | diy | 3 | 3 | 5 | 2 | 22.5 | |
| Roofing squares | diy | 2 | 4 | 5 | 2 | 20.0 | |
| Fence calculator | diy | 2 | 4 | 4 | 2 | 16.0 | |
| FPS ↔ frame time | gaming | 2 | 4 | 2 | 1 | 16.0 | |
| More games in sensitivity converter | gaming | 3 | 4 | 2 | 1 | 24.0 | Only add games with verified yaw values |
| Regex tester | dev | 3 | 2 | 3 | 2 | 9.0 | |
| Cron expression explainer | dev | 2 | 3 | 3 | 2 | 9.0 | |
| UUID generator | dev | 3 | 2 | 3 | 1 | 18.0 | |
| Image to Base64 | dev | 2 | 3 | 3 | 1 | 18.0 | |
| Crop image | image | 4 | 2 | 2 | 3 | 5.3 | Touch-friendly crop UI |
| Rotate / flip image | image | 3 | 3 | 2 | 2 | 9.0 | |
| Remove EXIF / location data | image | 3 | 4 | 2 | 2 | 12.0 | Privacy angle fits the brand |
| Video to GIF | video | 4 | 2 | 2 | 3 | 5.3 | Mediabunny decode + gif encoder |

## Recurring maintenance

- **January each year:** review money tools for anything year-specific.
- **Quarterly:** `npm outdated`, update dependencies, run full tests.

## Shipped
- 2026-12-19 — Audio & Video category: Video to MP3 (MP3/WAV/M4A, optional section), Trim Video & Audio (fast copy or exact cut), Video Converter (MP4/WebM/MOV). Mediabunny + WebCodecs instead of ffmpeg.wasm (its 31 MB core is over Cloudflare's 25 MiB asset limit). Files only — no URL downloading (YouTube ToS / AdSense policy).
- 2026-12-18 — EPUB Cleaner for Kindle

- 2026-12-18 — Initial launch: 35 tools (image conversion pairs, compress, resize, merge/split PDF, BMR, TDEE, BMI, weight-loss timeline, tip, sales tax, profit margin, freelance rate, concrete, paint, sensitivity converter, eDPI, JSON formatter, Base64, JWT decoder).
- 2026-12-18 — Unix timestamp converter (dev): epoch ↔ date, auto-detects s/ms/µs/ns, local + UTC (score 27.0).
