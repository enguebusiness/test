import { Body, Container, Head, Html, Img, Link, Preview, Section, Text } from "@react-email/components";

interface PostSessionEmailProps {
  firstName: string;
  shopName: string;
  petName?: string | null;
  sessionPhotoUrl?: string | null;
  recommendedProducts?: Array<{ name: string; photoUrl?: string | null; description?: string | null }>;
  customSubject?: string | null;
  customMessage?: string | null;
  referralUrl?: string | null;
  referralRewardDescription?: string | null;
  unsubscribeUrl?: string | null;
}

export function PostSessionEmail({
  firstName,
  shopName,
  petName,
  sessionPhotoUrl,
  recommendedProducts = [],
  customMessage,
  referralUrl,
  referralRewardDescription,
  unsubscribeUrl,
}: PostSessionEmailProps) {
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const petLabel = petName ?? "votre compagnon";

  // Résoudre les variables dans le message personnalisé
  const bodyText = customMessage
    ? customMessage
        .replace(/\{firstName\}/g, firstName ?? "")
        .replace(/\{petName\}/g, petName ?? "votre compagnon")
        .replace(/\{shopName\}/g, shopName)
        .replace(/\{recommendations\}/g, recommendedProducts.map((p) => p.name).join(", "))
    : `Merci pour votre visite chez ${shopName} ! Nous espérons que ${petLabel} a apprécié sa séance.`;

  return (
    <Html>
      <Head />
      <Preview>🐾 Compte-rendu de la séance de {petLabel} chez {shopName}</Preview>
      <Body style={{ background: "#F8F9FA", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", margin: 0, padding: "40px 20px" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", background: "#FFFFFF", borderRadius: "24px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

          {/* Header */}
          <Section style={{ background: "#22C55E", padding: "28px 40px" }}>
            <Text style={{ color: "#FFFFFF", fontSize: "22px", fontWeight: "800", margin: "0 0 4px", letterSpacing: "-0.02em" }}>
              🐾 Séance terminée !
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.75)", fontSize: "14px", margin: 0 }}>
              {shopName}
            </Text>
          </Section>

          {/* Body */}
          <Section style={{ padding: "36px 40px 24px" }}>
            <Text style={{ fontSize: "20px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 16px", letterSpacing: "-0.01em" }}>
              {greeting}
            </Text>
            <Text style={{ fontSize: "15px", color: "#48484A", lineHeight: "24px", margin: "0 0 24px" }}>
              {bodyText}
            </Text>
          </Section>

          {/* Photo de séance */}
          {sessionPhotoUrl && (
            <Section style={{ padding: "0 40px 28px" }}>
              <Img
                src={sessionPhotoUrl}
                alt={`Photo de ${petLabel}`}
                width="480"
                style={{ width: "100%", borderRadius: "16px", objectFit: "cover" }}
              />
            </Section>
          )}

          {/* Produits recommandés */}
          {recommendedProducts.length > 0 && (
            <Section style={{ padding: "0 40px 32px" }}>
              <Text style={{ fontSize: "13px", fontWeight: "700", color: "#8E8E93", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 14px" }}>
                Produits recommandés
              </Text>
              {recommendedProducts.map((product, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "12px 16px",
                    background: "#F9F9FB",
                    borderRadius: "12px",
                    marginBottom: "8px",
                    border: "1px solid #E5E5EA",
                  }}
                >
                  {product.photoUrl && (
                    <Img
                      src={product.photoUrl}
                      alt={product.name}
                      width="40"
                      height="40"
                      style={{ borderRadius: "8px", objectFit: "cover", flexShrink: 0 }}
                    />
                  )}
                  <div>
                    <Text style={{ fontSize: "14px", fontWeight: "600", color: "#1C1C1E", margin: "0 0 2px" }}>
                      {product.name}
                    </Text>
                    {product.description && (
                      <Text style={{ fontSize: "12px", color: "#8E8E93", margin: 0, lineHeight: "18px" }}>
                        {product.description}
                      </Text>
                    )}
                  </div>
                </div>
              ))}
              <Text style={{ fontSize: "13px", color: "#8E8E93", lineHeight: "20px", margin: "12px 0 0" }}>
                Ces produits sont disponibles en boutique chez {shopName}.
              </Text>
            </Section>
          )}

          {/* Parrainage */}
          {referralUrl && (
            <Section style={{ padding: "0 40px 32px" }}>
              <div style={{ background: "#FFF7ED", borderRadius: "16px", padding: "20px 24px", border: "1px solid #FED7AA" }}>
                <Text style={{ fontSize: "13px", fontWeight: "700", color: "#92400E", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 8px" }}>
                  🐾 Parrainez une amie
                </Text>
                <Text style={{ fontSize: "15px", color: "#1C1C1E", lineHeight: "24px", margin: "0 0 16px" }}>
                  {referralRewardDescription ?? "Partagez votre lien et profitez tous les deux d'une récompense !"}
                </Text>
                <Link
                  href={referralUrl}
                  style={{ background: "#F97316", color: "#FFFFFF", borderRadius: "12px", padding: "12px 24px", fontSize: "14px", fontWeight: "700", textDecoration: "none", display: "inline-block" }}
                >
                  Partager mon lien →
                </Link>
                <Text style={{ fontSize: "11px", color: "#AEAEB2", margin: "12px 0 0", wordBreak: "break-all" }}>
                  {referralUrl}
                </Text>
              </div>
            </Section>
          )}

          {/* Footer */}
          <Section style={{ padding: "20px 40px", borderTop: "1px solid #F2F2F7" }}>
            <Text style={{ fontSize: "11px", color: "#AEAEB2", margin: 0, lineHeight: "18px" }}>
              Vous recevez cet email car vous êtes client(e) de {shopName}.
            </Text>
            {unsubscribeUrl && (
              <Text style={{ fontSize: "10px", color: "#C7C7CC", margin: "8px 0 0", lineHeight: "16px" }}>
                <a href={unsubscribeUrl} style={{ color: "#C7C7CC", textDecoration: "underline" }}>
                  Ne plus recevoir de communications
                </a>
              </Text>
            )}
          </Section>

        </Container>
      </Body>
    </Html>
  );
}
