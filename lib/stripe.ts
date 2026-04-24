import Stripe from "stripe";

/** Crée un client Stripe avec la clé secrète de la boutique */
export function getStripeForShop(secretKey: string): Stripe {
  return new Stripe(secretKey, { apiVersion: "2026-03-25.dahlia" });
}

/** Crée un client Stripe global (pour les webhooks et les opérations admin) */
export function getStripe(): Stripe {
  return new Stripe(process.env.STRIPE_SECRET_KEY ?? "", { apiVersion: "2026-03-25.dahlia" });
}
