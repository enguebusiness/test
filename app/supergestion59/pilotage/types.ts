export interface SegmentCounts {
  inactifs_60: number;
  inactifs_30: number;
  nouveaux: number;
  vip: number;
  proches_recompense: number;
  recent_appointments: number;
}

export interface Recommendation {
  label: string;
  segment: string | null;
  subject: string;
  urgency: "high" | "medium" | "low";
  reason: string;
}

export interface ShopPilotage {
  shopId: string;
  shopName: string;
  shopType: string;
  totalCustomers: number;
  segments: SegmentCounts;
  recentCampaigns: {
    id: string;
    name: string;
    sent_at: string | null;
    sent: number;
    opened: number;
  }[];
  recommendation: Recommendation;
  frequencyCap: number;
}
