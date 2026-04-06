import { SpinWheel } from "./SpinWheel";
import { getAppUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ token: string }>;
}

export default async function WheelSpinPage({ params }: PageProps) {
  const { token } = await params;

  const appUrl = getAppUrl();
  const res = await fetch(`${appUrl}/api/wheel/spin/${token}`, { cache: "no-store" });

  if (!res.ok) {
    return (
      <PageShell>
        <div className="text-center space-y-3">
          <div className="text-5xl">😕</div>
          <p className="text-lg font-bold" style={{ color: "#1C1C1E" }}>Lien invalide ou expiré</p>
          <p className="text-sm" style={{ color: "#8E8E93" }}>
            Ce lien n'est plus disponible.
          </p>
        </div>
      </PageShell>
    );
  }

  const data = await res.json() as {
    campaignTitle: string;
    prizes: Array<{ label: string; description?: string; weight: number; color: string }>;
    shopName: string;
    customerFirstName: string;
    alreadySpun: boolean;
    spunAt?: string | null;
    prizeLabel?: string;
    prizeDescription?: string | null;
    prizeIndex?: number;
  };

  return (
    <PageShell shopName={data.shopName} campaignTitle={data.campaignTitle}>
      {data.alreadySpun ? (() => {
        const expiryDate = data.spunAt
          ? new Date(new Date(data.spunAt).getTime() + 7 * 86_400_000).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })
          : null;
        return (
          <div className="w-full rounded-3xl p-6 text-center space-y-3"
            style={{ background: "linear-gradient(135deg, #EEF0FF, #F0FDF4)", border: "2px solid #C7CCFF" }}>
            <div className="text-4xl">🎉</div>
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>
              Vous avez gagné
            </p>
            <p className="text-2xl font-black leading-tight" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>
              {data.prizeLabel}
            </p>
            {data.prizeDescription && (
              <p className="text-sm" style={{ color: "#48484A" }}>{data.prizeDescription}</p>
            )}
            <div className="pt-2 border-t space-y-1" style={{ borderColor: "#E5E5EA" }}>
              <p className="text-xs" style={{ color: "#8E8E93" }}>
                Présentez cet écran en boutique pour récupérer votre gain.
              </p>
              {expiryDate && (
                <p className="text-xs font-semibold" style={{ color: "#DC2626" }}>
                  Valable jusqu'au {expiryDate}
                </p>
              )}
              {data.shopName && (
                <p className="text-xs font-semibold" style={{ color: "#5865F2" }}>
                  {data.shopName}
                </p>
              )}
            </div>
          </div>
        );
      })() : (
        <SpinWheel
          token={token}
          prizes={data.prizes}
          shopName={data.shopName}
          customerFirstName={data.customerFirstName}
        />
      )}
    </PageShell>
  );
}

function PageShell({
  children,
  shopName,
  campaignTitle,
}: {
  children: React.ReactNode;
  shopName?: string;
  campaignTitle?: string;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{ background: "#F8F9FA" }}>
      <div className="w-full max-w-sm space-y-6">
        {/* Brand header */}
        <div className="text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl mb-3"
            style={{ background: "linear-gradient(135deg, #5865F2, #7C84F5)" }}>
            <span className="text-2xl">🎡</span>
          </div>
          {shopName && (
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>
              {shopName}
            </p>
          )}
          {campaignTitle && (
            <h1 className="mt-1 text-xl font-black" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>
              {campaignTitle}
            </h1>
          )}
        </div>

        {/* Content card */}
        <div className="rounded-3xl p-6" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          {children}
        </div>

        <div className="flex items-center justify-center gap-1.5">
          <span className="text-[10px]" style={{ color: "#C7C7CC" }}>Propulsé par</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-recurrence.png" alt="Récurrence" style={{ height: 14, width: "auto", opacity: 0.35 }} />
        </div>
      </div>
    </div>
  );
}
