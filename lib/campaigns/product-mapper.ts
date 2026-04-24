/**
 * Mappe les noms de produits de la caisse vers les catégories de la boutique.
 *
 * Logique :
 * 1. Cherche dans les product_category_rules (mots-clés configurés par le gérant)
 * 2. Si pas de règle trouvée → match fuzzy sur les visit_tags existants
 * 3. Si toujours rien → "Autre"
 */

export interface CategoryRule {
  category: string;
  keywords: string[];
}

/**
 * Pour un nom de produit, retourne la catégorie matchée.
 * Ex: "Robe fleurie bleue taille M" → "Robe"
 */
export function mapProductToCategory(
  productName: string,
  rules: CategoryRule[],
  fallbackTags: string[],
): string {
  const nameLc = productName.toLowerCase().trim();
  if (!nameLc) return "Autre";

  // 1. Match par mots-clés configurés (priorité)
  for (const rule of rules) {
    for (const kw of rule.keywords) {
      if (nameLc.includes(kw.toLowerCase())) {
        return rule.category;
      }
    }
  }

  // 2. Match fuzzy sur les tags de la boutique
  for (const tag of fallbackTags) {
    const tagLc = tag.toLowerCase();
    // Le tag est contenu dans le nom du produit
    if (nameLc.includes(tagLc)) return tag;
    // Le nom du produit commence par le tag
    if (nameLc.startsWith(tagLc)) return tag;
  }

  // 3. Aucun match
  return "Autre";
}

/**
 * Mappe un tableau d'items POS vers un tableau de tags (catégories uniques).
 */
export function mapItemsToTags(
  items: Array<{ name: string; quantity?: number; price_cents?: number }>,
  rules: CategoryRule[],
  fallbackTags: string[],
): string[] {
  const tags = new Set<string>();
  for (const item of items) {
    const category = mapProductToCategory(item.name, rules, fallbackTags);
    if (category !== "Autre") {
      tags.add(category);
    }
  }
  // Si aucun tag matché, ajouter "Autre"
  if (tags.size === 0 && items.length > 0) {
    tags.add("Autre");
  }
  return [...tags];
}

/**
 * Génère des règles de mapping par défaut à partir des tags de la boutique.
 * Chaque tag devient une règle avec le tag lui-même comme mot-clé.
 * Ex: tag "Robe" → { category: "Robe", keywords: ["robe"] }
 */
export function generateDefaultRules(visitTags: string[]): CategoryRule[] {
  return visitTags.map(tag => ({
    category: tag,
    keywords: [tag.toLowerCase()],
  }));
}
