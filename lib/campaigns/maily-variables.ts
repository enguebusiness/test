/** Variables disponibles dans l'éditeur Maily et au rendu. */
export const MAILY_VARIABLES = [
  { name: "firstName",       label: "Prénom du client" },
  { name: "shopName",        label: "Nom de la boutique" },
  { name: "points",          label: "Points de fidélité" },
  { name: "visitCount",      label: "Nombre de visites" },
  { name: "reward",          label: "Récompense" },
  { name: "storeAddress",    label: "Adresse" },
  { name: "storePhone",      label: "Téléphone" },
  { name: "storeHours",      label: "Horaires" },
  { name: "unsubscribeUrl",   label: "Lien désabonnement" },
  { name: "optinToken",       label: "Token client (lien page fidélité)" },
  { name: "welcomeUrl",       label: "Lien page fidélité (URL complète)" },
  { name: "birthdayReward",   label: "Cadeau anniversaire" },
  { name: "pointsNext",       label: "Points manquants (prochaine récompense)" },
];

export type MailyVars = {
  firstName?: string;
  shopName?: string;
  points?: string;
  visitCount?: string;
  reward?: string;
  storeAddress?: string;
  storePhone?: string;
  storeHours?: string;
  unsubscribeUrl?: string;
  optinToken?: string;
  welcomeUrl?: string;
  birthdayReward?: string;
  pointsNext?: string;
};
