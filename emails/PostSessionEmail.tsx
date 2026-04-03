import {
  Body, Column, Container, Head, Html,
  Img, Link, Preview, Row, Section, Text,
} from "@react-email/components";
import { absoluteUrl } from "./utils";

interface PostSessionEmailProps {
  firstName: string;
  shopName: string;
  petName?: string | null;
  sessionPhotoUrl?: string | null;
  sessionPhotoBeforeUrl?: string | null;
  recommendedProducts?: Array<{ name: string; photoUrl?: string | null; description?: string | null }>;
  soldProducts?: Array<{ name: string; photoUrl?: string | null }>;
  customSubject?: string | null;
  customMessage?: string | null;
  referralUrl?: string | null;
  referralRewardDescription?: string | null;
  unsubscribeUrl?: string | null;
  pointsEarned?: number | null;
  pointsBalance?: number | null;
  loyaltyRewards?: Array<{ name: string; pointsCost: number }> | null;
  rebookingUrl?: string | null;
  rebookingPhone?: string | null;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
  headerBannerUrl?: string | null;
}

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function PostSessionEmail({
  firstName,
  shopName,
  petName,
  sessionPhotoUrl,
  sessionPhotoBeforeUrl,
  recommendedProducts = [],
  soldProducts = [],
  customMessage,
  referralUrl,
  referralRewardDescription,
  unsubscribeUrl,
  pointsEarned,
  pointsBalance,
  loyaltyRewards,
  rebookingUrl,
  rebookingPhone,
  headerBgColor,
  headerLogoUrl,
  headerBannerUrl,
}: PostSessionEmailProps) {
  const petLabel  = petName ?? "votre compagnon";
  const accent    = headerBgColor || "#14532d";
  const balance   = typeof pointsBalance === "number" ? pointsBalance : 0;
  const rewards   = loyaltyRewards ?? [];
  const banner    = absoluteUrl(headerBannerUrl);
  const logo      = absoluteUrl(headerLogoUrl);
  const photoAfter  = absoluteUrl(sessionPhotoUrl);
  const photoBefore = absoluteUrl(sessionPhotoBeforeUrl);
  const hasBefore = !!photoBefore;
  const hasAfter  = !!photoAfter;
  const hasBoth   = hasBefore && hasAfter;

  const bodyText = customMessage
    ? customMessage
        .replace(/\{firstName\}/g, firstName ?? "")
        .replace(/\{petName\}/g, petLabel)
        .replace(/\{shopName\}/g, shopName)
        .replace(/\{recommendations\}/g, recommendedProducts.map((p) => p.name).join(", "))
    : `Merci pour votre visite chez ${shopName} ! Nous espérons que ${petLabel} a apprécié sa séance.`;

  return (
    <Html lang="fr" dir="ltr">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>🐾 Compte-rendu de la séance de {petLabel} chez {shopName}</Preview>

      <Body style={{ backgroundColor: "#F2F2F7", fontFamily: FONT, margin: 0, padding: "32px 16px" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>
          <Section style={{ backgroundColor: "#FFFFFF", borderRadius: "20px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

            {/* ── HEADER ── */}
            {banner ? (
              <>
                <Row style={{ margin: 0 }}>
                  <Column style={{ padding: 0, lineHeight: 0 }}>
                    <Img
                      src={banner!}
                      alt={shopName}
                      width="600"
                      style={{ display: "block", width: "100%", height: "auto" }}
                    />
                  </Column>
                </Row>
                <Row style={{ backgroundColor: accent }}>
                  <Column style={{ padding: "13px 32px" }}>
                    <Text style={{ color: "#FFFFFF", fontSize: "15px", fontWeight: "700", margin: 0 }}>
                      🐾 Compte-rendu de séance
                    </Text>
                  </Column>
                </Row>
              </>
            ) : (
              <Row style={{ backgroundColor: accent }}>
                <Column style={{ padding: logo ? "24px 32px 20px" : "28px 32px" }}>
                  {logo && (
                    <Img
                      src={logo}
                      alt={shopName}
                      width="160"
                      style={{ display: "block", maxHeight: "48px", objectFit: "contain", marginBottom: "14px" }}
                    />
                  )}
                  <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: "10px", fontWeight: "700", letterSpacing: "0.12em", textTransform: "uppercase", margin: "0 0 8px" }}>
                    Compte-rendu · {shopName}
                  </Text>
                  <Text style={{ color: "#FFFFFF", fontSize: "26px", fontWeight: "900", margin: "0 0 4px", letterSpacing: "-0.03em", lineHeight: "1.1" }}>
                    Séance terminée !
                  </Text>
                  <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: "13px", margin: 0 }}>
                    {petLabel} est prêt(e) — compte-rendu ci-dessous
                  </Text>
                </Column>
              </Row>
            )}

            {/* ── GREETING + MESSAGE ── */}
            <Row>
              <Column style={{ padding: "32px 32px 0" }}>
                {/* Only show greeting h2 when no customMessage — avoids double "Bonjour X" */}
                {!customMessage && (
                  <Text style={{ fontSize: "19px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 12px", letterSpacing: "-0.01em" }}>
                    Bonjour {firstName} !
                  </Text>
                )}
                <Text style={{ fontSize: "15px", color: "#3C3C43", lineHeight: "26px", margin: 0 }}>
                  {bodyText}
                </Text>
              </Column>
            </Row>

            {/* ── PHOTOS AVANT / APRÈS ── */}
            {(hasBefore || hasAfter) && (
              <Row>
                <Column style={{ padding: "24px 32px 0" }}>
                  {hasBoth ? (
                    /* Side-by-side avant / après */
                    <Section>
                      <Row>
                        <Column style={{ paddingRight: "6px", width: "50%" }}>
                          <Img
                            src={photoBefore!}
                            alt={`${petLabel} avant`}
                            width="268"
                            style={{ display: "block", width: "100%", borderRadius: "12px", objectFit: "cover" }}
                          />
                          <Text style={{ fontSize: "11px", fontWeight: "700", color: "#8E8E93", textAlign: "center", margin: "6px 0 0", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                            Avant
                          </Text>
                        </Column>
                        <Column style={{ paddingLeft: "6px", width: "50%" }}>
                          <Img
                            src={photoAfter!}
                            alt={`${petLabel} après`}
                            width="268"
                            style={{ display: "block", width: "100%", borderRadius: "12px", objectFit: "cover" }}
                          />
                          <Text style={{ fontSize: "11px", fontWeight: "700", color: "#22C55E", textAlign: "center", margin: "6px 0 0", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                            Après ✨
                          </Text>
                        </Column>
                      </Row>
                    </Section>
                  ) : hasAfter ? (
                    <Img
                      src={photoAfter!}
                      alt={`${petLabel}`}
                      width="536"
                      style={{ display: "block", width: "100%", borderRadius: "14px", objectFit: "cover" }}
                    />
                  ) : (
                    <>
                      <Img
                        src={photoBefore!}
                        alt={`${petLabel}`}
                        width="536"
                        style={{ display: "block", width: "100%", borderRadius: "14px", objectFit: "cover" }}
                      />
                      <Text style={{ fontSize: "11px", fontWeight: "700", color: "#8E8E93", textAlign: "center", margin: "6px 0 0", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                        Avant
                      </Text>
                    </>
                  )}
                </Column>
              </Row>
            )}

            {/* ── SOLD PRODUCTS (confirmation) ── */}
            {soldProducts.length > 0 && (
              <Row>
                <Column style={{ padding: "28px 32px 0" }}>
                  <Text style={{ fontSize: "11px", fontWeight: "700", color: "#22C55E", textTransform: "uppercase", letterSpacing: "0.10em", margin: "0 0 12px" }}>
                    ✓ Vos achats du jour
                  </Text>
                  {soldProducts.map((product, i) => (
                    <Section key={i} style={{ backgroundColor: "#F0FDF4", borderRadius: "12px", border: "1px solid #BBF7D0", marginBottom: "8px" }}>
                      <Row>
                        {absoluteUrl(product.photoUrl) && (
                          <Column style={{ width: "72px", paddingLeft: "16px", verticalAlign: "middle" }}>
                            <Img
                              src={absoluteUrl(product.photoUrl)!}
                              alt={product.name}
                              width="48"
                              height="48"
                              style={{ display: "block", borderRadius: "10px", objectFit: "cover", marginTop: "12px" }}
                            />
                          </Column>
                        )}
                        <Column style={{ padding: "14px 16px", verticalAlign: "middle" }}>
                          <Text style={{ fontSize: "14px", fontWeight: "700", color: "#1C1C1E", margin: 0, letterSpacing: "-0.01em" }}>
                            {product.name}
                          </Text>
                        </Column>
                      </Row>
                    </Section>
                  ))}
                </Column>
              </Row>
            )}

            {/* ── RECOMMENDED PRODUCTS (proposed but not sold) ── */}
            {recommendedProducts.length > 0 && (
              <Row>
                <Column style={{ padding: "28px 32px 0" }}>
                  <Text style={{ fontSize: "11px", fontWeight: "700", color: "#AEAEB2", textTransform: "uppercase", letterSpacing: "0.10em", margin: "0 0 12px" }}>
                    Recommandé pour {petLabel}
                  </Text>
                  {recommendedProducts.map((product, i) => (
                    <Section key={i} style={{ backgroundColor: "#F8F9FA", borderRadius: "12px", border: "1px solid #E5E5EA", marginBottom: "8px" }}>
                      <Row>
                        {absoluteUrl(product.photoUrl) && (
                          <Column style={{ width: "72px", paddingLeft: "16px", verticalAlign: "top" }}>
                            <Img
                              src={absoluteUrl(product.photoUrl)!}
                              alt={product.name}
                              width="56"
                              height="56"
                              style={{ display: "block", borderRadius: "10px", objectFit: "cover", marginTop: "16px" }}
                            />
                          </Column>
                        )}
                        <Column style={{ padding: "16px 16px 16px", verticalAlign: "top" }}>
                          <Text style={{ fontSize: "14px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 4px", letterSpacing: "-0.01em" }}>
                            {product.name}
                          </Text>
                          {product.description && (
                            <Text style={{ fontSize: "12px", color: "#8E8E93", margin: 0, lineHeight: "18px" }}>
                              {product.description}
                            </Text>
                          )}
                        </Column>
                      </Row>
                    </Section>
                  ))}
                  <Text style={{ fontSize: "12px", color: "#AEAEB2", margin: "4px 0 0" }}>
                    Disponibles en boutique chez {shopName}.
                  </Text>
                </Column>
              </Row>
            )}

            {/* ── LOYALTY POINTS — couleur boutique ── */}
            {pointsEarned != null && pointsBalance != null && (
              <Row>
                <Column style={{ padding: "28px 32px 0" }}>
                  <Section style={{ backgroundColor: accent, borderRadius: "16px", overflow: "hidden" }}>
                    <Row>
                      <Column style={{ padding: "24px 24px 6px" }}>
                        <Text style={{ fontSize: "10px", fontWeight: "700", color: "rgba(255,255,255,0.55)", textTransform: "uppercase", letterSpacing: "0.10em", margin: "0 0 16px" }}>
                          ★ Programme fidélité
                        </Text>
                      </Column>
                    </Row>
                    <Row>
                      <Column style={{ padding: "0 24px", verticalAlign: "bottom", width: "60%" }}>
                        <Text style={{ fontSize: "52px", fontWeight: "900", color: "#FFFFFF", margin: "0", letterSpacing: "-0.04em", lineHeight: "1" }}>
                          +{pointsEarned}
                        </Text>
                        <Text style={{ fontSize: "12px", color: "rgba(255,255,255,0.50)", margin: "4px 0 0" }}>
                          points gagnés aujourd'hui
                        </Text>
                      </Column>
                      <Column style={{ padding: "0 24px 0 0", verticalAlign: "middle", textAlign: "right" as const }}>
                        <Section style={{ backgroundColor: "rgba(255,255,255,0.10)", borderRadius: "12px" }}>
                          <Row>
                            <Column style={{ padding: "10px 16px", textAlign: "center" as const }}>
                              <Text style={{ fontSize: "10px", color: "rgba(255,255,255,0.55)", fontWeight: "700", margin: "0 0 2px", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                                Solde
                              </Text>
                              <Text style={{ fontSize: "24px", fontWeight: "900", color: "#FFFFFF", margin: 0, letterSpacing: "-0.02em" }}>
                                {balance}
                              </Text>
                              <Text style={{ fontSize: "10px", color: "rgba(255,255,255,0.40)", margin: "1px 0 0", fontWeight: "600" }}>
                                pts
                              </Text>
                            </Column>
                          </Row>
                        </Section>
                      </Column>
                    </Row>

                    {rewards.length > 0 && (
                      <>
                        <Row>
                          <Column style={{ padding: "18px 24px 0" }}>
                            <Section style={{ backgroundColor: "rgba(255,255,255,0.08)", borderRadius: "1px", height: "1px" }}>
                              <Row><Column style={{ height: "1px" }} /></Row>
                            </Section>
                          </Column>
                        </Row>
                        {rewards.map((r, i) => {
                          const unlocked     = balance >= r.pointsCost;
                          const remaining    = r.pointsCost - balance;
                          const progressPct  = Math.min(100, Math.round((balance / r.pointsCost) * 100));
                          const emojiMatch   = r.name.match(/^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)/u);
                          const emoji        = emojiMatch ? emojiMatch[1] : "🎁";
                          const label        = emojiMatch ? r.name.slice(emojiMatch[0].length).trim() : r.name;
                          const isLast       = i === rewards.length - 1;
                          return (
                            <Row key={i}>
                              <Column style={{ padding: `12px 24px ${isLast ? "24px" : "4px"}` }}>
                                <Section style={{
                                  backgroundColor: unlocked ? "rgba(34,197,94,0.12)" : "rgba(255,255,255,0.06)",
                                  borderRadius: "12px",
                                  border: `1px solid ${unlocked ? "rgba(34,197,94,0.25)" : "rgba(255,255,255,0.08)"}`,
                                }}>
                                  <Row>
                                    <Column style={{ width: "52px", padding: "12px 0 12px 12px", verticalAlign: "middle" }}>
                                      <Text style={{
                                        fontSize: "22px", margin: 0, textAlign: "center" as const,
                                        backgroundColor: unlocked ? "rgba(34,197,94,0.18)" : "rgba(255,255,255,0.08)",
                                        borderRadius: "10px", padding: "6px",
                                      }}>
                                        {emoji}
                                      </Text>
                                    </Column>
                                    <Column style={{ padding: "12px 8px", verticalAlign: "middle" }}>
                                      <Text style={{ fontSize: "13px", fontWeight: "700", color: unlocked ? "#4ADE80" : "#FFFFFF", margin: "0 0 2px" }}>
                                        {label}
                                      </Text>
                                      <Text style={{ fontSize: "11px", color: "rgba(255,255,255,0.40)", margin: 0 }}>
                                        {r.pointsCost} points
                                      </Text>
                                      {!unlocked && (
                                        /* Progress bar using table cells */
                                        <Section style={{ marginTop: "6px" }}>
                                          <Row>
                                            <Column style={{ width: `${progressPct}%`, height: "3px", backgroundColor: "rgba(255,255,255,0.65)", borderRadius: "2px 0 0 2px" }} />
                                            <Column style={{ height: "3px", backgroundColor: "rgba(255,255,255,0.12)", borderRadius: "0 2px 2px 0" }} />
                                          </Row>
                                        </Section>
                                      )}
                                    </Column>
                                    <Column style={{ width: "56px", padding: "12px 12px 12px 0", verticalAlign: "middle", textAlign: "right" as const }}>
                                      {unlocked ? (
                                        <Text style={{
                                          fontSize: "18px", margin: 0, textAlign: "center" as const,
                                          backgroundColor: "#22C55E", borderRadius: "50%",
                                          width: "36px", height: "36px", lineHeight: "36px",
                                          display: "inline-block",
                                        }}>✓</Text>
                                      ) : (
                                        <>
                                          <Text style={{ fontSize: "10px", color: "rgba(255,255,255,0.35)", margin: "0 0 1px", textAlign: "right" as const }}>encore</Text>
                                          <Text style={{ fontSize: "14px", fontWeight: "900", color: "#FFFFFF", margin: 0, textAlign: "right" as const, letterSpacing: "-0.02em" }}>{remaining}</Text>
                                          <Text style={{ fontSize: "10px", color: "rgba(255,255,255,0.30)", margin: 0, textAlign: "right" as const }}>pts</Text>
                                        </>
                                      )}
                                    </Column>
                                  </Row>
                                </Section>
                              </Column>
                            </Row>
                          );
                        })}
                        <Row>
                          <Column style={{ padding: "0 24px 20px" }}>
                            <Text style={{ fontSize: "11px", color: "rgba(255,255,255,0.25)", margin: 0, lineHeight: "17px" }}>
                              Mentionnez vos points lors de votre prochaine visite chez {shopName}.
                            </Text>
                          </Column>
                        </Row>
                      </>
                    )}
                  </Section>
                </Column>
              </Row>
            )}

            {/* ── REFERRAL ── */}
            {referralUrl && (
              <Row>
                <Column style={{ padding: "28px 32px 0" }}>
                  <Section style={{ backgroundColor: "#FFFBEB", borderRadius: "16px", border: "1px solid #FDE68A" }}>
                    <Row>
                      <Column style={{ padding: "24px 24px 20px" }}>
                        <Text style={{ fontSize: "10px", fontWeight: "700", color: "#92400E", textTransform: "uppercase", letterSpacing: "0.10em", margin: "0 0 10px" }}>
                          🤝 Parrainage
                        </Text>
                        <Text style={{ fontSize: "17px", fontWeight: "800", color: "#3B1C00", margin: "0 0 6px", letterSpacing: "-0.01em" }}>
                          Parrainez une amie
                        </Text>
                        <Text style={{ fontSize: "13px", color: "#92400E", margin: "0 0 20px", lineHeight: "20px" }}>
                          {referralRewardDescription ?? "Partagez votre lien et profitez toutes les deux d'une récompense !"}
                        </Text>
                        <Link
                          href={referralUrl}
                          style={{ display: "block", textAlign: "center", backgroundColor: "#F59E0B", color: "#FFFFFF", borderRadius: "10px", padding: "13px 24px", fontSize: "14px", fontWeight: "700", textDecoration: "none" }}
                        >
                          Partager mon lien →
                        </Link>
                      </Column>
                    </Row>
                  </Section>
                </Column>
              </Row>
            )}

            {/* ── REBOOKING CTA — phone prioritaire, sinon URL ── */}
            {(rebookingPhone || rebookingUrl) && (
              <Row>
                <Column style={{ padding: "28px 32px 0" }}>
                  <Section style={{ backgroundColor: accent, borderRadius: "16px" }}>
                    <Row>
                      <Column style={{ padding: "24px 24px 20px", textAlign: "center" as const }}>
                        <Text style={{ fontSize: "17px", fontWeight: "800", color: "#FFFFFF", margin: "0 0 4px", letterSpacing: "-0.01em" }}>
                          Reprendre un rendez-vous
                        </Text>
                        <Text style={{ fontSize: "13px", color: "rgba(255,255,255,0.55)", margin: "0 0 18px" }}>
                          {rebookingPhone
                            ? `Appelez-nous pour réserver la prochaine séance de ${petLabel}`
                            : `La prochaine séance de ${petLabel} se réserve en 1 clic`}
                        </Text>
                        <Link
                          href={rebookingPhone ? `tel:${rebookingPhone.replace(/\s/g, "")}` : rebookingUrl!}
                          style={{ display: "inline-block", backgroundColor: "rgba(255,255,255,0.15)", color: "#FFFFFF", borderRadius: "10px", padding: "13px 32px", fontSize: "14px", fontWeight: "700", textDecoration: "none", border: "1px solid rgba(255,255,255,0.25)" }}
                        >
                          {rebookingPhone ? `📞 ${rebookingPhone}` : "Réserver →"}
                        </Link>
                      </Column>
                    </Row>
                  </Section>
                </Column>
              </Row>
            )}

            {/* ── FOOTER ── */}
            <Row style={{ borderTop: "1px solid #F2F2F7", marginTop: "28px" }}>
              <Column style={{ padding: "16px 32px 22px" }}>
                <Text style={{ fontSize: "11px", color: "#AEAEB2", margin: "0 0 6px", lineHeight: "17px" }}>
                  Vous recevez cet email car vous êtes cliente de {shopName}.
                </Text>
                {unsubscribeUrl && (
                  <Text style={{ fontSize: "10px", color: "#C7C7CC", margin: 0, lineHeight: "15px" }}>
                    <Link href={unsubscribeUrl} style={{ color: "#C7C7CC", textDecoration: "underline" }}>
                      Ne plus recevoir de communications
                    </Link>
                  </Text>
                )}
              </Column>
            </Row>

          </Section>
        </Container>
      </Body>
    </Html>
  );
}
