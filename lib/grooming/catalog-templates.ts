export interface CatalogProduct {
  name: string;
  description: string;
  coat_types: string[];
  trigger_needs: string[];
}

/**
 * Catalogue standard toilettage — importé en un clic lors de l'onboarding.
 * Chaque produit a au minimum un trigger_need pour que l'algo scoreProductsRich
 * puisse le suggérer quand le groomer coche une observation.
 *
 * Règle : chaque besoin d'observation (chip) doit avoir au moins 1 produit associé.
 * Besoins couverts : noeuds, coussinets_secs, odeur, oreilles, tartre, puces_tiques,
 *                    taches_lacrymales, poil_terne, peau_seche
 */
export const STANDARD_CATALOG: CatalogProduct[] = [
  // ── Nœuds / matages ──────────────────────────────────────────────────────
  {
    name: "Shampooing démêlant",
    description: "Démêle les nœuds et facilite le brossage. Idéal pour les pelages longs et bouclés.",
    coat_types: ["long", "boucle", "fil"],
    trigger_needs: ["noeuds"],
  },
  {
    name: "Après-shampooing hydratant",
    description: "Hydrate et démêle en profondeur. Facilite le coiffage après le bain.",
    coat_types: ["long", "boucle", "fil"],
    trigger_needs: ["noeuds"],
  },
  {
    name: "Spray démêlant",
    description: "S'utilise en cours de séance pour faciliter le brossage des zones emmêlées.",
    coat_types: ["long", "boucle"],
    trigger_needs: ["noeuds"],
  },

  // ── Odeur ─────────────────────────────────────────────────────────────────
  {
    name: "Shampooing anti-odeur",
    description: "Neutralise les mauvaises odeurs durablement.",
    coat_types: ["court", "long", "boucle", "fil", "epais"],
    trigger_needs: ["odeur"],
  },

  // ── Coussinets ────────────────────────────────────────────────────────────
  {
    name: "Huile pour coussinets",
    description: "Nourrit et protège les coussinets secs ou craquelés.",
    coat_types: ["court", "long", "boucle", "fil", "epais"],
    trigger_needs: ["coussinets_secs"],
  },

  // ── Oreilles ──────────────────────────────────────────────────────────────
  {
    name: "Lotion auriculaire nettoyante",
    description: "Nettoie et assainit le canal auditif. Prévient les otites.",
    coat_types: ["court", "long", "boucle", "fil", "epais"],
    trigger_needs: ["oreilles"],
  },

  // ── Tartre / dents ────────────────────────────────────────────────────────
  {
    name: "Kit dentaire (dentifrice + brosse)",
    description: "Réduit le tartre et préserve l'hygiène dentaire entre les séances.",
    coat_types: ["court", "long", "boucle", "fil", "epais"],
    trigger_needs: ["tartre"],
  },

  // ── Puces / tiques ────────────────────────────────────────────────────────
  {
    name: "Spray antiparasitaire naturel",
    description: "Répulsif naturel contre les puces et tiques, sans insecticide chimique.",
    coat_types: ["court", "long", "boucle", "fil", "epais"],
    trigger_needs: ["puces_tiques"],
  },

  // ── Taches lacrymales ─────────────────────────────────────────────────────
  {
    name: "Lotion anti-taches lacrymales",
    description: "Nettoie et atténue les traces de larmes autour des yeux. Usage quotidien recommandé.",
    coat_types: ["long", "boucle", "court"],
    trigger_needs: ["taches_lacrymales"],
  },

  // ── Poil terne / fragile ──────────────────────────────────────────────────
  {
    name: "Sérum réparateur pelage",
    description: "Répare et nourrit les pelages abîmés, secs ou cassants. Redonne brillance et souplesse.",
    coat_types: ["long", "fil", "boucle"],
    trigger_needs: ["poil_terne"],
  },
  {
    name: "Spray brillance",
    description: "Finition brillante et parfumée après toilettage. Nourrit les pointes sèches.",
    coat_types: ["long", "fil"],
    trigger_needs: ["poil_terne"],
  },

  // ── Peau sèche / irritée ─────────────────────────────────────────────────
  {
    name: "Shampooing apaisant peaux sensibles",
    description: "Formule douce pour les chiens aux peaux irritées ou sensibles. Calme les démangeaisons.",
    coat_types: ["court", "long", "boucle", "fil", "epais"],
    trigger_needs: ["peau_seche"],
  },

  // ── Soins complémentaires (multi-besoins) ─────────────────────────────────
  {
    name: "Masque restructurant",
    description: "Soin intense pour restaurer l'éclat et la souplesse des pelages bouclés et longs.",
    coat_types: ["long", "boucle", "fil"],
    trigger_needs: ["noeuds", "poil_terne"],
  },
  {
    name: "Shampooing volume",
    description: "Apporte légèreté et volume aux pelages fins et plats.",
    coat_types: ["court"],
    trigger_needs: ["odeur"],
  },
  {
    name: "Poudre absorbante",
    description: "Absorbe l'excès de sébum sur les pelages gras entre deux bains.",
    coat_types: ["boucle", "epais"],
    trigger_needs: ["odeur"],
  },
  {
    name: "Shampooing sec",
    description: "Rafraîchit le pelage entre deux bains, sans rinçage.",
    coat_types: ["court"],
    trigger_needs: ["odeur"],
  },
];
