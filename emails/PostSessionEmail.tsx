import {
  Body, Container, Head, Html, Img, Link, Preview, Section, Text,
} from "@react-email/components";

interface PostSessionEmailProps {
  firstName: string;
  shopName: string;
  petName?: string | null;
  sessionPhotoUrl?: string | null;
  sessionPhotoBeforeUrl?: string | null;
  recommendedProducts?: Array<{ name: string; photoUrl?: string | null; description?: string | null }>;
  customSubject?: string | null;
  customMessage?: string | null;
  referralUrl?: string | null;
  referralRewardDescription?: string | null;
  unsubscribeUrl?: string | null;
  pointsEarned?: number | null;
  pointsBalance?: number | null;
  loyaltyRewards?: Array<{ name: string; pointsCost: number }> | null;
  rebookingUrl?: string | null;
}

export function PostSessionEmail({
  firstName,
  shopName,
  petName,
  sessionPhotoUrl,
  sessionPhotoBeforeUrl,
  recommendedProducts = [],
  customMessage,
  referralUrl,
  referralRewardDescription,
  unsubscribeUrl,
  pointsEarned,
  pointsBalance,
  loyaltyRewards,
  rebookingUrl,
}: PostSessionEmailProps) {
  const greeting = firstName ? `Bonjour ${firstName} !` : "Bonjour !";
  const petLabel = petName ?? "votre compagnon";

  const bodyText = customMessage
    ? customMessage
        .replace(/\{firstName\}/g, firstName ?? "")
        .replace(/\{petName\}/g, petName ?? "votre compagnon")
        .replace(/\{shopName\}/g, shopName)
        .replace(/\{recommendations\}/g, recommendedProducts.map((p) => p.name).join(", "))
    : `Merci pour votre visite chez ${shopName} ! Nous espérons que ${petLabel} a apprécié sa séance.`;

  const balance = typeof pointsBalance === "number" ? pointsBalance : 0;
  const rewards = loyaltyRewards ?? [];

  const hasBefore = !!sessionPhotoBeforeUrl;
  const hasAfter  = !!sessionPhotoUrl;
  const hasBoth   = hasBefore && hasAfter;

  return (
    <Html lang="fr">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>🐾 Compte-rendu de la séance de {petLabel} chez {shopName}</Preview>
      <Body style={{
        background: "#EEF2EE",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
        margin: 0,
        padding: "40px 16px",
      }}>
        <Container style={{
          maxWidth: "580px",
          margin: "0 auto",
          background: "#FFFFFF",
          borderRadius: "28px",
          overflow: "hidden",
          boxShadow: "0 8px 48px rgba(0,0,0,0.10)",
        }}>

          {/* ─── HEADER ─── */}
          <Section style={{ background: "linear-gradient(150deg, #082010 0%, #0E3320 55%, #0A2B18 100%)", padding: "0" }}>
            <table width="100%" style={{ borderCollapse: "collapse" }} cellPadding="0" cellSpacing="0">
              <tbody>
                <tr>
                  <td style={{ padding: "36px 36px 32px 40px", verticalAlign: "top" }}>
                    <div style={{ display: "inline-block", background: "rgba(255,255,255,0.08)", borderRadius: "100px", padding: "4px 14px", marginBottom: "18px" }}>
                      <span style={{ color: "rgba(255,255,255,0.55)", fontSize: "10px", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" }}>
                        Compte-rendu · {shopName}
                      </span>
                    </div>
                    <p style={{ color: "#FFFFFF", fontSize: "30px", fontWeight: 900, margin: "0 0 8px", letterSpacing: "-0.03em", lineHeight: "1.1" }}>
                      Séance terminée !
                    </p>
                    <p style={{ color: "rgba(255,255,255,0.42)", fontSize: "14px", margin: 0, lineHeight: "20px" }}>
                      {petLabel} est prêt(e) — compte-rendu ci-dessous
                    </p>
                  </td>
                  <td style={{ width: "90px", paddingRight: "28px", verticalAlign: "middle", textAlign: "right" }}>
                    <div style={{ display: "inline-block", width: "54px", height: "54px", borderRadius: "50%", background: "rgba(34,197,94,0.10)", border: "1px solid rgba(34,197,94,0.18)" }}></div>
                    <div style={{ display: "block", width: "28px", height: "28px", borderRadius: "50%", background: "rgba(255,255,255,0.05)", marginTop: "10px", marginLeft: "auto" }}></div>
                    <div style={{ display: "block", width: "14px", height: "14px", borderRadius: "50%", background: "rgba(34,197,94,0.22)", marginTop: "8px", marginLeft: "auto" }}></div>
                  </td>
                </tr>
              </tbody>
            </table>
          </Section>

          {/* ─── GREETING + MESSAGE ─── */}
          <Section style={{ padding: "36px 40px 28px" }}>
            <Text style={{ fontSize: "22px", fontWeight: 800, color: "#0A1F0E", margin: "0 0 12px", letterSpacing: "-0.02em" }}>
              {greeting}
            </Text>
            <Text style={{ fontSize: "15px", color: "#3D5445", lineHeight: "27px", margin: 0 }}>
              {bodyText}
            </Text>
          </Section>

          {/* ─── PHOTOS AVANT / APRÈS ─── */}
          {(hasBefore || hasAfter) && (
            <Section style={{ padding: "0 40px 28px" }}>
              {hasBoth ? (
                /* Side by side */
                <table width="100%" style={{ borderCollapse: "collapse" }} cellPadding="0" cellSpacing="0">
                  <tbody>
                    <tr>
                      <td width="50%" style={{ paddingRight: "6px", verticalAlign: "top" }}>
                        <Img
                          src={sessionPhotoBeforeUrl!}
                          alt={`${petLabel} avant`}
                          width="240"
                          style={{ width: "100%", borderRadius: "14px", objectFit: "cover", maxHeight: "220px", display: "block" }}
                        />
                        <p style={{ fontSize: "11px", fontWeight: 700, color: "#8E8E93", textAlign: "center", margin: "6px 0 0", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                          Avant
                        </p>
                      </td>
                      <td width="50%" style={{ paddingLeft: "6px", verticalAlign: "top" }}>
                        <Img
                          src={sessionPhotoUrl!}
                          alt={`${petLabel} après`}
                          width="240"
                          style={{ width: "100%", borderRadius: "14px", objectFit: "cover", maxHeight: "220px", display: "block" }}
                        />
                        <p style={{ fontSize: "11px", fontWeight: 700, color: "#22C55E", textAlign: "center", margin: "6px 0 0", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                          Après ✨
                        </p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              ) : hasAfter ? (
                /* Only after */
                <Img
                  src={sessionPhotoUrl!}
                  alt={`Photo de ${petLabel}`}
                  width="500"
                  style={{ width: "100%", borderRadius: "18px", objectFit: "cover", maxHeight: "300px", display: "block" }}
                />
              ) : (
                /* Only before */
                <>
                  <Img
                    src={sessionPhotoBeforeUrl!}
                    alt={`Photo de ${petLabel}`}
                    width="500"
                    style={{ width: "100%", borderRadius: "18px", objectFit: "cover", maxHeight: "300px", display: "block" }}
                  />
                  <p style={{ fontSize: "11px", fontWeight: 700, color: "#8E8E93", textAlign: "center", margin: "6px 0 0", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                    Avant
                  </p>
                </>
              )}
            </Section>
          )}

          {/* ─── RE-BOOKING CTA ─── */}
          {rebookingUrl && (
            <Section style={{ padding: "0 40px 28px" }}>
              <div style={{ background: "linear-gradient(150deg, #082010 0%, #0E3320 100%)", borderRadius: "22px", padding: "28px 28px", textAlign: "center" }}>
                <p style={{ fontSize: "18px", fontWeight: 800, color: "#FFFFFF", margin: "0 0 6px", letterSpacing: "-0.02em" }}>
                  Reprendre un rendez-vous
                </p>
                <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.5)", margin: "0 0 20px", lineHeight: "20px" }}>
                  La prochaine séance de {petLabel} se réserve en 1 clic
                </p>
                <Link
                  href={rebookingUrl}
                  style={{ display: "inline-block", background: "#22C55E", color: "#FFFFFF", borderRadius: "14px", padding: "14px 32px", fontSize: "15px", fontWeight: 800, textDecoration: "none", letterSpacing: "-0.01em" }}
                >
                  Réserver →
                </Link>
              </div>
            </Section>
          )}

          {/* ─── RECOMMENDED PRODUCTS ─── */}
          {recommendedProducts.length > 0 && (
            <Section style={{ padding: "0 40px 28px" }}>
              <div style={{ marginBottom: "14px" }}>
                <span style={{
                  display: "inline-block",
                  background: "#E8F5EC",
                  color: "#166534",
                  borderRadius: "100px",
                  padding: "4px 12px",
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}>
                  ✦ Recommandé pour {petLabel}
                </span>
              </div>
              {recommendedProducts.map((product, i) => (
                <table key={i} width="100%" style={{ borderCollapse: "collapse", marginBottom: "10px" }} cellPadding="0" cellSpacing="0">
                  <tbody>
                    <tr>
                      <td style={{ background: "#F7FAF7", border: "1px solid #E2EBE4", borderRadius: "16px", padding: "16px" }}>
                        <table width="100%" style={{ borderCollapse: "collapse" }} cellPadding="0" cellSpacing="0">
                          <tbody>
                            <tr>
                              {product.photoUrl && (
                                <td style={{ width: "80px", paddingRight: "16px", verticalAlign: "top" }}>
                                  <Img
                                    src={product.photoUrl}
                                    alt={product.name}
                                    width="80"
                                    height="80"
                                    style={{ borderRadius: "12px", objectFit: "cover", display: "block" }}
                                  />
                                </td>
                              )}
                              <td style={{ verticalAlign: "top" }}>
                                <div style={{ display: "inline-block", background: "#E8F5EC", color: "#166534", borderRadius: "100px", padding: "2px 8px", fontSize: "9px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "6px" }}>
                                  Recommandé
                                </div>
                                <p style={{ fontSize: "15px", fontWeight: 800, color: "#0A1F0E", margin: "0 0 6px", letterSpacing: "-0.01em" }}>{product.name}</p>
                                {product.description && (
                                  <p style={{ fontSize: "13px", color: "#5A7A62", margin: 0, lineHeight: "20px" }}>{product.description}</p>
                                )}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  </tbody>
                </table>
              ))}
              <Text style={{ fontSize: "12px", color: "#A8BAA8", lineHeight: "18px", margin: "8px 0 0" }}>
                Ces produits sont disponibles en boutique chez {shopName}.
              </Text>
            </Section>
          )}

          {/* ─── LOYALTY POINTS — Dark premium card ─── */}
          {pointsEarned != null && pointsBalance != null && (
            <Section style={{ padding: "0 40px 28px" }}>
              <div style={{ background: "linear-gradient(145deg, #0B1120 0%, #0F1B2E 100%)", borderRadius: "22px", padding: "28px 28px 24px" }}>

                <div style={{ marginBottom: "22px" }}>
                  <span style={{
                    display: "inline-block",
                    background: "rgba(99,102,241,0.18)",
                    border: "1px solid rgba(99,102,241,0.30)",
                    borderRadius: "100px",
                    padding: "4px 14px",
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "#A5B4FC",
                    letterSpacing: "0.10em",
                    textTransform: "uppercase",
                  }}>
                    ★ Programme Fidélité
                  </span>
                </div>

                <table width="100%" style={{ borderCollapse: "collapse", marginBottom: "24px" }} cellPadding="0" cellSpacing="0">
                  <tbody>
                    <tr>
                      <td style={{ verticalAlign: "bottom" }}>
                        <p style={{ fontSize: "54px", fontWeight: 900, color: "#FBBF24", margin: "0", letterSpacing: "-0.04em", lineHeight: "1" }}>
                          +{pointsEarned}
                        </p>
                        <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.40)", margin: "6px 0 0", fontWeight: 500 }}>
                          points gagnés aujourd'hui
                        </p>
                      </td>
                      <td style={{ textAlign: "right", verticalAlign: "top" }}>
                        <div style={{ display: "inline-block", background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.18)", borderRadius: "14px", padding: "10px 16px" }}>
                          <p style={{ fontSize: "10px", color: "rgba(251,191,36,0.65)", fontWeight: 700, margin: "0 0 4px", letterSpacing: "0.06em", textTransform: "uppercase", textAlign: "center" }}>
                            Solde total
                          </p>
                          <p style={{ fontSize: "24px", fontWeight: 900, color: "#FFFFFF", margin: 0, letterSpacing: "-0.02em", textAlign: "center" }}>
                            {balance}
                          </p>
                          <p style={{ fontSize: "10px", color: "rgba(255,255,255,0.35)", margin: "2px 0 0", textAlign: "center", fontWeight: 600 }}>pts</p>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div style={{ height: "1px", background: "rgba(255,255,255,0.06)", marginBottom: "18px" }}></div>

                {rewards.length > 0 && (
                  <div>
                    {rewards.map((r, i) => {
                      const unlocked = balance >= r.pointsCost;
                      const remaining = r.pointsCost - balance;
                      const progressPct = Math.min(100, Math.round((balance / r.pointsCost) * 100));
                      const emojiMatch = r.name.match(/^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)/u);
                      const emoji = emojiMatch ? emojiMatch[1] : "🎁";
                      const label = emojiMatch ? r.name.slice(emojiMatch[0].length).trim() : r.name;
                      return (
                        <table
                          key={i}
                          width="100%"
                          style={{ borderCollapse: "collapse", marginBottom: i < rewards.length - 1 ? "8px" : "0" }}
                          cellPadding="0"
                          cellSpacing="0"
                        >
                          <tbody>
                            <tr>
                              <td style={{
                                background: unlocked ? "rgba(34,197,94,0.07)" : "rgba(255,255,255,0.055)",
                                border: `1px solid ${unlocked ? "rgba(34,197,94,0.18)" : "rgba(255,255,255,0.07)"}`,
                                borderRadius: "14px",
                                padding: "12px 14px",
                              }}>
                                <table width="100%" style={{ borderCollapse: "collapse" }} cellPadding="0" cellSpacing="0">
                                  <tbody>
                                    <tr>
                                      <td style={{ width: "40px", paddingRight: "12px", verticalAlign: "middle" }}>
                                        <div style={{
                                          width: "40px", height: "40px", borderRadius: "12px",
                                          background: unlocked ? "rgba(34,197,94,0.15)" : "rgba(255,255,255,0.08)",
                                          textAlign: "center", lineHeight: "40px", fontSize: "20px",
                                        }}>
                                          {emoji}
                                        </div>
                                      </td>
                                      <td style={{ verticalAlign: "middle" }}>
                                        <p style={{ fontSize: "13px", fontWeight: 700, color: unlocked ? "#4ADE80" : "#E2E8F0", margin: "0 0 2px" }}>
                                          {label}
                                        </p>
                                        <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.35)", margin: 0 }}>
                                          {r.pointsCost} points
                                        </p>
                                        {!unlocked && (
                                          <table width="100%" style={{ borderCollapse: "collapse", marginTop: "6px", height: "3px" }} cellPadding="0" cellSpacing="0">
                                            <tbody>
                                              <tr>
                                                <td width={`${progressPct}%`} style={{ background: "linear-gradient(90deg, #6366F1, #8B5CF6)", height: "3px" }}></td>
                                                <td style={{ background: "rgba(255,255,255,0.08)", height: "3px" }}></td>
                                              </tr>
                                            </tbody>
                                          </table>
                                        )}
                                      </td>
                                      <td style={{ textAlign: "right", paddingLeft: "12px", verticalAlign: "middle", whiteSpace: "nowrap" }}>
                                        {unlocked ? (
                                          <div style={{
                                            width: "38px", height: "38px", borderRadius: "50%",
                                            background: "#22C55E", textAlign: "center",
                                            lineHeight: "38px", fontSize: "18px",
                                          }}>
                                            ✓
                                          </div>
                                        ) : (
                                          <div>
                                            <p style={{ fontSize: "10px", color: "rgba(255,255,255,0.3)", margin: "0 0 1px", textAlign: "right" }}>encore</p>
                                            <p style={{ fontSize: "14px", fontWeight: 900, color: "#A5B4FC", margin: 0, textAlign: "right", letterSpacing: "-0.02em" }}>{remaining}</p>
                                            <p style={{ fontSize: "10px", color: "rgba(255,255,255,0.25)", margin: 0, textAlign: "right" }}>pts</p>
                                          </div>
                                        )}
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      );
                    })}
                    <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.20)", margin: "14px 0 0", lineHeight: "17px" }}>
                      Mentionnez vos points lors de votre prochaine visite chez {shopName}.
                    </p>
                  </div>
                )}
              </div>
            </Section>
          )}

          {/* ─── REFERRAL ─── */}
          {referralUrl && (
            <Section style={{ padding: "0 40px 28px" }}>
              <div style={{ background: "linear-gradient(150deg, #FFFBEB 0%, #FEF3C7 100%)", borderRadius: "22px", padding: "26px 28px", border: "1px solid #FDE68A" }}>
                <div style={{ marginBottom: "14px" }}>
                  <span style={{ display: "inline-block", background: "#F59E0B", color: "#FFFFFF", borderRadius: "100px", padding: "4px 12px", fontSize: "10px", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    🤝 Parrainage
                  </span>
                </div>
                <p style={{ fontSize: "18px", fontWeight: 800, color: "#3B1C00", margin: "0 0 8px", letterSpacing: "-0.01em" }}>
                  Parrainez une amie
                </p>
                <p style={{ fontSize: "13px", color: "#92400E", margin: "0 0 20px", lineHeight: "21px" }}>
                  {referralRewardDescription ?? "Partagez votre lien et profitez toutes les deux d'une récompense !"}
                </p>
                <Link
                  href={referralUrl}
                  style={{ display: "inline-block", background: "#F59E0B", color: "#FFFFFF", borderRadius: "14px", padding: "13px 28px", fontSize: "14px", fontWeight: 800, textDecoration: "none", letterSpacing: "-0.01em" }}
                >
                  Partager mon lien →
                </Link>
              </div>
            </Section>
          )}

          {/* ─── FOOTER ─── */}
          <Section style={{ padding: "20px 40px 28px", borderTop: "1px solid #EDF2EE" }}>
            <Text style={{ fontSize: "11px", color: "#A8B8AA", margin: 0, lineHeight: "18px" }}>
              Vous recevez cet email car vous êtes cliente de {shopName}.
            </Text>
            {unsubscribeUrl && (
              <Text style={{ fontSize: "10px", color: "#C4CFC5", margin: "8px 0 0" }}>
                <Link href={unsubscribeUrl} style={{ color: "#C4CFC5", textDecoration: "underline" }}>
                  Ne plus recevoir de communications
                </Link>
              </Text>
            )}
          </Section>

        </Container>
      </Body>
    </Html>
  );
}
