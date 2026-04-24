"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

interface ReferralData {
  photo_url: string | null;
  pitch: string;
  name: string;
  whatsapp: string | null;
  phone: string | null;
  shop_name: string | null;
}

function ReferralPage() {
  const params = useSearchParams();
  const ref = params.get("ref");
  const [data, setData] = useState<ReferralData | null>(null);

  useEffect(() => {
    const url = `/api/public/referral${ref ? `?ref=${encodeURIComponent(ref)}` : ""}`;
    fetch(url)
      .then(r => r.json())
      .then(setData)
      .catch(() => {});
  }, [ref]);

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#FAFAF8" }}>
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#E5E5EA", borderTopColor: "#1C1C1E" }} />
      </div>
    );
  }

  const waText = encodeURIComponent(
    data.shop_name
      ? `Bonjour ${data.name}, j'ai été recommandée par ${data.shop_name} — je voudrais en savoir plus sur Récurrence 😊`
      : `Bonjour ${data.name}, je voudrais en savoir plus sur Récurrence 😊`
  );
  const waUrl = data.whatsapp ? `https://wa.me/${data.whatsapp.replace(/\D/g, "")}?text=${waText}` : null;

  return (
    <div className="min-h-screen flex flex-col items-center justify-start px-5 py-10 md:py-16" style={{ background: "#FAFAF8" }}>
      <div className="w-full max-w-sm space-y-6">

        {/* Badge parrain */}
        {data.shop_name && (
          <div className="flex items-center justify-center">
            <span
              className="rounded-full px-4 py-1.5 text-xs font-semibold"
              style={{ background: "#FFF0F6", color: "#BE185D", border: "1px solid #FFBDD8" }}
            >
              Recommandée par {data.shop_name} 💌
            </span>
          </div>
        )}

        {/* Photo + identité */}
        <div className="flex flex-col items-center gap-4 text-center">
          {data.photo_url ? (
            <img
              src={data.photo_url}
              alt={data.name}
              className="rounded-full object-cover"
              style={{ width: 96, height: 96, border: "3px solid #FFFFFF", boxShadow: "0 4px 20px rgba(0,0,0,0.10)" }}
            />
          ) : (
            <div
              className="flex items-center justify-center rounded-full text-2xl font-bold text-white"
              style={{ width: 96, height: 96, background: "#1C1C1E", border: "3px solid #FFFFFF", boxShadow: "0 4px 20px rgba(0,0,0,0.10)" }}
            >
              {data.name[0]}
            </div>
          )}
          <div>
            <p className="text-xl font-bold" style={{ color: "#1C1C1E" }}>{data.name}</p>
            <p className="text-sm mt-1 leading-relaxed" style={{ color: "#48484A" }}>{data.pitch}</p>
          </div>
        </div>

        {/* Bénéfices */}
        <div className="rounded-2xl p-5 space-y-3" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          {[
            { icon: "✉️", text: "Des emails prêts à envoyer, pensés pour ton univers boutique" },
            { icon: "📅", text: "Un planning annuel construit ensemble — tu n'as rien à gérer" },
            { icon: "💛", text: "Tes clientes reviennent plus souvent et dépensent plus" },
          ].map(({ icon, text }) => (
            <div key={text} className="flex items-start gap-3">
              <span className="text-lg leading-none mt-0.5">{icon}</span>
              <p className="text-sm leading-relaxed" style={{ color: "#1C1C1E" }}>{text}</p>
            </div>
          ))}
        </div>

        {/* CTA principal — WhatsApp */}
        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl py-4 text-sm font-bold transition-opacity hover:opacity-90"
            style={{ background: "#25D366", color: "#FFFFFF" }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Envoyer un message
          </a>
        )}

        {/* CTA secondaire — téléphone */}
        {data.phone && (
          <a
            href={`tel:${data.phone.replace(/\s/g, "")}`}
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold transition-opacity hover:opacity-80"
            style={{ background: "#F2F2F7", color: "#1C1C1E" }}
          >
            📞 Appeler {data.name}
          </a>
        )}

        <p className="text-center text-xs" style={{ color: "#C7C7CC" }}>Récurrence — Programme fidélité pour boutiques indépendantes</p>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <ReferralPage />
    </Suspense>
  );
}
