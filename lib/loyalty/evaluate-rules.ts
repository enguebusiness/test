export interface RewardRule {
  id: string;
  shop_id: string;
  name: string;
  is_default: boolean;
  priority: number;
  segment_type: 'all' | 'dormant' | 'loyal' | 'vip_spend' | 'new';
  segment_threshold: number | null;
  visit_threshold: number;
  reward_type: 'voucher_pct' | 'voucher_fixed' | 'gift';
  reward_pct: number | null;
  reward_amount_euros: number | null;
  reward_min_purchase_euros: number | null;
  reward_label: string | null;
  active: boolean;
}

export interface CustomerSnapshot {
  visit_count: number;
  prev_visit_date: string | null;
  estimated_spend_euros: number;
}

const SPEND_MID: Record<string, number> = {
  '<50': 25,
  '50-100': 75,
  '100-200': 150,
  '200+': 200,
};

function parseSpendValue(range: string): number {
  // Ancien format fourchette : "<50", "50-100", "100-200", "200+"
  if (SPEND_MID[range] !== undefined) return SPEND_MID[range];
  // Nouveau format : montant exact saisi par la vendeuse (ex: "85.50", "120")
  const direct = parseFloat(range);
  return isNaN(direct) ? 0 : direct;
}

export function computeEstimatedSpend(visits: { spend_range: string | null }[]): number {
  return visits.reduce((sum, v) => sum + (v.spend_range ? parseSpendValue(v.spend_range) : 0), 0);
}

export function ruleValueScore(rule: RewardRule): number {
  if (rule.reward_type === 'voucher_pct') return rule.reward_pct ?? 0;
  if (rule.reward_type === 'voucher_fixed') return rule.reward_amount_euros ?? 0;
  return 5; // gift
}

export function matchesSegment(rule: RewardRule, customer: CustomerSnapshot): boolean {
  switch (rule.segment_type) {
    case 'all':
      return true;
    case 'dormant': {
      if (!customer.prev_visit_date || !rule.segment_threshold) return false;
      const days = (Date.now() - new Date(customer.prev_visit_date).getTime()) / 86_400_000;
      return days >= rule.segment_threshold;
    }
    case 'loyal':
      return rule.segment_threshold != null && customer.visit_count >= rule.segment_threshold;
    case 'vip_spend':
      return rule.segment_threshold != null && customer.estimated_spend_euros >= rule.segment_threshold;
    case 'new':
      return rule.segment_threshold != null && customer.visit_count <= rule.segment_threshold;
    default:
      return false;
  }
}

/** Retourne la meilleure règle applicable, ou null si aucune ne se déclenche. */
export function pickBestRule(
  rules: RewardRule[],
  visitCount: number,
  customer: CustomerSnapshot,
): RewardRule | null {
  const candidates = rules
    .filter(r => r.active)
    .filter(r => visitCount % r.visit_threshold === 0)
    .filter(r => matchesSegment(r, customer));

  if (candidates.length === 0) return null;

  // Score interne : la récompense la plus avantageuse l'emporte
  return candidates.reduce((best, r) =>
    ruleValueScore(r) > ruleValueScore(best) ? r : best
  );
}
