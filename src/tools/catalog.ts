import type { CategoryId, Tool } from './types';
import { PAIRS, pairTool } from './image-formats';

const imageTools: Tool[] = [
  {
    slug: 'image-converter',
    category: 'image',
    name: 'Image Converter',
    title: 'Image Converter — HEIC, PNG, JPG, WEBP to Any Format',
    description: 'Free image converter for your phone. Convert HEIC, PNG, JPG, WEBP, AVIF, GIF and BMP to JPG, PNG, WEBP or PDF. No upload, no sign-up.',
    lede: 'Convert almost any photo to JPG, PNG, WEBP or PDF without uploading it anywhere.',
    emoji: '🖼️',
    kind: { type: 'image-convert' },
    howTo: ['Choose one or more images.', 'Pick the format you want.', 'Tap Convert and save your files.'],
    about: [
      'This converter reads HEIC (iPhone), PNG, JPG, WEBP, AVIF, GIF and BMP images and saves them as JPG, PNG, WEBP or PDF.',
      'It runs entirely in your browser, so your photos stay on your device. Big batches depend on your phone’s memory — if it struggles, convert a few at a time.',
    ],
    faq: [
      { q: 'Which format should I pick?', a: 'JPG for photos you want to share anywhere, PNG for screenshots or images with transparency, WEBP for websites, and PDF for documents and forms.' },
      { q: 'Does converting lower the quality?', a: 'PNG is lossless. JPG and WEBP use the quality slider — 90% looks identical to most people while saving lots of space.' },
    ],
    keywords: ['photo', 'convert', 'format'],
  },
  {
    slug: 'compress-image',
    category: 'image',
    name: 'Compress Image',
    title: 'Compress Image — Reduce Photo File Size Free',
    description: 'Shrink JPG, PNG, HEIC and WEBP photos to a smaller file size on your phone. Set quality and max size. Free, private, no upload.',
    lede: 'Make photos small enough to email, upload or text — without visible quality loss.',
    emoji: '🗜️',
    kind: { type: 'image-convert', to: 'jpg', mode: 'compress' },
    howTo: ['Choose your photos.', 'Lower the quality and/or max width until the size looks right.', 'Tap Convert and save the smaller files.'],
    about: [
      'Most phone photos are 3–6 MB. Re-saving as JPG or WEBP at 70–85% quality and limiting the longest side to around 2000 pixels usually cuts that by 80–90% with no visible difference on a screen.',
      'Compression happens on your device, so it’s private and fast.',
    ],
    faq: [
      { q: 'What quality should I use?', a: 'Start at 80%. Go lower for email attachments, higher for photos you plan to print.' },
      { q: 'Why is my PNG not getting smaller?', a: 'PNG is lossless, so quality settings don’t apply. Choose JPG or WEBP output to compress photos.' },
    ],
    keywords: ['shrink', 'reduce', 'size', 'kb', 'mb', 'optimize'],
  },
  {
    slug: 'resize-image',
    category: 'image',
    name: 'Resize Image',
    title: 'Resize Image — Change Photo Dimensions Online Free',
    description: 'Resize photos to a max width or height in pixels on your phone. Keeps the aspect ratio. Works with HEIC, JPG, PNG and WEBP. No upload.',
    lede: 'Scale photos down to an exact size in pixels, keeping their shape.',
    emoji: '📐',
    kind: { type: 'image-convert', mode: 'resize' },
    howTo: ['Choose your images.', 'Enter the largest width/height you want in pixels.', 'Pick a format and tap Convert.'],
    about: [
      'Resizing keeps the original proportions: the longest side is scaled to your max size and the other side follows. Images already smaller than your max are left at their size.',
      'Common sizes: 1080 px for Instagram, 1920 px for full HD screens, 800 px for email or web forms.',
    ],
    faq: [
      { q: 'Will it stretch my photo?', a: 'No. The aspect ratio is always kept.' },
      { q: 'Can it make small images bigger?', a: 'No — enlarging adds blur without adding detail, so images are only scaled down.' },
    ],
    keywords: ['dimensions', 'pixels', 'scale', 'smaller'],
  },
  ...PAIRS.map(([f, t]) => pairTool(f, t)),
];

const pdfTools: Tool[] = [
  {
    slug: 'epub-cleaner',
    category: 'pdf',
    name: 'EPUB Cleaner for Kindle',
    title: 'EPUB Cleaner for Kindle — Repair EPUB Files Privately',
    description: 'Fix common EPUB errors before using Send to Kindle. Scan multiple books, review the repairs and save separate copies without uploading your files.',
    lede: 'Check your books for common Send to Kindle problems and save repaired copies. Your originals stay untouched.',
    emoji: '📖',
    kind: { type: 'epub-clean' },
    keywords: ['ebook', 'send to kindle', 'mobi7', 'fix epub', 'repair'],
    howTo: [
      'Choose one or more DRM-free EPUB books. Scanning starts automatically.',
      'Review the changes or error message for each book.',
      'Download the cleaned copies and submit them through Send to Kindle.',
    ],
    about: [
      'An EPUB is a ZIP archive. Its first entry should be an uncompressed mimetype file. This tool rebuilds that structure and checks the package, reading order and local resources.',
      'The cleaner removes legacy Amazon mobi7 markers and invalid control characters. It repairs stray ampersands and common HTML entities in XML while keeping chapter text, styles and images. It stops if it cannot read the result safely.',
    ],
    faq: [
      { q: 'Will every book work on Kindle?', a: 'Amazon performs its own conversion. A clean scan cannot guarantee acceptance. Missing chapters, unsupported layouts and broken links may still need an ebook editor.' },
      { q: 'Why did my book get skipped?', a: 'Encrypted or signed books, including some with obfuscated fonts, are skipped. For browser memory limits, each book must fit within 64 MiB compressed and 128 MiB unpacked.' },
      { q: 'Does this convert to AZW3?', a: 'The download stays in EPUB format for Send to Kindle. It does not convert the book for USB transfer.' },
    ],
  },
  {
    slug: 'merge-pdf',
    category: 'pdf',
    name: 'Merge PDF',
    title: 'Merge PDF Files — Combine PDFs Free, No Upload',
    description: 'Combine multiple PDF files into one on your phone. Reorder files before merging. Free, private — your PDFs never leave your device.',
    lede: 'Combine several PDFs into one file, in the order you choose.',
    emoji: '📎',
    kind: { type: 'pdf-merge' },
    howTo: ['Tap “Choose PDFs” and select two or more files.', 'Use the arrows to put them in order.', 'Tap Merge and save the combined PDF.'],
    about: [
      'Merging keeps every page exactly as it was — text, images and links are copied, not re-rendered.',
      'Password-protected PDFs can’t be merged until the password is removed.',
    ],
    faq: [
      { q: 'Is there a file limit?', a: 'No fixed limit. Very large files depend on your device’s memory.' },
      { q: 'Are my documents uploaded?', a: 'No. Merging happens in your browser, so it’s safe for private documents.' },
    ],
    keywords: ['combine', 'join', 'pdf'],
    related: ['split-pdf', 'jpg-to-pdf'],
  },
  {
    slug: 'split-pdf',
    category: 'pdf',
    name: 'Split PDF',
    title: 'Split PDF — Extract Pages from a PDF Free',
    description: 'Extract pages or split a PDF into separate files on your phone. Choose page ranges like 1-3, 5. Free, no upload, no sign-up.',
    lede: 'Pull out just the pages you need, or split every page into its own PDF.',
    emoji: '✂️',
    kind: { type: 'pdf-split' },
    howTo: ['Choose a PDF.', 'Type the pages you want (e.g. 1-3, 5) or pick “every page”.', 'Tap Split and save the result.'],
    about: ['Page ranges use commas and dashes: “1-3, 7, 10-12”. Pages are copied as-is, so quality doesn’t change.'],
    faq: [
      { q: 'Can I remove pages instead?', a: 'Yes — just list the pages you want to keep and save that as your new PDF.' },
      { q: 'Does it work with scanned PDFs?', a: 'Yes. Scanned pages are images inside the PDF and are copied unchanged.' },
    ],
    keywords: ['extract', 'pages', 'separate', 'remove pages'],
    related: ['merge-pdf'],
  },
];

const calc = (calc: string) => ({ type: 'calc' as const, calc });

const healthTools: Tool[] = [
  {
    slug: 'bmr-calculator',
    category: 'health',
    name: 'BMR Calculator',
    title: 'BMR Calculator — Basal Metabolic Rate (Mifflin-St Jeor)',
    description: 'Calculate your basal metabolic rate — the calories you burn at rest — with the Mifflin-St Jeor and Harris-Benedict equations. US or metric.',
    lede: 'Find out how many calories your body burns at complete rest.',
    emoji: '🔥',
    kind: calc('bmr'),
    howTo: ['Choose US or metric units.', 'Enter your sex, age, height and weight.', 'Your BMR updates instantly.'],
    about: [
      'Basal metabolic rate (BMR) is the energy your body uses to keep you alive at rest — breathing, circulation, temperature. It’s usually 60–70% of the calories you burn in a day.',
      'We use the <strong>Mifflin-St Jeor</strong> equation, which research has found to be the most accurate simple formula for most adults: <br><code>Men: 10 × kg + 6.25 × cm − 5 × age + 5</code><br><code>Women: 10 × kg + 6.25 × cm − 5 × age − 161</code>',
      'The revised Harris-Benedict result is shown for comparison. Both are estimates — muscle mass, health conditions and medications can shift your real number.',
    ],
    faq: [
      { q: 'What’s the difference between BMR and TDEE?', a: 'BMR is calories at rest. TDEE (total daily energy expenditure) adds activity on top. Use the TDEE calculator to plan how much to eat.' },
      { q: 'Should I eat my BMR to lose weight?', a: 'Not usually. Eating below your BMR long-term isn’t recommended without medical guidance. Plan from your TDEE instead.' },
    ],
    keywords: ['metabolism', 'calories', 'rmr', 'resting'],
    related: ['tdee-calculator', 'weight-loss-calculator'],
    disclaimer: 'health',
  },
  {
    slug: 'tdee-calculator',
    category: 'health',
    name: 'TDEE Calculator',
    title: 'TDEE Calculator — How Many Calories Do I Burn a Day?',
    description: 'Estimate your total daily energy expenditure and maintenance calories, plus targets to lose or gain weight at a safe pace.',
    lede: 'Your maintenance calories, and what to eat to lose or gain at a sensible pace.',
    emoji: '⚡',
    kind: calc('tdee'),
    howTo: ['Enter your details and pick an activity level honestly — most people overestimate.', 'Read your maintenance calories and the targets below it.'],
    about: [
      'TDEE = BMR × activity factor. The factors range from 1.2 (desk job, no exercise) to 1.9 (very hard daily training or a physical job).',
      'A deficit of about 500 kcal/day is roughly 1 lb (0.45 kg) a week of weight loss. Targets here never go below 1,200 kcal (women) or 1,500 kcal (men), common minimums without medical supervision.',
    ],
    faq: [
      { q: 'Which activity level should I choose?', a: 'If unsure, pick one level lower than you think. Track your weight for 2–3 weeks and adjust.' },
      { q: 'Why isn’t my weight changing at these calories?', a: 'Calorie tracking is often off by 10–20%. Weigh food, be consistent for a few weeks, then adjust by 100–200 kcal.' },
    ],
    keywords: ['maintenance calories', 'calories per day', 'energy'],
    related: ['bmr-calculator', 'weight-loss-calculator'],
    disclaimer: 'health',
  },
  {
    slug: 'bmi-calculator',
    category: 'health',
    name: 'BMI Calculator',
    title: 'BMI Calculator — Body Mass Index for Adults',
    description: 'Calculate your body mass index in US or metric units, see your category and the BMI 18.5–24.9 weight range for your height.',
    lede: 'Your BMI, its category, and the matching weight range for your height.',
    emoji: '⚖️',
    kind: calc('bmi'),
    howTo: ['Choose units.', 'Enter height and weight.', 'See your BMI and category.'],
    about: [
      'BMI = weight (kg) ÷ height (m)². Adult categories: under 18.5 underweight, 18.5–24.9 healthy weight, 25–29.9 overweight, 30+ obesity.',
      'BMI is a quick screening tool, not a diagnosis. Athletes and older adults are often misclassified because it can’t tell muscle from fat.',
    ],
    faq: [{ q: 'Is BMI accurate?', a: 'It’s useful for populations and a rough personal check. Waist size and body-fat measurements add context.' }],
    keywords: ['body mass index', 'weight', 'height'],
    related: ['tdee-calculator'],
    disclaimer: 'health',
  },
  {
    slug: 'weight-loss-calculator',
    category: 'health',
    name: 'Weight Loss Timeline',
    title: 'How Long to Lose Weight? Weight Loss Timeline Calculator',
    description: 'Estimate how many weeks it will take to reach your goal weight at a safe pace, with daily calorie targets that adjust as you lose.',
    lede: 'See roughly when you could reach your goal weight at a safe, steady pace.',
    emoji: '📅',
    kind: calc('weight-loss-timeline'),
    howTo: ['Enter your current details and activity level.', 'Enter a goal weight and choose a pace.', 'See your estimated timeline and calorie targets.'],
    about: [
      'The calculator simulates week by week: as you lose weight your calorie needs drop, so it recalculates your TDEE each week rather than assuming a straight line.',
      'Paces are limited to 0.5–2 lb a week, and daily calories never drop below 1,200 (women) or 1,500 (men). Goals below a healthy BMI aren’t calculated.',
    ],
    faq: [
      { q: 'Is 2 lb a week safe?', a: 'It’s generally considered the upper end for most adults. Slower paces are easier to stick to and preserve more muscle.' },
      { q: 'Why did my timeline get longer than expected?', a: 'Your calorie needs drop as you get lighter, and the calorie floor can limit the deficit — both slow things down near the end.' },
    ],
    keywords: ['lose weight', 'goal weight', 'diet', 'how long', 'calories'],
    related: ['tdee-calculator', 'bmi-calculator'],
    disclaimer: 'health',
  },
];

const moneyTools: Tool[] = [
  {
    slug: 'tip-calculator',
    category: 'money',
    name: 'Tip Calculator',
    title: 'Tip Calculator — Split the Bill',
    description: 'Quick tip calculator for restaurants and services. Split the bill between friends and round up per person.',
    lede: 'Work out the tip and split the bill in a couple of taps.',
    emoji: '🍽️',
    kind: calc('tip'),
    howTo: ['Enter the bill.', 'Set the tip % and number of people.', 'Read what each person pays.'],
    about: ['In the US, 15–20% is typical for sit-down restaurants, and 20%+ for great service. Some people tip on the pre-tax amount — enter the subtotal if you prefer that.'],
    faq: [{ q: 'Should I tip on the total or before tax?', a: 'Either is common. Tipping on the pre-tax subtotal is traditional; tipping on the total is simpler.' }],
    keywords: ['gratuity', 'split bill', 'restaurant'],
    related: ['sales-tax-calculator'],
  },
  {
    slug: 'sales-tax-calculator',
    category: 'money',
    name: 'Sales Tax Calculator',
    title: 'Sales Tax Calculator — Add or Remove Tax',
    description: 'Add sales tax to a price or work backwards from a total to the pre-tax price. Enter any rate.',
    lede: 'Add tax to a price, or find the price before tax from a receipt total.',
    emoji: '🧾',
    kind: calc('sales-tax'),
    howTo: ['Pick whether you know the price before or after tax.', 'Enter the amount and your tax rate.'],
    about: ['Total = price × (1 + rate). Working backwards: price = total ÷ (1 + rate). Rates vary by state, county and city, and change over time.'],
    faq: [{ q: 'Where do I find my sales tax rate?', a: 'Your receipt usually shows it, or check your state’s department of revenue website.' }],
    keywords: ['tax', 'vat', 'reverse sales tax'],
    related: ['tip-calculator', 'profit-margin-calculator'],
    disclaimer: 'money',
  },
  {
    slug: 'profit-margin-calculator',
    category: 'money',
    name: 'Profit Margin Calculator',
    title: 'Profit Margin & Markup Calculator',
    description: 'Calculate profit margin and markup from cost and price, or find the selling price for a target margin or markup.',
    lede: 'Margin, markup and selling price — and the difference between them.',
    emoji: '📈',
    kind: calc('profit-margin'),
    howTo: ['Choose what to calculate.', 'Enter your cost and price (or target).'],
    about: [
      '<strong>Margin</strong> = profit ÷ price. <strong>Markup</strong> = profit ÷ cost. A $40 item sold for $60 has a 33.3% margin but a 50% markup.',
      'To hit a target margin: price = cost ÷ (1 − margin). Mixing these up is one of the most common pricing mistakes.',
    ],
    faq: [{ q: 'What is a good profit margin?', a: 'It varies hugely by industry — grocery stores run 1–3% net, software can be 70%+ gross. Compare with businesses like yours.' }],
    keywords: ['markup', 'pricing', 'gross margin', 'business'],
    related: ['freelance-rate-calculator', 'sales-tax-calculator'],
    disclaimer: 'money',
  },
  {
    slug: 'freelance-rate-calculator',
    category: 'money',
    name: 'Freelance Hourly Rate',
    title: 'Freelance Hourly Rate Calculator — What Should I Charge?',
    description: 'Work out the minimum hourly rate you need as a freelancer or contractor after taxes, expenses and time off.',
    lede: 'Find the hourly rate that actually covers taxes, expenses and time off.',
    emoji: '🧑‍💼',
    kind: calc('freelance-rate'),
    howTo: ['Enter the yearly take-home pay you want.', 'Add expenses, tax rate, billable hours and weeks off.'],
    about: [
      'Freelancers pay their own taxes, tools and benefits, and rarely bill 40 hours a week. Rate = (income ÷ (1 − tax rate) + expenses) ÷ (billable hours × working weeks).',
    ],
    faq: [{ q: 'How many billable hours is realistic?', a: 'Many freelancers bill 20–30 hours a week; the rest goes to admin, sales and learning.' }],
    keywords: ['contractor', 'consulting', 'hourly', 'salary to hourly'],
    related: ['profit-margin-calculator'],
    disclaimer: 'money',
  },
];

const homeTools: Tool[] = [
  {
    slug: 'concrete-calculator',
    category: 'diy',
    name: 'Concrete Calculator',
    title: 'Concrete Calculator — Cubic Yards & Bags Needed',
    description: 'Calculate concrete for slabs, patios, footings and post holes in cubic yards, plus how many 40, 60 or 80 lb bags to buy.',
    lede: 'Cubic yards and bag counts for slabs, patios, footings and post holes.',
    emoji: '🧱',
    kind: calc('concrete'),
    howTo: ['Choose a slab or round hole.', 'Enter dimensions (feet and inches).', 'Add a waste margin — 10% is typical.'],
    about: [
      'Volume (cu ft) = length × width × thickness (in feet). Divide by 27 for cubic yards. A 4-inch patio slab is the most common thickness; driveways are usually 4–6 inches.',
    ],
    faq: [
      { q: 'How many bags of concrete make a yard?', a: 'About 45 bags of 80 lb, or 60 bags of 60 lb, for one cubic yard.' },
      { q: 'Should I order extra?', a: 'Yes — 5–10% covers uneven ground and spillage. Running short mid-pour is much worse than a little left over.' },
    ],
    keywords: ['cement', 'slab', 'yards', 'bags', 'patio', 'post'],
    related: ['paint-calculator'],
  },
  {
    slug: 'paint-calculator',
    category: 'diy',
    name: 'Paint Calculator',
    title: 'Paint Calculator — How Much Paint Do I Need?',
    description: 'Estimate gallons of paint for a room from its size, doors, windows and number of coats. Includes ceilings.',
    lede: 'How many gallons to buy for a room, with doors and windows taken out.',
    emoji: '🎨',
    kind: calc('paint'),
    howTo: ['Enter the room size and wall height.', 'Add doors, windows and coats.', 'See how many gallons and quarts to buy.'],
    about: ['Wall area = perimeter × height, minus about 20 sq ft per door and 15 sq ft per window. Most paint covers 350–400 sq ft per gallon per coat.'],
    faq: [{ q: 'Do I need two coats?', a: 'Usually, yes — especially when changing color. One coat can work when repainting the same color.' }],
    keywords: ['gallons', 'walls', 'room', 'primer'],
    related: ['concrete-calculator'],
  },
];

const gamingTools: Tool[] = [
  {
    slug: 'sensitivity-converter',
    category: 'gaming',
    name: 'Sensitivity Converter',
    title: 'Sensitivity Converter — CS2, Valorant, Apex, Overwatch',
    description: 'Convert mouse sensitivity between CS2, Valorant, Apex Legends, Overwatch 2, Call of Duty and more, with cm/360.',
    lede: 'Keep the same aim when you switch games.',
    emoji: '🎯',
    kind: calc('sensitivity-converter'),
    howTo: ['Pick the game you’re coming from and enter your sensitivity.', 'Pick the game you’re going to.', 'Copy the converted number into your settings.'],
    about: [
      'Each game turns the camera a different amount per mouse movement (its “yaw”). Converting multiplies by the ratio of the two yaws so a full 360° turn takes the same hand movement.',
      'Example: CS2 → Valorant divides by about 3.18.',
    ],
    faq: [
      { q: 'Does DPI matter?', a: 'Only for cm/360. The converted sensitivity is the same at any DPI as long as you don’t change DPI.' },
      { q: 'What about scoped sensitivity?', a: 'Zoom/ADS sensitivity works differently in every game, so this converts hip-fire only.' },
    ],
    keywords: ['sens', 'cs2', 'valorant', 'apex', 'overwatch', 'cod', 'mouse', 'aim'],
    related: ['edpi-calculator'],
  },
  {
    slug: 'edpi-calculator',
    category: 'gaming',
    name: 'eDPI Calculator',
    title: 'eDPI Calculator — Effective DPI & cm/360',
    description: 'Calculate eDPI (DPI × sensitivity) and cm/360 for Valorant, CS2, Apex and more to compare your aim settings with pros.',
    lede: 'Your effective DPI and how far you move your mouse for a full turn.',
    emoji: '🖱️',
    kind: calc('edpi'),
    howTo: ['Enter mouse DPI and in-game sensitivity.', 'Pick your game for cm/360.'],
    about: ['eDPI = DPI × sensitivity. Two players with 400 DPI × 2.0 and 800 DPI × 1.0 have the same 800 eDPI and turn the same amount.'],
    faq: [{ q: 'What eDPI do pros use?', a: 'In Valorant most pros sit around 200–400 eDPI; in CS2, roughly 700–1,100.' }],
    keywords: ['dpi', 'sens', 'cm/360', 'mouse'],
    related: ['sensitivity-converter'],
  },
];

const devTools: Tool[] = [
  {
    slug: 'json-formatter',
    category: 'dev',
    name: 'JSON Formatter',
    title: 'JSON Formatter & Validator — Pretty Print or Minify',
    description: 'Format, validate and minify JSON in your browser. Shows the line and column of syntax errors. Nothing is sent to a server.',
    lede: 'Pretty-print, validate or minify JSON — privately, in your browser.',
    emoji: '🧩',
    kind: { type: 'json-format' },
    howTo: ['Paste JSON.', 'Tap Format, Minify or Validate.', 'Copy the result.'],
    about: ['Errors show the position where parsing failed. Your data is processed locally, so it’s safe for API responses and config files with secrets.'],
    faq: [{ q: 'Does it fix invalid JSON?', a: 'It points to the error so you can fix it — usually a trailing comma, a missing quote or single quotes instead of double.' }],
    keywords: ['json', 'pretty print', 'beautify', 'validate', 'minify'],
  },
  {
    slug: 'base64',
    category: 'dev',
    name: 'Base64 Encode/Decode',
    title: 'Base64 Encode & Decode — UTF-8 Safe',
    description: 'Encode text to Base64 or decode Base64 to text, with UTF-8 and URL-safe support. Runs locally in your browser.',
    lede: 'Encode or decode Base64 text, including emoji and URL-safe variants.',
    emoji: '🔤',
    kind: { type: 'base64' },
    howTo: ['Paste text or Base64.', 'Tap Encode or Decode.'],
    about: ['Base64 turns bytes into plain text characters so they can travel safely in URLs, JSON and email. It’s encoding, not encryption — anyone can decode it.'],
    faq: [{ q: 'What is URL-safe Base64?', a: 'It swaps + and / for - and _ and drops padding, so the result can go in a URL without escaping.' }],
    keywords: ['encode', 'decode', 'b64'],
    related: ['jwt-decoder'],
  },
  {
    slug: 'jwt-decoder',
    category: 'dev',
    name: 'JWT Decoder',
    title: 'JWT Decoder — Read Token Header, Payload & Expiry',
    description: 'Decode a JSON Web Token to see its header, payload and expiry time. Runs in your browser — tokens are never sent anywhere.',
    lede: 'See what’s inside a JWT and when it expires.',
    emoji: '🔑',
    kind: { type: 'jwt-decode' },
    howTo: ['Paste a JWT.', 'Read the decoded header, payload and dates.'],
    about: ['A JWT is three Base64URL parts separated by dots: header, payload and signature. This tool decodes the first two; it does not verify the signature.'],
    faq: [{ q: 'Is it safe to paste a real token?', a: 'Decoding happens locally and nothing is sent. Still, treat live tokens like passwords and avoid pasting them into tools you don’t trust.' }],
    keywords: ['json web token', 'oauth', 'bearer', 'decode'],
    related: ['base64', 'json-formatter', 'unix-timestamp'],
  },
  {
    slug: 'unix-timestamp',
    category: 'dev',
    name: 'Unix Timestamp Converter',
    title: 'Unix Timestamp Converter — Epoch to Date & Back',
    description:
      'Convert a Unix timestamp to a readable date in your time zone and UTC, or a date to epoch time. Detects seconds, milliseconds, µs and ns.',
    lede: 'Turn epoch time into a real date, or a date into a timestamp.',
    emoji: '⏱️',
    kind: { type: 'unix-timestamp' },
    howTo: [
      'Paste a timestamp into “Timestamp → date”. The unit (seconds, milliseconds, microseconds or nanoseconds) is detected from its length.',
      'Read the date in your time zone, in UTC, as ISO 8601 and as “how long ago”.',
      'To go the other way, pick a date and time under “Date → timestamp” and choose whether it’s your local time or UTC.',
      'Tap Copy next to any value, or copy the page link to share a timestamp you typed.',
    ],
    about: [
      'A Unix timestamp (also called epoch time or POSIX time) is the number of seconds since 00:00:00 UTC on 1 January 1970, not counting leap seconds. It’s the same everywhere in the world at a given moment, which is why databases, APIs and log files use it: the time zone is only applied when you turn it back into a date.',
      'Different systems count in different units. Most Unix tools and PHP use seconds (10 digits today, such as 1700000000). JavaScript’s <code>Date.now()</code> and Java use milliseconds (13 digits). Some databases and tracing tools use microseconds (16 digits) or nanoseconds (19 digits). This converter guesses the unit from the size of the number — up to 11 digits is read as seconds — and you can override it with the Unit menu.',
      'Worked example: 1,700,000,000 seconds is 19,675 whole days plus 80,000 seconds. Day 19,675 after 1 Jan 1970 is 14 November 2023, and 80,000 seconds is 22:13:20, so the timestamp is 2023-11-14 22:13:20 UTC. Negative timestamps count back before 1970: −86,400 is 31 December 1969.',
    ],
    faq: [
      {
        q: 'What is the Year 2038 problem?',
        a: 'Systems that store the timestamp as a signed 32-bit number run out at 2,147,483,647 seconds, which is 03:14:07 UTC on 19 January 2038. One second later the number wraps negative and reads as 1901. Modern systems use 64-bit timestamps, which last for billions of years.',
      },
      {
        q: 'Why is my timestamp off by several hours?',
        a: 'The timestamp itself has no time zone. If a date looks hours off, it was usually read as local time when it should have been UTC, or the other way round. Check the UTC row, and use the Time zone menu when converting a date to a timestamp.',
      },
      {
        q: 'Why does my date come out in 1970 or far in the future?',
        a: 'The unit is wrong. A milliseconds value read as seconds lands thousands of years in the future, and a seconds value read as milliseconds lands in January 1970. Set the Unit menu to the unit your system uses.',
      },
      {
        q: 'Does Unix time include leap seconds?',
        a: 'No. Every Unix day is exactly 86,400 seconds, so a leap second is not counted separately. For everyday dates this makes no difference.',
      },
    ],
    keywords: ['epoch', 'unix time', 'posix', 'timestamp', 'date', 'utc', 'milliseconds', 'convert time', 'iso 8601'],
    related: ['jwt-decoder', 'json-formatter'],
  },
];

const videoTools: Tool[] = [
  {
    slug: 'video-to-mp3',
    category: 'video',
    name: 'Video to MP3 Converter',
    title: 'Video to MP3 Converter — Extract Audio, No Upload',
    description: 'Pull the sound out of an MP4, MOV, WebM or MKV video and save it as MP3, WAV or M4A. Keep the whole thing or just one section. Free, private, no upload.',
    lede: 'Turn a video into an audio file — the whole thing or just the part you want.',
    emoji: '🎵',
    kind: { type: 'media', mode: 'audio' },
    howTo: [
      'Choose a video (or an audio file you want in another format).',
      'Optional: tick “Only keep part of it” and set the start and end — play the preview and tap “Set here”.',
      'Pick MP3, WAV or M4A and tap Extract audio.',
    ],
    about: [
      'The converter reads the audio track from your video and re-encodes it. <strong>MP3</strong> plays on every device and car stereo. <strong>WAV</strong> is uncompressed — big files, but ideal if you’re going to edit the audio in GarageBand, Audacity or a DAW. <strong>M4A</strong> (AAC) sounds as good as MP3 at a smaller size and is what iPhones use natively.',
      'Everything runs in your browser using its built-in media decoders, so your video never leaves your phone or computer. Phone videos from the camera roll (MP4 or MOV), screen recordings and WebM files all work; very large files work best on a computer.',
      'Only use this on videos you made or have the right to use. It works on files on your device — it doesn’t download from YouTube or other websites.',
    ],
    faq: [
      { q: 'Can I convert a YouTube link?', a: 'No. This tool only works on video files already on your device, like phone recordings. Downloading from YouTube breaks its terms of service.' },
      { q: 'What bitrate is the MP3?', a: '192 kbps, which sounds the same as the original to almost everyone. M4A is also saved at 192 kbps.' },
      { q: 'Can I turn a song file into MP3 too?', a: 'Yes — choose a WAV, M4A, FLAC or OGG file and save it as MP3, WAV or M4A.' },
    ],
    keywords: ['extract audio', 'mp4 to mp3', 'mov to mp3', 'video to wav', 'convert to mp3', 'sound', 'music', 'm4a'],
    related: ['trim-video', 'video-converter'],
  },
  {
    slug: 'trim-video',
    category: 'video',
    name: 'Trim Video & Audio',
    title: 'Trim Video — Cut MP4, MOV & MP3 Clips Online, No Upload',
    description: 'Cut a clip out of a video or song on your phone. Set start and end with the preview, keep the original format or save as MP4, MP3 or WAV. Free, private.',
    lede: 'Cut out just the part you want from a video or audio file.',
    emoji: '✂️',
    kind: { type: 'media', mode: 'trim' },
    howTo: [
      'Choose a video or audio file.',
      'Play the preview and tap “Set here” for the start and end — or type times like 1:05.',
      'Keep the original format or pick MP4, MP3 or WAV, then tap Trim and save.',
    ],
    about: [
      'By default the trimmer copies the original video without re-encoding it, so it’s fast and keeps full quality. The catch: compressed video can only start cleanly on a <em>key frame</em> (usually every 1–2 seconds), so the clip may begin up to a couple of seconds before your start time.',
      'Tick <strong>Exact cut</strong> to re-encode the video so it starts and ends on the exact frame. That takes longer — roughly real time on a phone — and the file is re-compressed at high quality.',
      'Times can be typed as seconds (<code>95</code>), minutes:seconds (<code>1:35</code>) or hours:minutes:seconds (<code>1:02:03</code>), with tenths if you need them (<code>1:35.5</code>).',
    ],
    faq: [
      { q: 'Why does my clip start a little early?', a: 'Fast mode starts on the nearest key frame before your start time. Tick “Exact cut” for a frame-accurate start.' },
      { q: 'Does trimming lower the quality?', a: 'Not in fast mode — the video is copied as-is. Exact cut and format changes re-encode at high quality.' },
      { q: 'Is there a file size limit?', a: 'No fixed limit, but the clip is built in your device’s memory. Phones handle a few hundred MB comfortably; use a computer for very long videos.' },
    ],
    keywords: ['cut video', 'clip', 'shorten', 'trim mp3', 'cut audio', 'ringtone', 'split video', 'crop length'],
    related: ['video-to-mp3', 'video-converter'],
  },
  {
    slug: 'video-converter',
    category: 'video',
    name: 'Video Converter',
    title: 'Video Converter — MOV, MKV, WebM to MP4 Free, No Upload',
    description: 'Convert MOV, MKV, WebM and other videos to MP4, WebM or MOV in your browser. Copies streams when it can for full quality. Free, private, no upload.',
    lede: 'Change a video’s format so it plays where you need it.',
    emoji: '🎬',
    kind: { type: 'media', mode: 'convert' },
    howTo: [
      'Choose a video.',
      'Pick MP4, WebM or MOV. Optional: tick “Only keep part of it” to convert a section.',
      'Tap Convert video and save the file.',
    ],
    about: [
      '<strong>MP4</strong> (H.264 video, AAC audio) plays on practically everything — phones, TVs, Windows, Macs and every website. <strong>WebM</strong> is the open format browsers love for web pages. <strong>MOV</strong> is Apple’s QuickTime format, handy for Final Cut and iMovie.',
      'When the video inside already fits the new format, it’s copied straight across with no quality loss — for example an MKV with H.264 video becomes an MP4 in seconds. Otherwise it’s re-encoded at high quality using your device’s hardware encoder, which takes longer.',
      'iPhone videos are often HEVC (H.265) in a MOV file. Converting to MP4 keeps HEVC when possible; it plays on modern devices, but some older Windows PCs need the free HEVC extension.',
    ],
    faq: [
      { q: 'Which browsers work?', a: 'Chrome, Edge and Samsung Internet on any device, Safari 26 or newer on iPhone and Mac, and Firefox on computers. Firefox for Android doesn’t have the built-in video encoders yet.' },
      { q: 'Why is the new file bigger or smaller?', a: 'If the video was re-encoded, the new file uses a high-quality bitrate that may differ from the original’s. Copied streams stay almost exactly the same size.' },
    ],
    keywords: ['mov to mp4', 'mkv to mp4', 'webm to mp4', 'mp4 to webm', 'convert video', 'format'],
    related: ['trim-video', 'video-to-mp3'],
  },
];

export const TOOLS: Tool[] = [...imageTools, ...pdfTools, ...healthTools, ...moneyTools, ...homeTools, ...gamingTools, ...devTools, ...videoTools];

// ---------- helpers ----------

const seen = new Set<string>();
for (const t of TOOLS) {
  if (seen.has(t.slug)) throw new Error(`Duplicate tool slug: ${t.slug}`);
  seen.add(t.slug);
}

export const toolUrl = (t: Pick<Tool, 'category' | 'slug'>) => `/${t.category}/${t.slug}/`;
export const toolsIn = (c: CategoryId) => TOOLS.filter((t) => t.category === c);
export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug);

/** Hand-picked related tools first, then same-category tools. */
export const relatedTools = (t: Tool, max = 6): Tool[] => {
  const picked = (t.related ?? []).map(toolBySlug).filter((x): x is Tool => !!x);
  const same = toolsIn(t.category).filter((x) => x.slug !== t.slug && !picked.includes(x));
  return [...picked, ...same].slice(0, max);
};
