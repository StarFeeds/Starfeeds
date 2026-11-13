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

/** Feed filter options: everything above, plus "General" (the default for
 * posts made without a category). */
export const FILTER_CATEGORIES = ["All", ...CATEGORIES.slice(0, -1), "General", "Other"];
