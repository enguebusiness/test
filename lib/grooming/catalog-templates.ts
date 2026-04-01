export interface CatalogProduct {
  name: string;
  description: string;
  coat_types: string[];
  trigger_needs: string[];
}

/** Catalogue standard toilettage — importé en un clic lors de l'onboarding. */
export const STANDARD_CATALOG: CatalogProduct[] = [
  {
    name: "Shampooing démêlant",
    description: "Démêle les nœuds et facilite le brossage. Idéal pour les pelages longs et bouclés.",
    coat_types: ["long", "boucle", "fil"],
    trigger_needs: ["noeuds"],
  },
  {
    name: "Shampooing volume",
    description: "Apporte légèreté et volume aux pelages fins et plats.",
    coat_types: ["court"],
    trigger_needs: [],
  },
  {
    name: "Shampooing anti-odeur",
    description: "Neutralise les mauvaises odeurs durablement.",
    coat_types: ["court", "long", "boucle", "fil", "epais"],
    trigger_needs: ["odeur"],
  },
  {
    name: "Shampooing apaisant peaux sensibles",
    description: "Formule douce pour les chiens aux peaux irritées ou sensibles.",
    coat_types: ["court", "long", "boucle", "fil", "epais"],
    trigger_needs: [],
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
  {
    name: "Huile pour coussinets",
    description: "Nourrit et protège les coussinets secs ou craquelés.",
    coat_types: ["court", "long", "boucle", "fil", "epais"],
    trigger_needs: ["coussinets_secs"],
  },
  {
    name: "Lotion auriculaire nettoyante",
    description: "Nettoie et assainit le canal auditif. Prévient les otites.",
    coat_types: ["court", "long", "boucle", "fil", "epais"],
    trigger_needs: ["oreilles"],
  },
  {
    name: "Kit dentaire (dentifrice + brosse)",
    description: "Réduit le tartre et préserve l'hygiène dentaire entre les séances.",
    coat_types: ["court", "long", "boucle", "fil", "epais"],
    trigger_needs: ["tartre"],
  },
  {
    name: "Spray antiparasitaire naturel",
    description: "Répulsif naturel contre les puces et tiques, sans insecticide chimique.",
    coat_types: ["court", "long", "boucle", "fil", "epais"],
    trigger_needs: ["puces_tiques"],
  },
  {
    name: "Sérum réparateur pelage",
    description: "Répare et nourrit les pelages abîmés, secs ou cassants.",
    coat_types: ["long", "fil"],
    trigger_needs: [],
  },
  {
    name: "Masque restructurant",
    description: "Soin intense pour restaurer l'éclat et la souplesse des pelages bouclés et longs.",
    coat_types: ["long", "boucle", "fil"],
    trigger_needs: [],
  },
  {
    name: "Poudre absorbante",
    description: "Absorbe l'excès de sébum sur les pelages gras entre deux bains.",
    coat_types: ["boucle", "epais"],
    trigger_needs: [],
  },
  {
    name: "Spray brillance",
    description: "Finition brillante et parfumée après toilettage.",
    coat_types: ["long", "fil"],
    trigger_needs: [],
  },
  {
    name: "Shampooing sec",
    description: "Rafraîchit le pelage entre deux bains, sans rinçage.",
    coat_types: ["court"],
    trigger_needs: [],
  },
];
