// ─── Types ────────────────────────────────────────────────────────────────────

export interface Product {
  id: string;
  name: string;
  price_cents: number | null;
  coat_types: string[];
  trigger_needs: string[] | null;
  description: string | null;
}

export interface ScoredProduct extends Product {
  score: number;
  reason: string | null;
}

// ─── Mappings pelage ───────────────────────────────────────────────────────────

// Pet coat_type → product coat_types value
export const PET_TO_PRODUCT_COAT: Record<string, string> = {
  court:      "court",
  long:       "long",
  frisé:      "boucle",
  fil_de_fer: "fil",
};

// Coat type → besoins typiques
export const COAT_TO_NEEDS: Record<string, string[]> = {
  court:      ["odeur"],
  long:       ["noeuds", "oreilles"],
  frisé:      ["noeuds", "oreilles"],
  fil_de_fer: ["noeuds", "oreilles"],
  autre:      [],
};

// ─── Labels besoins ────────────────────────────────────────────────────────────

export const NEED_LABELS: Record<string, string> = {
  noeuds:            "Nœuds / matages",
  coussinets_secs:   "Coussinets secs",
  odeur:             "Odeur entre les séances",
  oreilles:          "Oreilles sales",
  taches_lacrymales: "Taches lacrymales",
  poil_terne:        "Poil terne / fragile",
  peau_seche:        "Peau sèche / irritée",
  tartre:            "Tartre / dents",
  puces_tiques:      "Puces / tiques",
};

// ─── Mots-clés pour parser session_notes / pet.notes ──────────────────────────

const NEED_KEYWORDS: Record<string, string[]> = {
  noeuds:            ["nœud", "noeud", "mat", "emmêl", "emmêlé", "pelage dense", "noeuds", "noué", "#noeuds"],
  coussinets_secs:   ["coussin", "patte", "sabot", "craqué", "#coussinets"],
  odeur:             ["odeur", "sent", "malodor", "puant", "#odeur"],
  oreilles:          ["oreill", "cerumen", "cérumen", "encrassé", "#oreilles"],
  taches_lacrymales: ["larmale", "lacrymal", "tache yeux", "yeux coulent", "poil marron", "poil rouill", "#taches_lacrymales"],
  poil_terne:        ["terne", "fragile", "fragilité", "cassant", "brillance", "manque de brillance", "#poil_terne"],
  peau_seche:        ["peau sèche", "peau sec", "irritée", "irrité", "démangeaison", "gratt", "#peau_seche"],
  tartre:            ["tartre", "dent", "gencive"],
  puces_tiques:      ["puce", "tique", "parasit"],
};

export function extractNeedsFromText(text: string): string[] {
  const lc = text.toLowerCase();
  return Object.entries(NEED_KEYWORDS)
    .filter(([, kws]) => kws.some(kw => lc.includes(kw)))
    .map(([need]) => need);
}

// ─── Base de données races → pelage + besoins typiques ────────────────────────
// Source : standards FCI (10 groupes) + hybrides courants populaires en France.
// Correspondance : insensible à la casse, partielle (ex: "caniche toy" → "caniche").

export const BREED_DB: Record<string, { coatType: string; needs: string[] }> = {
  // ── Groupe 1 — Chiens de berger et de bouvier ────────────────────────────
  "berger allemand":              { coatType: "long",       needs: ["coussinets_secs", "noeuds"] },
  "berger australien":            { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "berger belge malinois":        { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "berger belge tervueren":       { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "berger belge groenendael":     { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "berger belge laekenois":       { coatType: "fil_de_fer", needs: ["noeuds", "coussinets_secs"] },
  "berger blanc suisse":          { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "berger de brie":               { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "berger de beauce":             { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "berger de picardie":           { coatType: "fil_de_fer", needs: ["noeuds"] },
  "berger des pyrénées":          { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "berger des pyrénées poil long":{ coatType: "long",       needs: ["noeuds", "oreilles"] },
  "berger hollandais":            { coatType: "long",       needs: ["noeuds"] },
  "berger catalan":               { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "berger de la maremme":         { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "berger d'anatolie":            { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "border collie":                { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "bouvier bernois":              { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "bouvier des flandres":         { coatType: "fil_de_fer", needs: ["noeuds", "tartre"] },
  "bouvier des ardennes":         { coatType: "fil_de_fer", needs: ["noeuds"] },
  "bouvier australien":           { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "collie rough":                 { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "collie smooth":                { coatType: "court",      needs: ["odeur"] },
  "corgi pembroke":               { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "corgi cardigan":               { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "shetland sheepdog":            { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "bobtail":                      { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "leonberger":                   { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "kelpie australien":            { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "chien de berger des shetland": { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "chien de berger polonais":     { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "mudi":                         { coatType: "long",       needs: ["noeuds"] },
  "puli":                         { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "pumi":                         { coatType: "frisé",      needs: ["noeuds"] },
  "komondor":                     { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "briard":                       { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "chien de montagne des pyrénées":{ coatType: "long",      needs: ["noeuds", "coussinets_secs"] },
  "montagne des pyrénées":        { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "kangal":                       { coatType: "court",      needs: ["odeur", "coussinets_secs"] },

  // ── Groupe 2 — Pinscher, Schnauzer, Molossoïdes, Montagne ───────────────
  "dobermann":                    { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "rottweiler":                   { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "schnauzer nain":               { coatType: "fil_de_fer", needs: ["noeuds", "tartre"] },
  "schnauzer moyen":              { coatType: "fil_de_fer", needs: ["noeuds", "tartre"] },
  "schnauzer géant":              { coatType: "fil_de_fer", needs: ["noeuds"] },
  "pinscher nain":                { coatType: "court",      needs: ["tartre", "coussinets_secs"] },
  "pinscher moyen":               { coatType: "court",      needs: ["tartre", "coussinets_secs"] },
  "affenpinscher":                { coatType: "fil_de_fer", needs: ["noeuds", "tartre"] },
  "bouledogue anglais":           { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "bouledogue français":          { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "boxer":                        { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "dogue allemand":               { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "dogue de bordeaux":            { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "mastiff":                      { coatType: "court",      needs: ["odeur", "tartre"] },
  "bullmastiff":                  { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "saint-bernard":                { coatType: "long",       needs: ["noeuds", "odeur"] },
  "terre-neuve":                  { coatType: "long",       needs: ["noeuds", "odeur", "coussinets_secs"] },
  "cane corso":                   { coatType: "court",      needs: ["odeur"] },
  "napolitain":                   { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "broholmer":                    { coatType: "court",      needs: ["odeur"] },
  "tosa":                         { coatType: "court",      needs: ["odeur"] },
  "fila brasileiro":              { coatType: "court",      needs: ["odeur"] },
  "dogue argentin":               { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "shiba":                        { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "shiba inu":                    { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "akita":                        { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "akita inu":                    { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "akita américain":              { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "hovawart":                     { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "landseer":                     { coatType: "long",       needs: ["noeuds", "odeur", "coussinets_secs"] },

  // ── Groupe 3 — Terriers ──────────────────────────────────────────────────
  "jack russell":                 { coatType: "court",      needs: ["odeur", "puces_tiques"] },
  "jack russell terrier":         { coatType: "court",      needs: ["odeur", "puces_tiques"] },
  "parson russell":               { coatType: "fil_de_fer", needs: ["noeuds", "puces_tiques"] },
  "fox terrier wire":             { coatType: "fil_de_fer", needs: ["noeuds"] },
  "fox terrier smooth":           { coatType: "court",      needs: ["odeur"] },
  "fox terrier":                  { coatType: "fil_de_fer", needs: ["noeuds"] },
  "west highland white terrier":  { coatType: "fil_de_fer", needs: ["noeuds", "coussinets_secs"] },
  "westie":                       { coatType: "fil_de_fer", needs: ["noeuds", "coussinets_secs"] },
  "cairn terrier":                { coatType: "fil_de_fer", needs: ["noeuds"] },
  "scottish terrier":             { coatType: "fil_de_fer", needs: ["noeuds", "tartre"] },
  "yorkshire terrier":            { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "yorkshire":                    { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "norfolk terrier":              { coatType: "fil_de_fer", needs: ["noeuds"] },
  "norwich terrier":              { coatType: "fil_de_fer", needs: ["noeuds"] },
  "skye terrier":                 { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "bedlington terrier":           { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "border terrier":               { coatType: "fil_de_fer", needs: ["noeuds"] },
  "airedale terrier":             { coatType: "fil_de_fer", needs: ["noeuds", "tartre"] },
  "welsh terrier":                { coatType: "fil_de_fer", needs: ["noeuds"] },
  "lakeland terrier":             { coatType: "fil_de_fer", needs: ["noeuds"] },
  "irish terrier":                { coatType: "fil_de_fer", needs: ["noeuds"] },
  "kerry blue terrier":           { coatType: "frisé",      needs: ["noeuds", "tartre"] },
  "soft coated wheaten":          { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "sealyham terrier":             { coatType: "fil_de_fer", needs: ["noeuds"] },
  "dandie dinmont":               { coatType: "fil_de_fer", needs: ["noeuds"] },
  "manchester terrier":           { coatType: "court",      needs: ["odeur"] },
  "american staffordshire":       { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "staffordshire bull":           { coatType: "court",      needs: ["odeur"] },
  "staffordshire bull terrier":   { coatType: "court",      needs: ["odeur"] },
  "bull terrier":                 { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "bull terrier miniature":       { coatType: "court",      needs: ["odeur", "coussinets_secs"] },

  // ── Groupe 4 — Teckels ───────────────────────────────────────────────────
  "teckel poil court":            { coatType: "court",      needs: ["oreilles", "puces_tiques"] },
  "teckel poil long":             { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "teckel poil dur":              { coatType: "fil_de_fer", needs: ["noeuds", "oreilles"] },
  "teckel":                       { coatType: "court",      needs: ["oreilles", "puces_tiques"] },
  "dachshund":                    { coatType: "court",      needs: ["oreilles", "puces_tiques"] },
  "basset teckel":                { coatType: "court",      needs: ["oreilles", "odeur"] },

  // ── Groupe 5 — Chiens de type Spitz et primitifs ─────────────────────────
  "husky sibérien":               { coatType: "long",       needs: ["coussinets_secs", "odeur"] },
  "husky":                        { coatType: "long",       needs: ["coussinets_secs", "odeur"] },
  "samoyède":                     { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "malamute de l'alaska":         { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "malamute":                     { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "spitz nain":                   { coatType: "long",       needs: ["noeuds", "odeur"] },
  "spitz moyen":                  { coatType: "long",       needs: ["noeuds"] },
  "spitz grand":                  { coatType: "long",       needs: ["noeuds"] },
  "spitz allemand":               { coatType: "long",       needs: ["noeuds"] },
  "loulou de poméranie":          { coatType: "long",       needs: ["noeuds", "tartre"] },
  "eurasier":                     { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "chow-chow":                    { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "shar pei":                     { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "basenji":                      { coatType: "court",      needs: ["odeur"] },
  "canaan":                       { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "spitz finlandais":             { coatType: "long",       needs: ["noeuds"] },
  "norrbottenspets":              { coatType: "court",      needs: ["odeur"] },
  "laïka":                        { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "chien nu du pérou":            { coatType: "court",      needs: ["coussinets_secs"] },
  "xoloitzcuintli":               { coatType: "court",      needs: ["coussinets_secs"] },

  // ── Groupe 6 — Chiens courants, de recherche au sang ─────────────────────
  "beagle":                       { coatType: "court",      needs: ["oreilles", "puces_tiques"] },
  "beagle harrier":               { coatType: "court",      needs: ["oreilles", "puces_tiques"] },
  "basset hound":                 { coatType: "court",      needs: ["oreilles", "odeur"] },
  "basset artésien normand":      { coatType: "court",      needs: ["oreilles", "odeur"] },
  "basset artésien":              { coatType: "court",      needs: ["oreilles", "odeur"] },
  "bloodhound":                   { coatType: "court",      needs: ["oreilles", "odeur"] },
  "dalmatien":                    { coatType: "court",      needs: ["odeur", "puces_tiques"] },
  "rhodesian ridgeback":          { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "chien de saint-hubert":        { coatType: "court",      needs: ["oreilles", "odeur"] },
  "porcelaine":                   { coatType: "court",      needs: ["oreilles"] },
  "grand bleu de gascogne":       { coatType: "court",      needs: ["oreilles", "odeur"] },
  "griffon bleu de gascogne":     { coatType: "fil_de_fer", needs: ["noeuds", "oreilles"] },
  "petit bleu de gascogne":       { coatType: "court",      needs: ["oreilles"] },
  "ariégeois":                    { coatType: "court",      needs: ["oreilles"] },
  "billy":                        { coatType: "court",      needs: ["oreilles"] },
  "harrier":                      { coatType: "court",      needs: ["oreilles", "puces_tiques"] },
  "foxhound anglais":             { coatType: "court",      needs: ["oreilles", "puces_tiques"] },

  // ── Groupe 7 — Chiens d'arrêt ────────────────────────────────────────────
  "braque allemand poil court":   { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "braque allemand poil dur":     { coatType: "fil_de_fer", needs: ["noeuds", "coussinets_secs"] },
  "braque allemand":              { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "braque de weimar":             { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "weimaraner":                   { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "braque français":              { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "braque d'auvergne":            { coatType: "court",      needs: ["odeur"] },
  "épagneul breton":              { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "épagneul français":            { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "épagneul picard":              { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "épagneul de pont audemer":     { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "golden retriever":             { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "labrador retriever":           { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "labrador":                     { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "flat coated retriever":        { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "curly coated retriever":       { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "setter irlandais":             { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "setter anglais":               { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "setter gordon":                { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "pointer":                      { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "cocker anglais":               { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "cocker américain":             { coatType: "long",       needs: ["noeuds", "oreilles", "coussinets_secs"] },
  "cocker spaniel":               { coatType: "long",       needs: ["noeuds", "oreilles", "tartre"] },
  "springer anglais":             { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "springer gallois":             { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "clumber spaniel":              { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "field spaniel":                { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "sussex spaniel":               { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "vizsla":                       { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "vizsla poil dur":              { coatType: "fil_de_fer", needs: ["noeuds"] },

  // ── Groupe 8 — Chiens rapporteurs, leveurs, chiens d'eau ─────────────────
  "caniche standard":             { coatType: "frisé",      needs: ["noeuds", "oreilles", "tartre"] },
  "barbet":                       { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "irish water spaniel":          { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "chien d'eau espagnol":         { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "chien d'eau portugais":        { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "chien d'eau français":         { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "american water spaniel":       { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "chesapeake bay retriever":     { coatType: "frisé",      needs: ["noeuds", "odeur"] },
  "nova scotia duck tolling":     { coatType: "long",       needs: ["noeuds", "oreilles"] },

  // ── Groupe 9 — Chiens d'agrément et de compagnie ─────────────────────────
  "caniche":                      { coatType: "frisé",      needs: ["noeuds", "oreilles", "tartre"] },
  "caniche toy":                  { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "caniche nain":                 { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "caniche moyen":                { coatType: "frisé",      needs: ["noeuds", "oreilles", "tartre"] },
  "bichon maltais":               { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "bichon frisé":                 { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "bichon à poil frisé":          { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "bichon havanais":              { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "bichon bolognais":             { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "shih tzu":                     { coatType: "long",       needs: ["noeuds", "oreilles", "coussinets_secs"] },
  "lhasa apso":                   { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "pékinois":                     { coatType: "long",       needs: ["noeuds", "oreilles", "coussinets_secs"] },
  "carlin":                       { coatType: "court",      needs: ["odeur", "tartre", "coussinets_secs"] },
  "pug":                          { coatType: "court",      needs: ["odeur", "tartre", "coussinets_secs"] },
  "chihuahua poil court":         { coatType: "court",      needs: ["tartre", "coussinets_secs"] },
  "chihuahua poil long":          { coatType: "long",       needs: ["noeuds", "tartre", "coussinets_secs"] },
  "chihuahua":                    { coatType: "court",      needs: ["tartre", "coussinets_secs"] },
  "cavalier king charles":        { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "king charles spaniel":         { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "papillon":                     { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "phalène":                      { coatType: "long",       needs: ["noeuds"] },
  "spitz japonais":               { coatType: "long",       needs: ["noeuds", "tartre"] },
  "griffon bruxellois":           { coatType: "fil_de_fer", needs: ["noeuds", "tartre"] },
  "griffon belge":                { coatType: "fil_de_fer", needs: ["noeuds", "tartre"] },
  "griffon petit brabançon":      { coatType: "court",      needs: ["tartre", "coussinets_secs"] },
  "épagneul nain continental":    { coatType: "long",       needs: ["noeuds"] },
  "löwchen":                      { coatType: "long",       needs: ["noeuds", "tartre"] },
  "coton de tuléar":              { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "petit chien lion":             { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "bichon russe":                 { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "tchi":                         { coatType: "long",       needs: ["noeuds"] },
  "chien de la havane":           { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "perro sin pelo del peru":      { coatType: "court",      needs: ["coussinets_secs"] },

  // ── Groupe 10 — Lévriers ─────────────────────────────────────────────────
  "lévrier afghan":               { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "greyhound":                    { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "whippet":                      { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "saluki":                       { coatType: "long",       needs: ["noeuds"] },
  "barzoi":                       { coatType: "long",       needs: ["noeuds"] },
  "sloughi":                      { coatType: "court",      needs: ["odeur"] },
  "galgo espagnol":               { coatType: "court",      needs: ["odeur", "coussinets_secs"] },
  "azawakh":                      { coatType: "court",      needs: ["coussinets_secs"] },
  "lévrier irlandais":            { coatType: "fil_de_fer", needs: ["noeuds"] },
  "deerhound":                    { coatType: "fil_de_fer", needs: ["noeuds", "coussinets_secs"] },
  "lévrier russe":                { coatType: "long",       needs: ["noeuds"] },
  "chart polski":                 { coatType: "court",      needs: ["odeur"] },

  // ── Hybrides et races populaires non FCI ─────────────────────────────────
  "maltipoo":                     { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "cockapoo":                     { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "labradoodle":                  { coatType: "frisé",      needs: ["noeuds", "oreilles", "coussinets_secs"] },
  "goldendoodle":                 { coatType: "frisé",      needs: ["noeuds", "oreilles", "coussinets_secs"] },
  "cavapoo":                      { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "bernedoodle":                  { coatType: "frisé",      needs: ["noeuds", "oreilles", "coussinets_secs"] },
  "aussiedoodle":                 { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "sheepadoodle":                 { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "pomsky":                       { coatType: "long",       needs: ["noeuds", "coussinets_secs"] },
  "schnoodle":                    { coatType: "frisé",      needs: ["noeuds", "tartre"] },
  "yorkipoo":                     { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "pomchi":                       { coatType: "long",       needs: ["noeuds", "tartre"] },
  "shorkie":                      { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "morkie":                       { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "shichon":                      { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "teddy bear":                   { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "pomapoo":                      { coatType: "frisé",      needs: ["noeuds", "tartre"] },
  "lhasapoo":                     { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "maltese shih tzu":             { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "pekapoo":                      { coatType: "long",       needs: ["noeuds", "oreilles"] },
  "chug":                         { coatType: "court",      needs: ["odeur", "tartre"] },
  "puggle":                       { coatType: "court",      needs: ["odeur", "oreilles"] },
  "dorgi":                        { coatType: "court",      needs: ["oreilles"] },
  "jackabee":                     { coatType: "court",      needs: ["oreilles", "puces_tiques"] },
  "chi-poo":                      { coatType: "frisé",      needs: ["noeuds", "tartre"] },
  "poochon":                      { coatType: "frisé",      needs: ["noeuds", "oreilles"] },
  "westiepoo":                    { coatType: "frisé",      needs: ["noeuds", "coussinets_secs"] },
};

// ─── Algorithme enrichi ───────────────────────────────────────────────────────

export function scoreProductsRich(
  products: Product[],
  pet: { coat_type?: string | null; breed?: string | null; notes?: string | null },
  pastSessionNotes: string[] = [],
): ScoredProduct[] {
  const petCoat = pet.coat_type ?? null;
  const productCoat = petCoat ? (PET_TO_PRODUCT_COAT[petCoat] ?? null) : null;
  const needsFromCoat = petCoat ? (COAT_TO_NEEDS[petCoat] ?? []) : [];

  // Race → besoins typiques (correspondance partielle, insensible à la casse)
  const breedNorm = (pet.breed ?? "").toLowerCase().trim();
  const breedEntry = breedNorm
    ? Object.entries(BREED_DB).find(([k]) => breedNorm.includes(k) || k.includes(breedNorm))
    : undefined;
  const needsFromBreed: string[] = breedEntry?.[1].needs ?? [];

  // Si la race est connue mais le coat_type n'est pas renseigné → utiliser le coat de la race
  const effectiveProductCoat = productCoat
    ?? (breedEntry ? (PET_TO_PRODUCT_COAT[breedEntry[1].coatType] ?? null) : null);

  // Notes propriétaire → extraction par mots-clés
  const needsFromPetNotes = pet.notes ? extractNeedsFromText(pet.notes) : [];

  // Historique séances → extraction agrégée
  const needsFromHistory = pastSessionNotes.flatMap(n => extractNeedsFromText(n));

  // Poids des besoins détectés (multi-sources)
  const needWeights: Record<string, number> = {};
  for (const n of needsFromCoat)     needWeights[n] = (needWeights[n] ?? 0) + 2;
  for (const n of needsFromBreed)    needWeights[n] = (needWeights[n] ?? 0) + 3;
  for (const n of needsFromPetNotes) needWeights[n] = (needWeights[n] ?? 0) + 2;
  for (const n of needsFromHistory)  needWeights[n] = (needWeights[n] ?? 0) + 1;

  return products.map(p => {
    let score = 0;
    const matchedNeeds: string[] = [];

    // Pelage direct (coat type du produit = pelage effectif du chien)
    if (effectiveProductCoat && p.coat_types.includes(effectiveProductCoat)) score += 3;
    // Universel (produit sans restriction de pelage)
    if (p.coat_types.length === 0) score += 1;

    // Besoins croisés avec trigger_needs du produit
    for (const [need, weight] of Object.entries(needWeights)) {
      if ((p.trigger_needs ?? []).includes(need)) {
        score += weight;
        if (!matchedNeeds.includes(need)) matchedNeeds.push(need);
      }
    }
    // Produit sans besoins ciblés = universel
    if ((p.trigger_needs ?? []).length === 0 && score === 0) score += 1;

    const reason = matchedNeeds.length > 0
      ? matchedNeeds.map(n => NEED_LABELS[n]).join(" · ")
      : score > 3 ? `Adapté pelage ${petCoat ?? breedEntry?.[1].coatType ?? ""}` : null;

    return { ...p, score, reason };
  });
}
