/** Categories a project can be posted under. The backend stores category as
 * free text, so names can be added here without a migration; renaming one
 * leaves existing posts under the old name. */
export const CATEGORIES = [
  "Artificial Intelligence",
  "Fintech",
  "E-commerce & Retail",
  "Agritech",
  "Health",
  "Education",
  "Climate Tech",
  "Energy",
  "Logistics & Mobility",
  "Media & Entertainment",
  "Fashion & Beauty",
  "Food & Hospitality",
  "Real Estate",
  "Jobs & Work",
  "SaaS & Productivity",
  "Developer Tools",
  "Social & Community",
  "Gaming",
  "Hardware & IoT",
  "Web3 & Crypto",
  "Civic & Social Impact",
  "Other",
];

/** Extra words people might search with, so "payments" finds Fintech. */
const KEYWORDS: Record<string, string> = {
  "Artificial Intelligence": "ai ml machine learning llm chatbot gpt data",
  Fintech: "finance payments banking money lending savings insurance wallet",
  "E-commerce & Retail": "ecommerce shop store marketplace selling commerce",
  Agritech: "agriculture farming farm food supply crops",
  Health: "healthcare medical hospital fitness wellness pharmacy",
  Education: "edtech learning school students teaching courses",
  "Climate Tech": "climate environment sustainability recycling green waste",
  Energy: "solar power electricity renewable",
  "Logistics & Mobility": "transport delivery shipping rides cars logistics",
  "Media & Entertainment": "music film video content news streaming creators",
  "Fashion & Beauty": "clothing style beauty cosmetics",
  "Food & Hospitality": "restaurant hotel travel tourism events",
  "Real Estate": "property proptech housing rent",
  "Jobs & Work": "hr hiring recruitment freelance careers talent",
  "SaaS & Productivity": "software b2b tools business productivity",
  "Developer Tools": "devtools api infrastructure open source coding",
  "Social & Community": "social network community dating messaging",
  Gaming: "games esports",
  "Hardware & IoT": "hardware iot devices robotics electronics",
  "Web3 & Crypto": "blockchain crypto web3 nft defi",
  "Civic & Social Impact": "government civic nonprofit ngo impact charity",
};

/** Categories matching a search, by name first, then by related words. */
export function searchCategories(query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return CATEGORIES;
  // Match the start of a word, so "ai" finds AI but not "Retail".
  const startsWord = (text: string) =>
    text.toLowerCase().startsWith(q) || text.toLowerCase().split(/[^a-z0-9]+/).some((w) => w.startsWith(q));
  const byName = CATEGORIES.filter(startsWord);
  const byWord = CATEGORIES.filter(
    (c) => !byName.includes(c) && (KEYWORDS[c] ?? "").split(" ").some((w) => w.startsWith(q)),
  );
  return [...byName, ...byWord];
}

/** Feed filter options: everything above, plus "General" (the default for
 * posts made without a category). */
export const FILTER_CATEGORIES = ["All", ...CATEGORIES.slice(0, -1), "General", "Other"];
