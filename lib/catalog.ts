import data from "./catalog.json";

export type Product = (typeof data.products)[number];

export const collections = data.collections;
export const products: Product[] = data.products;

const STORE = "https://tensordemo.myshopify.com";

export function productUrl(handle: string) {
  return `${STORE}/products/${handle}`;
}

export function summary(p: Product) {
  return {
    handle: p.handle,
    title: p.title,
    price: `Rs ${p.price.toLocaleString("en-PK")}`,
    pricePkr: p.price,
    size: p.size,
    skinType: p.skinType,
    concerns: p.concerns,
    inStock: p.stock > 0,
    url: productUrl(p.handle),
  };
}

// Simple keyword search over title, skin type, concerns and description.
// A real store would query Shopify here; the demo catalog is small enough
// to search in memory.
export function searchProducts(query: string, skinType?: string, maxPrice?: number) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const scored = products
    .map((p) => {
      const haystack =
        `${p.title} ${p.skinType} ${p.concerns.join(" ")} ${p.description}`.toLowerCase();
      let score = 0;
      for (const w of words) if (haystack.includes(w)) score += 1;
      if (skinType && (p.skinType === skinType || p.skinType === "all")) score += 2;
      return { p, score };
    })
    .filter(({ p, score }) => score > 0 && (!maxPrice || p.price <= maxPrice))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  return scored.map(({ p }) => summary(p));
}

export function getProduct(handle: string) {
  const p = products.find((item) => item.handle === handle);
  if (!p) return null;
  return {
    ...summary(p),
    description: p.description,
    howToUse: p.howToUse,
    collections: p.collections,
  };
}

export function listCollections() {
  return collections.map((c) => ({
    handle: c.handle,
    title: c.title,
    description: c.description,
    productCount: products.filter((p) => p.collections.includes(c.handle)).length,
    url: `${STORE}/collections/${c.handle}`,
  }));
}
