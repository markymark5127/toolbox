import type { Category, CategoryId } from './types';

export const CATEGORIES: Category[] = [
  { id: 'image', name: 'Image', emoji: '🖼️', blurb: 'Convert, compress and resize photos — HEIC, PNG, JPG, WEBP and more.' },
  { id: 'video', name: 'Audio & Video', emoji: '🎬', blurb: 'Convert video to MP3, trim clips and change video formats — on your device.' },
  { id: 'pdf', name: 'PDF & EPUB', emoji: '📄', blurb: 'Merge, split and make PDFs or repair EPUBs for Kindle.' },
  { id: 'health', name: 'Health', emoji: '💪', blurb: 'BMR, TDEE, BMI and weight-loss estimates.' },
  { id: 'money', name: 'Money', emoji: '💵', blurb: 'Hourly and salary pay, tips, sales tax, profit margins and freelance rates.' },
  { id: 'diy', name: 'Home & DIY', emoji: '🏠', blurb: 'Concrete, paint and other project materials.' },
  { id: 'gaming', name: 'Gaming', emoji: '🎮', blurb: 'Sensitivity converters, eDPI and cm/360.' },
  { id: 'dev', name: 'Developer', emoji: '🧑‍💻', blurb: 'JSON, Base64, JWT and other quick dev utilities.' },
];

export const categoryById = (id: CategoryId): Category => {
  const c = CATEGORIES.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown category ${id}`);
  return c;
};
