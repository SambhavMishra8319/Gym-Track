const clean = (v = "") => String(v).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function searchFoods(foods, query, limit = 30) {
  const q = clean(query);
  if (!q) return [];
  const words = q.split(" ");
  return foods
    .map((food) => {
      const names = [food.name, ...(food.aliases || [])].map(clean);
      let score = 0;
      names.forEach((name, i) => {
        const base = i === 0 ? 10 : 0;
        if (name === q) score = Math.max(score, 100 + base);
        else if (name.startsWith(q)) score = Math.max(score, 70 + base);
        else if (name.split(" ").some((w) => w.startsWith(q))) score = Math.max(score, 50 + base);
        else if (words.every((w) => name.includes(w))) score = Math.max(score, 30 + base);
      });
      return { food, score };
    })
    .filter((x) => x.score)
    .sort((a, b) => b.score - a.score || a.food.name.length - b.food.name.length)
    .slice(0, limit)
    .map((x) => x.food);
}

/** Packaged food by barcode, from the Open Food Facts public database. Only the barcode is sent. */
export async function lookupBarcode(code) {
  const digits = String(code).replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 14) throw new Error("A barcode has 8 to 14 digits.");
  let res;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 12000);
  try {
    res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${digits}.json?fields=product_name,brands,nutriments,serving_quantity`, { signal: stop.signal });
  } catch {
    throw new Error("Couldn't reach the product database. Check your connection.");
  } finally {
    clearTimeout(timer);
  }
  if (res.status !== 404 && !res.ok) throw new Error("The product database is busy. Try again in a minute.");
  const data = await res.json().catch(() => null);
  return productToFood(digits, data);
}

/** Open Food Facts product -> our food format. Throws when it has no usable calories. */
export function productToFood(digits, data) {
  const p = data?.product;
  const n = p?.nutriments;
  const kcal = Number(n?.["energy-kcal_100g"] ?? Number(n?.["energy_100g"]) / 4.184); // some labels only give kJ
  if (!p?.product_name || !Number.isFinite(kcal)) throw new Error("That product isn't in the database. Add it as a custom food instead.");
  const g = Number(p.serving_quantity);
  return {
    id: `off-${digits}`,
    name: [p.brands?.split(",")[0], p.product_name].filter(Boolean).join(" ").slice(0, 80),
    category: "Open Food Facts",
    aliases: [],
    servings: [...(g > 0 ? [["1 serving", g]] : []), ["100 g", 100]],
    n: [Math.round(kcal), ...["proteins_100g", "carbohydrates_100g", "fat_100g", "fiber_100g"].map((k) => Number(n[k]) || 0)],
  };
}
