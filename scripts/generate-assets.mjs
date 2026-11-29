import fs from "node:fs";
import path from "node:path";

const outDir = path.join(process.cwd(), "public", "assets");
fs.mkdirSync(outDir, { recursive: true });

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function makeCategoryArt({
  filename,
  bgTop,
  bgBottom,
  accent,
  label,
  sublabel,
  motif,
}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bgTop}" />
      <stop offset="100%" stop-color="${bgBottom}" />
    </linearGradient>
  </defs>
  <rect width="640" height="480" rx="28" fill="url(#bg)" />
  <circle cx="320" cy="195" r="115" fill="#FFFFFF" fill-opacity="0.18" />
  <circle cx="320" cy="195" r="88" fill="#FFFFFF" fill-opacity="0.94" />
  <g transform="translate(320, 195)">
    ${motif}
  </g>
  <text x="320" y="365" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="800" fill="#FFFFFF">${esc(label)}</text>
  <text x="320" y="400" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="${accent}" letter-spacing="2">${esc(sublabel.toUpperCase())}</text>
</svg>`;
  fs.writeFileSync(path.join(outDir, filename), svg, "utf8");
}

function makeProductArt({
  filename,
  bgTint,
  badgeColor,
  badge,
  title,
  motif,
}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
  <rect width="640" height="480" fill="#F6F8FC" />
  <circle cx="320" cy="215" r="132" fill="${bgTint}" />
  <circle cx="320" cy="215" r="102" fill="#FFFFFF" stroke="${badgeColor}" stroke-opacity="0.22" stroke-width="2" />
  <g transform="translate(320, 215)">
    ${motif}
  </g>
  <text x="320" y="392" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="23" font-weight="700" fill="#1A1D21">${esc(title)}</text>
  <text x="320" y="422" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700" fill="${badgeColor}" letter-spacing="2.5">${esc(badge.toUpperCase())}</text>
</svg>`;
  fs.writeFileSync(path.join(outDir, filename), svg, "utf8");
}

// Categories & Hero Banners
makeCategoryArt({
  filename: "cat-general.svg",
  bgTop: "#4A148C",
  bgBottom: "#2C0759",
  accent: "#FFD54F",
  label: "General Store",
  sublabel: "Home & Personal Care",
  motif: `<rect x="-38" y="-32" width="76" height="74" rx="14" fill="#F3E8FF" stroke="#4A148C" stroke-width="4"/>
          <path d="M-20 -32 C-20 -58, 20 -58, 20 -32" fill="none" stroke="#FF3269" stroke-width="4"/>
          <circle cx="0" cy="6" r="14" fill="#0C831F"/>`,
});

makeCategoryArt({
  filename: "cat-vegetables.svg",
  bgTop: "#0C831F",
  bgBottom: "#065A13",
  accent: "#E8FFEA",
  label: "Fresh Vegetables",
  sublabel: "Hand-Picked Farm Produce",
  motif: `<path d="M-10 42 C-50 20, -56 -24, -14 -46 C20 -26, 38 10, -10 42 Z" fill="#22C55E" stroke="#065A13" stroke-width="3.5"/>
          <path d="M12 40 C48 18, 52 -16, 18 -38 C-8 -18, -8 16, 12 40 Z" fill="#15803D" stroke="#065A13" stroke-width="3"/>`,
});

makeCategoryArt({
  filename: "cat-groceries.svg",
  bgTop: "#E07A00",
  bgBottom: "#B45309",
  accent: "#FEF3C7",
  label: "Daily Groceries",
  sublabel: "Rice, Atta, Oils & Spices",
  motif: `<path d="M-34 -18 L34 -18 L40 46 L-40 46 Z" fill="#FEF3C7" stroke="#92400E" stroke-width="3.5"/>
          <rect x="-24" y="-40" width="48" height="22" rx="6" fill="#F59E0B" stroke="#92400E" stroke-width="3"/>
          <circle cx="0" cy="14" r="12" fill="#0C831F"/>`,
});

makeCategoryArt({
  filename: "cat-meat.svg",
  bgTop: "#D92652",
  bgBottom: "#9F1239",
  accent: "#FFE4E6",
  label: "Fresh Meat & Eggs",
  sublabel: "Chilled & Hygienic Cuts",
  motif: `<ellipse cx="0" cy="4" rx="50" ry="34" fill="#FECDD3" stroke="#9F1239" stroke-width="3.5"/>
          <ellipse cx="-12" cy="0" rx="18" ry="12" fill="#FFFFFF" stroke="#9F1239" stroke-width="2.5"/>
          <circle cx="22" cy="8" r="8" fill="#9F1239"/>`,
});

makeCategoryArt({
  filename: "hero-harvest.svg",
  bgTop: "#3B006B",
  bgBottom: "#5E17EB",
  accent: "#F8CB46",
  label: "ATTIPS Express",
  sublabel: "Everything at Your Fingertips",
  motif: `<path d="M-42 -12 L42 -12 L34 38 L-34 38 Z" fill="#F8CB46" stroke="#3B006B" stroke-width="4"/>
          <path d="M-20 -12 C-20 -42, 20 -42, 20 -12" fill="none" stroke="#0C831F" stroke-width="4.5"/>
          <circle cx="0" cy="12" r="10" fill="#FF3269"/>`,
});

makeCategoryArt({
  filename: "hero-cab.svg",
  bgTop: "#0F172A",
  bgBottom: "#3B006B",
  accent: "#F8CB46",
  label: "ATTIPS Cabs",
  sublabel: "Instant Local & Airport Rides",
  motif: `<path d="M-56 12 L-42 -18 L34 -18 L52 12 L58 28 L-58 28 Z" fill="#F8CB46" stroke="#0F172A" stroke-width="3.5"/>
          <circle cx="-32" cy="30" r="12" fill="#FFFFFF" stroke="#0F172A" stroke-width="4"/>
          <circle cx="32" cy="30" r="12" fill="#FFFFFF" stroke="#0F172A" stroke-width="4"/>`,
});

const products = [
  ["prod-coconut-oil.svg", "#E8F5E9", "#0C831F", "General Store", "Virgin Coconut Oil", `<rect x="-24" y="-36" width="48" height="84" rx="12" fill="#DCFCE7" stroke="#0C831F" stroke-width="3.5"/><rect x="-12" y="-54" width="24" height="18" rx="4" fill="#3B006B"/><circle cx="0" cy="6" r="14" fill="#0C831F" fill-opacity="0.25"/>`],
  ["prod-soap-trio.svg", "#F3E8FF", "#6B21A8", "General Store", "Botanical Soap Trio", `<rect x="-50" y="-14" width="44" height="30" rx="8" fill="#C084FC" stroke="#4C1D95" stroke-width="2.5"/><rect x="-20" y="-34" width="44" height="30" rx="8" fill="#FEF08A" stroke="#4C1D95" stroke-width="2.5"/><rect x="8" y="4" width="44" height="30" rx="8" fill="#86EFAC" stroke="#4C1D95" stroke-width="2.5"/>`],
  ["prod-bamboo-brush.svg", "#ECFDF5", "#047857", "General Store", "Bamboo Brush Quartet", `<line x1="-34" y1="40" x2="24" y2="-40" stroke="#F59E0B" stroke-width="9" stroke-linecap="round"/><line x1="-12" y1="42" x2="42" y2="-36" stroke="#0C831F" stroke-width="9" stroke-linecap="round"/><rect x="14" y="-46" width="22" height="12" rx="4" fill="#3B006B"/>`],
  ["prod-brass-diya.svg", "#FEF3C7", "#B45309", "General Store", "Brass Diya & Camphor", `<path d="M-46 10 Q0 46 46 10 Q20 2 0 10 Q-20 2 -46 10 Z" fill="#F59E0B" stroke="#78350F" stroke-width="3"/><path d="M0 -40 C14 -18, 12 -4, 0 0 C-12 -4, -14 -18, 0 -40 Z" fill="#EF4444"/>`],
  ["prod-dishwash.svg", "#E0F2FE", "#0369A1", "General Store", "Citrus Dishwash", `<rect x="-26" y="-26" width="52" height="72" rx="14" fill="#BAE6FD" stroke="#0369A1" stroke-width="3.5"/><path d="M-8 -26 L-8 -44 L16 -44" fill="none" stroke="#0369A1" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="10" r="14" fill="#FACC15"/>`],
  ["prod-kitchen-towels.svg", "#F3E8FF", "#6B21A8", "General Store", "Cotton Kitchen Towels", `<rect x="-44" y="-34" width="88" height="64" rx="10" fill="#E9D5FF" stroke="#581C87" stroke-width="3"/><line x1="-44" y1="12" x2="44" y2="12" stroke="#FF3269" stroke-width="6"/><line x1="-44" y1="22" x2="44" y2="22" stroke="#0C831F" stroke-width="4"/>`],

  ["prod-tomatoes.svg", "#FEE2E2", "#DC2626", "Vegetables", "Vine Tomatoes", `<circle cx="-16" cy="10" r="28" fill="#EF4444" stroke="#991B1B" stroke-width="3"/><circle cx="22" cy="-6" r="24" fill="#F87171" stroke="#991B1B" stroke-width="3"/><path d="M-16 -18 L-10 -30 M-16 -18 L-26 -26 M22 -30 L28 -40" stroke="#0C831F" stroke-width="4" stroke-linecap="round"/>`],
  ["prod-spinach.svg", "#DCFCE7", "#0C831F", "Vegetables", "Baby Spinach", `<path d="M-12 40 C-46 16, -40 -34, -6 -46 C24 -26, 20 18, -12 40 Z" fill="#16A34A" stroke="#14532D" stroke-width="3"/><path d="M16 38 C50 14, 46 -26, 18 -38 C-8 -18, -4 18, 16 38 Z" fill="#22C55E" stroke="#14532D" stroke-width="3"/>`],
  ["prod-onions.svg", "#FCE7F3", "#BE185D", "Vegetables", "Red Onions", `<path d="M0 -42 C32 -14, 40 20, 0 40 C-40 20, -32 -14, 0 -42 Z" fill="#DB2777" stroke="#831843" stroke-width="3"/><path d="M0 -42 L-6 -54 M0 -42 L6 -54" stroke="#0C831F" stroke-width="3"/>`],
  ["prod-cucumbers.svg", "#DCFCE7", "#15803D", "Vegetables", "English Cucumbers", `<rect x="-52" y="-16" width="104" height="28" rx="14" transform="rotate(-18)" fill="#16A34A" stroke="#14532D" stroke-width="3"/><circle cx="24" cy="24" r="20" fill="#BBF7D0" stroke="#15803D" stroke-width="4"/>`],
  ["prod-potatoes.svg", "#FEF3C7", "#B45309", "Vegetables", "Gold Potatoes", `<ellipse cx="-14" cy="8" rx="34" ry="24" fill="#FBBF24" stroke="#92400E" stroke-width="3"/><ellipse cx="22" cy="-10" rx="28" ry="20" fill="#FCD34D" stroke="#92400E" stroke-width="3"/>`],
  ["prod-herbs.svg", "#DCFCE7", "#0C831F", "Vegetables", "Coriander & Mint", `<path d="M0 44 L0 -26 M0 12 L-26 -14 M0 0 L26 -22 M0 -14 L-16 -36" stroke="#15803D" stroke-width="4.5" stroke-linecap="round"/><circle cx="-26" cy="-14" r="12" fill="#22C55E"/><circle cx="26" cy="-22" r="12" fill="#16A34A"/><circle cx="-16" cy="-36" r="10" fill="#4ADE80"/>`],

  ["prod-basmati.svg", "#FEF3C7", "#B45309", "Groceries", "Basmati Rice", `<rect x="-34" y="-38" width="68" height="82" rx="12" fill="#FEF9C3" stroke="#854D0E" stroke-width="3"/><rect x="-22" y="-10" width="44" height="30" rx="6" fill="#3B006B"/><ellipse cx="-8" cy="-24" rx="4" ry="9" fill="#CA8A04"/><ellipse cx="8" cy="-24" rx="4" ry="9" fill="#CA8A04"/>`],
  ["prod-ghee.svg", "#FEF08A", "#CA8A04", "Groceries", "A2 Cultured Ghee", `<rect x="-30" y="-26" width="60" height="70" rx="16" fill="#FACC15" stroke="#854D0E" stroke-width="3"/><rect x="-22" y="-42" width="44" height="16" rx="5" fill="#FF3269" stroke="#854D0E" stroke-width="2.5"/>`],
  ["prod-atta.svg", "#FFEDD5", "#C2410C", "Groceries", "Sharbati Wheat Atta", `<path d="M-36 -34 L36 -34 L44 44 L-44 44 Z" fill="#FED7AA" stroke="#9A3412" stroke-width="3"/><circle cx="0" cy="8" r="16" fill="#F97316"/>`],
  ["prod-pepper.svg", "#F3E8FF", "#3B006B", "Groceries", "Malabar Black Pepper", `<rect x="-26" y="-28" width="52" height="70" rx="10" fill="#E9D5FF" stroke="#3B006B" stroke-width="3"/><circle cx="-10" cy="14" r="6" fill="#1E1B4B"/><circle cx="8" cy="18" r="6" fill="#1E1B4B"/><circle cx="0" cy="4" r="6" fill="#1E1B4B"/><circle cx="12" cy="2" r="5" fill="#1E1B4B"/>`],
  ["prod-honey.svg", "#FEF3C7", "#D97706", "Groceries", "Saffron Honey", `<polygon points="-28,-24 28,-24 34,12 22,42 -22,42 -34,12" fill="#F59E0B" stroke="#92400E" stroke-width="3"/><rect x="-20" y="-40" width="40" height="16" rx="4" fill="#3B006B"/>`],
  ["prod-groundnut-oil.svg", "#FEF9C3", "#A16207", "Groceries", "Groundnut Oil", `<rect x="-22" y="-34" width="44" height="80" rx="12" fill="#FDE047" stroke="#A16207" stroke-width="3"/><rect x="-12" y="-50" width="24" height="16" rx="4" fill="#0C831F"/>`],

  ["prod-chicken.svg", "#FFE4E6", "#E11D48", "Meat", "Chicken Curry Cut", `<ellipse cx="0" cy="4" rx="50" ry="32" fill="#FECDD3" stroke="#9F1239" stroke-width="3"/><circle cx="-16" cy="2" r="14" fill="#FB7185"/><circle cx="18" cy="6" r="12" fill="#FB7185"/>`],
  ["prod-mutton.svg", "#FEE2E2", "#B91C1C", "Meat", "Tender Mutton", `<path d="M-42 10 C-42 -26, 12 -36, 42 -10 C48 20, 10 40, -30 30 Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="3"/><circle cx="14" cy="2" r="10" fill="#FFFFFF"/>`],
  ["prod-prawns.svg", "#FFEDD5", "#EA580C", "Meat", "Coastal King Prawns", `<path d="M-24 22 C-38 -10, -8 -38, 24 -22 C40 -14, 36 12, 14 12" fill="none" stroke="#F97316" stroke-width="16" stroke-linecap="round"/>`],
  ["prod-eggs.svg", "#FEF3C7", "#B45309", "Meat", "Free-Range Eggs", `<ellipse cx="-22" cy="4" rx="18" ry="24" fill="#FDBA74" stroke="#9A3412" stroke-width="2.5"/><ellipse cx="18" cy="-4" rx="18" ry="24" fill="#FED7AA" stroke="#9A3412" stroke-width="2.5"/><ellipse cx="2" cy="18" rx="18" ry="24" fill="#FB923C" stroke="#9A3412" stroke-width="2.5"/>`],
  ["prod-fish.svg", "#E0F2FE", "#0284C7", "Meat", "Fresh Rohu Steaks", `<path d="M-46 0 Q0 -40 44 0 Q0 40 -46 0 Z" fill="#38BDF8" stroke="#0369A1" stroke-width="3"/><circle cx="24" cy="-6" r="4" fill="#0F172A"/><path d="M-46 0 L-62 -16 L-58 0 L-62 16 Z" fill="#0284C7"/>`],
  ["prod-chicken-fillet.svg", "#FFE4E6", "#E11D48", "Meat", "Herb Chicken Fillet", `<ellipse cx="-8" cy="4" rx="42" ry="22" transform="rotate(-14)" fill="#FDA4AF" stroke="#9F1239" stroke-width="3"/><circle cx="-12" cy="0" r="4" fill="#0C831F"/><circle cx="8" cy="8" r="4" fill="#0C831F"/><circle cx="16" cy="-6" r="3.5" fill="#0C831F"/>`],
];

for (const [filename, bgTint, badgeColor, badge, title, motif] of products) {
  makeProductArt({ filename, bgTint, badgeColor, badge, title, motif });
}

console.log(`Regenerated ${products.length + 6} vibrant Blinkit/Zepto SVG assets`);
