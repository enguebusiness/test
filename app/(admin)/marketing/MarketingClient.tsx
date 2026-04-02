"use client";

import { useState, useCallback } from "react";
import { CampaignForm, type ReuseData, type CampaignFormProps } from "./CampaignForm";
import { CampaignHistory, type Campaign } from "./CampaignHistory";

const T = {
  text: "#1C1C1E", textQ: "#AEAEB2",
};

interface MarketingClientProps {
  formProps: CampaignFormProps;
  campaigns: Campaign[];
}

export function MarketingClient({ formProps, campaigns }: MarketingClientProps) {
  const [reuseData, setReuseData] = useState<ReuseData | null>(null);

  const handleReuse = useCallback((data: ReuseData) => {
    setReuseData(data);
    setTimeout(() => {
      document.getElementById("campaign-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }, []);

  return (
    <>
      <div id="campaign-form">
        <p className="mb-4 text-sm font-semibold" style={{ color: T.text }}>Composer le message</p>
        <CampaignForm
          {...formProps}
          reuseData={reuseData}
          onReuseConsumed={() => setReuseData(null)}
        />
      </div>

      {campaigns.length > 0 && (
        <div>
          <p className="mb-4 text-sm font-semibold" style={{ color: T.text }}>Messages envoyés</p>
          <CampaignHistory campaigns={campaigns} onReuse={handleReuse} />
        </div>
      )}
    </>
  );
}
