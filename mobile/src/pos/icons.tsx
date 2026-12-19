// Generated from frontend/pos-app.js (ICON) and frontend/pos-data.js (categoryIconSvg, plateArtSvg) so the app shows the website's exact icons.
import { memo } from 'react';
import { parse, SvgAst, type JsxAST } from 'react-native-svg';

// Each icon's SVG text is read (parsed) once and kept, instead of again for every icon on screen
// (which made long lists like the menu slow to open).
const astCache = new Map<string, JsxAST | null>();
function astOf(xml: string) {
  let ast = astCache.get(xml);
  if (ast === undefined) {
    try { ast = parse(xml); } catch { ast = null; }
    astCache.set(xml, ast);
  }
  return ast;
}
export const FastSvg = memo(function FastSvg({ xml, width, height, color }: { xml: string; width: number; height: number; color?: string }) {
  const ast = astOf(xml);
  if (!ast) return null;
  return <SvgAst ast={ast} override={color ? { width, height, color } : { width, height }} />;
});

export const ICON: Record<string, string> = {
  "menu": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\"><path d=\"M4 7h16M4 12h16M4 17h16\"/></svg>",
  "back": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 18l-6-6 6-6\"/></svg>",
  "home": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z\"/></svg>",
  "dinein": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 3v7a3 3 0 0 0 6 0V3M7 3v18M16 3v18M16 3c2.5 0 4 2.5 4 6s-1.5 5-4 5\"/></svg>",
  "takeaway": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 8h12l1 12H5L6 8Z\"/><path d=\"M9 8V6a3 3 0 0 1 6 0v2\"/></svg>",
  "delivery": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"6.5\" cy=\"17.5\" r=\"2.5\"/><circle cx=\"17.5\" cy=\"17.5\" r=\"2.5\"/><path d=\"M9 17.5h6M4 15h10l3-5h-3l-1-3H8\"/><path d=\"M14 10h4l2 5\"/></svg>",
  "waiting": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/></svg>",
  "closed": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"3\"/><path d=\"M4 10h16M9 14h6\"/></svg>",
  "cart": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"9\" cy=\"20\" r=\"1.5\"/><circle cx=\"17\" cy=\"20\" r=\"1.5\"/><path d=\"M3 4h2l2.4 10.5a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20 8H6\"/></svg>",
  "trash": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3\"/></svg>",
  "print": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 9V4h12v5M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\"/><rect x=\"6\" y=\"14\" width=\"12\" height=\"6\"/></svg>",
  "share": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75\"/></svg>",
  "phone": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z\"/></svg>",
  "pin": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/></svg>",
  "user": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2\"/><circle cx=\"12\" cy=\"7\" r=\"4\"/></svg>"
};
const CAT: Record<string, string> = {
  "Rice": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 12h16a8 8 0 0 1-16 0Z\"/><path d=\"M7 12a5 5 0 0 1 10 0\"/><path d=\"M9 19h6\"/></svg>",
  "Noodles": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 13h16a7 7 0 0 1-14 0Z\"/><path d=\"M7 4l10 9\"/><path d=\"M11 4l6 9\"/><path d=\"M8 9c1.5-1 3 1 4.5 0s3 1 4.5 0\"/></svg>",
  "Soup": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 13h16a7 7 0 0 1-14 0Z\"/><path d=\"M8 5v3\"/><path d=\"M12 4v4\"/><path d=\"M16 5v3\"/></svg>",
  "Dishes": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 13h14a6 6 0 0 1-12 0Z\"/><path d=\"M8 10c1-1.5 2-1.5 3 0s2 1.5 3 0 2-1.5 3 0\"/><path d=\"M9 19h6\"/></svg>",
  "Chopsuey": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 13h16a7 7 0 0 1-14 0Z\"/><path d=\"M8 7c1-2 3-2 4 0s3 2 4 0\"/><path d=\"M6 10c1.5-1 3 1 4.5 0s3 1 4.5 0\"/></svg>",
  "Spring Roll": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"8\" width=\"16\" height=\"8\" rx=\"4\"/><path d=\"M8 8v8\"/><path d=\"M12 8v8\"/><path d=\"M16 8v8\"/></svg>",
  "Kepsa": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><ellipse cx=\"12\" cy=\"14\" rx=\"8\" ry=\"4\"/><path d=\"M7 13c1-4 9-4 10 0\"/><circle cx=\"12\" cy=\"8\" r=\"1.5\"/></svg>",
  "Cold Drinks": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7 7h10l-1.2 13H8.2L7 7Z\"/><path d=\"M12 7l2-4h3\"/></svg>",
  "Extras": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 14h14a5 5 0 0 1-10 0Z\"/><circle cx=\"12\" cy=\"9\" r=\"3\"/></svg>",
  "Water": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 3h4v3l2 2v12a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V8l2-2V3Z\"/><path d=\"M8 13h8\"/></svg>",
  "Other": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 14h14a5 5 0 0 1-10 0Z\"/><circle cx=\"12\" cy=\"9\" r=\"3\"/></svg>"
};
const PLATE: Record<string, string> = {
  "Rice": "<svg viewBox=\"0 0 96 68\" aria-hidden=\"true\"> <ellipse cx=\"48\" cy=\"54\" rx=\"38\" ry=\"9\" fill=\"#e5e7eb\"/> <ellipse cx=\"48\" cy=\"51.5\" rx=\"35\" ry=\"7.5\" fill=\"#ffffff\" stroke=\"#d1d5db\" stroke-width=\"1.2\"/> <path d=\"M22 50c5-22 47-22 52 0z\" fill=\"#f5e6c4\"/> <path d=\"M27 50c4-16 38-16 42 0z\" fill=\"#fbf3dc\"/> <circle cx=\"38\" cy=\"41\" r=\"2\" fill=\"#22c55e\"/><circle cx=\"48\" cy=\"36\" r=\"2\" fill=\"#ef4444\"/><circle cx=\"57\" cy=\"42\" r=\"2\" fill=\"#22c55e\"/> <circle cx=\"44\" cy=\"45\" r=\"1.8\" fill=\"#f97316\"/><circle cx=\"52\" cy=\"46\" r=\"1.6\" fill=\"#ef4444\"/><circle cx=\"34\" cy=\"47\" r=\"1.6\" fill=\"#f59e0b\"/> </svg>",
  "Noodles": "<svg viewBox=\"0 0 96 68\" aria-hidden=\"true\"> <ellipse cx=\"48\" cy=\"54\" rx=\"38\" ry=\"9\" fill=\"#e5e7eb\"/> <ellipse cx=\"48\" cy=\"52\" rx=\"35\" ry=\"7.5\" fill=\"#ffffff\" stroke=\"#d1d5db\" stroke-width=\"1.2\"/> <path d=\"M22 49c4-18 48-18 52 0z\" fill=\"#f7d070\"/> <path d=\"M27 44c8-6 18 4 27-4s13 2 16 4\" fill=\"none\" stroke=\"#d97706\" stroke-width=\"2\" stroke-linecap=\"round\"/> <path d=\"M31 39c6-5 15 3 22-3s11 2 13 4\" fill=\"none\" stroke=\"#b45309\" stroke-width=\"1.6\" stroke-linecap=\"round\"/> <circle cx=\"38\" cy=\"40\" r=\"2\" fill=\"#16a34a\"/><circle cx=\"52\" cy=\"38\" r=\"2\" fill=\"#dc2626\"/><circle cx=\"60\" cy=\"43\" r=\"1.8\" fill=\"#16a34a\"/> </svg>",
  "Soup": "<svg viewBox=\"0 0 96 68\" aria-hidden=\"true\"> <ellipse cx=\"48\" cy=\"54\" rx=\"36\" ry=\"8\" fill=\"#e5e7eb\"/> <path d=\"M20 34h56c-2 16-14 22-28 22s-26-6-28-22Z\" fill=\"#ffffff\" stroke=\"#d1d5db\" stroke-width=\"1.3\"/> <ellipse cx=\"48\" cy=\"34\" rx=\"28\" ry=\"7\" fill=\"#b91c1c\"/> <ellipse cx=\"48\" cy=\"34\" rx=\"24\" ry=\"5\" fill=\"#dc2626\"/> <circle cx=\"40\" cy=\"33\" r=\"2\" fill=\"#fde047\"/><circle cx=\"54\" cy=\"35\" r=\"2\" fill=\"#16a34a\"/><circle cx=\"48\" cy=\"32\" r=\"1.6\" fill=\"#fef08a\"/> <path d=\"M37 22c-2-3 2-5 0-8M48 20c-2-3 2-5 0-8M59 22c-2-3 2-5 0-8\" fill=\"none\" stroke=\"#9ca3af\" stroke-width=\"1.6\" stroke-linecap=\"round\"/> </svg>",
  "Dishes": "<svg viewBox=\"0 0 96 68\" aria-hidden=\"true\"> <ellipse cx=\"48\" cy=\"54\" rx=\"36\" ry=\"8\" fill=\"#e5e7eb\"/> <path d=\"M22 35h52c-2 15-13 20-26 20s-24-5-26-20Z\" fill=\"#f9fafb\" stroke=\"#d1d5db\" stroke-width=\"1.3\"/> <ellipse cx=\"48\" cy=\"35\" rx=\"26\" ry=\"6.5\" fill=\"#991b1b\"/> <circle cx=\"39\" cy=\"34\" r=\"4\" fill=\"#b45309\"/><circle cx=\"51\" cy=\"36\" r=\"4.5\" fill=\"#c2410c\"/><circle cx=\"58\" cy=\"33\" r=\"3\" fill=\"#b45309\"/> <circle cx=\"46\" cy=\"32\" r=\"1.8\" fill=\"#22c55e\"/><circle cx=\"53\" cy=\"33\" r=\"1.6\" fill=\"#22c55e\"/> </svg>",
  "Chopsuey": "<svg viewBox=\"0 0 96 68\" aria-hidden=\"true\"> <ellipse cx=\"48\" cy=\"54\" rx=\"38\" ry=\"9\" fill=\"#e5e7eb\"/> <ellipse cx=\"48\" cy=\"52\" rx=\"35\" ry=\"7.5\" fill=\"#ffffff\" stroke=\"#d1d5db\" stroke-width=\"1.2\"/> <path d=\"M22 49c4-18 48-18 52 0z\" fill=\"#f7d070\"/> <path d=\"M27 44c8-6 18 4 27-4s13 2 16 4\" fill=\"none\" stroke=\"#b45309\" stroke-width=\"2\" stroke-linecap=\"round\"/> <circle cx=\"40\" cy=\"42\" r=\"2.5\" fill=\"#dc2626\"/><circle cx=\"55\" cy=\"40\" r=\"2.5\" fill=\"#16a34a\"/><circle cx=\"62\" cy=\"45\" r=\"2\" fill=\"#dc2626\"/> <path d=\"M34 38c2-4 6 0 8-4s6 0 8-4\" fill=\"none\" stroke=\"#d97706\" stroke-width=\"1.6\" stroke-linecap=\"round\"/> </svg>",
  "Spring Roll": "<svg viewBox=\"0 0 96 68\" aria-hidden=\"true\"> <ellipse cx=\"48\" cy=\"58\" rx=\"22\" ry=\"5\" fill=\"#e5e7eb\"/> <rect x=\"20\" y=\"28\" width=\"56\" height=\"24\" rx=\"12\" fill=\"#f9fafb\" stroke=\"#d1d5db\" stroke-width=\"1.3\"/> <rect x=\"23\" y=\"31\" width=\"50\" height=\"18\" rx=\"9\" fill=\"#f59e0b\"/> <line x1=\"36\" y1=\"31\" x2=\"36\" y2=\"49\" stroke=\"#d97706\" stroke-width=\"1.4\"/> <line x1=\"48\" y1=\"31\" x2=\"48\" y2=\"49\" stroke=\"#d97706\" stroke-width=\"1.4\"/> <line x1=\"60\" y1=\"31\" x2=\"60\" y2=\"49\" stroke=\"#d97706\" stroke-width=\"1.4\"/> <circle cx=\"30\" cy=\"40\" r=\"2\" fill=\"#16a34a\"/><circle cx=\"66\" cy=\"40\" r=\"2\" fill=\"#16a34a\"/> </svg>",
  "Kepsa": "<svg viewBox=\"0 0 96 68\" aria-hidden=\"true\"> <ellipse cx=\"48\" cy=\"54\" rx=\"40\" ry=\"9.5\" fill=\"#e5e7eb\"/> <ellipse cx=\"48\" cy=\"51.5\" rx=\"37\" ry=\"8\" fill=\"#ffffff\" stroke=\"#d1d5db\" stroke-width=\"1.2\"/> <path d=\"M19 50c6-22 52-22 58 0z\" fill=\"#f59e0b\"/> <path d=\"M25 48c5-15 41-15 46 0z\" fill=\"#fbbf24\"/> <ellipse cx=\"42\" cy=\"40\" rx=\"7\" ry=\"4\" fill=\"#b91c1c\"/><ellipse cx=\"55\" cy=\"42\" rx=\"6.5\" ry=\"3.8\" fill=\"#991b1b\"/> <circle cx=\"34\" cy=\"44\" r=\"1.8\" fill=\"#16a34a\"/><circle cx=\"49\" cy=\"36\" r=\"1.8\" fill=\"#fef3c7\"/><circle cx=\"62\" cy=\"46\" r=\"1.8\" fill=\"#16a34a\"/> </svg>",
  "Cold Drinks": "<svg viewBox=\"0 0 96 68\" aria-hidden=\"true\"> <ellipse cx=\"48\" cy=\"58\" rx=\"18\" ry=\"4.5\" fill=\"#e5e7eb\"/> <path d=\"M35 20h26l-3.5 36h-19L35 20Z\" fill=\"#fee2e2\" stroke=\"#fca5a5\" stroke-width=\"1.2\"/> <path d=\"M36.5 26h23l-2.8 29h-17.4L36.5 26Z\" fill=\"#dc2626\"/> <rect x=\"42\" y=\"29\" width=\"5\" height=\"5\" rx=\"1\" fill=\"#fecaca\" opacity=\".75\"/> <rect x=\"50\" y=\"34\" width=\"5\" height=\"5\" rx=\"1\" fill=\"#fecaca\" opacity=\".65\"/> <path d=\"M51 26l6-14h4\" fill=\"none\" stroke=\"#ef4444\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/> </svg>",
  "Extras": "<svg viewBox=\"0 0 96 68\" aria-hidden=\"true\"> <ellipse cx=\"48\" cy=\"54\" rx=\"30\" ry=\"7.5\" fill=\"#e5e7eb\"/> <ellipse cx=\"48\" cy=\"51.5\" rx=\"27\" ry=\"6\" fill=\"#ffffff\" stroke=\"#d1d5db\" stroke-width=\"1.2\"/> <circle cx=\"48\" cy=\"43\" r=\"9\" fill=\"#fde68a\" stroke=\"#f59e0b\" stroke-width=\"1.4\"/> <circle cx=\"48\" cy=\"43\" r=\"4\" fill=\"#f97316\"/> </svg>",
  "Water": "<svg viewBox=\"0 0 96 68\" aria-hidden=\"true\"> <ellipse cx=\"48\" cy=\"59\" rx=\"16\" ry=\"4\" fill=\"#e5e7eb\"/> <rect x=\"43\" y=\"10\" width=\"10\" height=\"5\" rx=\"1.5\" fill=\"#2563eb\"/> <path d=\"M44 15h8l4 8v32a3 3 0 0 1-3 3H43a3 3 0 0 1-3-3V23l4-8Z\" fill=\"#dbeafe\" stroke=\"#60a5fa\" stroke-width=\"1.4\"/> <rect x=\"40\" y=\"32\" width=\"16\" height=\"12\" fill=\"#3b82f6\" opacity=\".85\"/> <path d=\"M40 48h16\" stroke=\"#93c5fd\" stroke-width=\"1.5\"/> </svg>",
  "Other": "<svg viewBox=\"0 0 96 68\" aria-hidden=\"true\"> <ellipse cx=\"48\" cy=\"54\" rx=\"38\" ry=\"9\" fill=\"#e5e7eb\"/> <ellipse cx=\"48\" cy=\"51.5\" rx=\"35\" ry=\"7.5\" fill=\"#ffffff\" stroke=\"#d1d5db\" stroke-width=\"1.2\"/> <path d=\"M22 50c5-22 47-22 52 0z\" fill=\"#f5e6c4\"/> <path d=\"M27 50c4-16 38-16 42 0z\" fill=\"#fbf3dc\"/> <circle cx=\"38\" cy=\"41\" r=\"2\" fill=\"#22c55e\"/><circle cx=\"48\" cy=\"36\" r=\"2\" fill=\"#ef4444\"/><circle cx=\"57\" cy=\"42\" r=\"2\" fill=\"#22c55e\"/> <circle cx=\"44\" cy=\"45\" r=\"1.8\" fill=\"#f97316\"/><circle cx=\"52\" cy=\"46\" r=\"1.6\" fill=\"#ef4444\"/><circle cx=\"34\" cy=\"47\" r=\"1.6\" fill=\"#f59e0b\"/> </svg>"
};

function catKey(category: string) {
  const k = String(category || '').toLowerCase();
  if (k.includes('rice')) return 'Rice';
  if (k.includes('noodle')) return 'Noodles';
  if (k.includes('soup')) return 'Soup';
  if (k.includes('gravy') || k.includes('dish')) return 'Dishes';
  if (k.includes('chopsuey')) return 'Chopsuey';
  if (k.includes('spring') || k.includes('roll')) return 'Spring Roll';
  if (k.includes('kepsa')) return 'Kepsa';
  if (k.includes('drink')) return 'Cold Drinks';
  if (k.includes('water')) return 'Water';
  return 'Other';
}

export function PosIcon({ name, color, size = 22 }: { name: string; color: string; size?: number }) {
  const xml = ICON[name];
  if (!xml) return null;
  return <FastSvg xml={xml} width={size} height={size} color={color} />;
}

export function CategoryIcon({ category, color, size = 20 }: { category: string; color: string; size?: number }) {
  return <FastSvg xml={CAT[catKey(category)]} width={size} height={size} color={color} />;
}

export function PlateArt({ category, width = 68, height = 50 }: { category: string; width?: number; height?: number }) {
  return <FastSvg xml={PLATE[catKey(category)]} width={width} height={height} />;
}
