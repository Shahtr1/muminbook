export const defaultProductLimits = {
  maxWindowTabs: 5,
  maxSuhufFileTabs: 5,
  maxDocumentLines: 300,
  maxResourceCopyItems: 500,
  maxResourceNameLength: 100,
  maxDocumentBytes: 64_000,
  maxQuickAccessFolders: 5,
};

export type ProductLimits = typeof defaultProductLimits;

export const productLimitRanges: Record<keyof ProductLimits, [number, number]> =
  {
    maxWindowTabs: [1, 50],
    maxSuhufFileTabs: [1, 50],
    maxDocumentLines: [1, 1000],
    maxResourceCopyItems: [1, 5000],
    maxResourceNameLength: [16, 255],
    maxDocumentBytes: [1024, 80_000],
    maxQuickAccessFolders: [1, 50],
  };

export let productLimits: ProductLimits = { ...defaultProductLimits };
export let maxWindowTabs = productLimits.maxWindowTabs;
export let maxSuhufFileTabs = productLimits.maxSuhufFileTabs;
export let maxDocumentLines = productLimits.maxDocumentLines;
export let suhufFileTabLimitMessage = '';
export let windowTabLimitMessage = '';

export function configureProductLimits(overrides: Partial<ProductLimits> = {}) {
  const next = { ...defaultProductLimits };
  for (const key of Object.keys(next) as (keyof ProductLimits)[]) {
    const value = overrides[key];
    if (value === undefined) continue;
    const [min, max] = productLimitRanges[key];
    if (!Number.isSafeInteger(value) || value < min || value > max) {
      throw new Error(
        `Invalid ${key}: expected an integer between ${min} and ${max}`
      );
    }
    next[key] = value;
  }
  productLimits = next;
  maxWindowTabs = next.maxWindowTabs;
  maxSuhufFileTabs = next.maxSuhufFileTabs;
  maxDocumentLines = next.maxDocumentLines;
  suhufFileTabLimitMessage = `You can open up to ${maxSuhufFileTabs} files or books in a Suhuf. Close one to open another.`;
  windowTabLimitMessage = `You can open up to ${maxWindowTabs} windows. Close one to open another.`;
}

configureProductLimits();
