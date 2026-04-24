import React from "react";
import { Maily } from "@maily-to/render";
import { forceEmailLightMode } from "@/lib/campaigns/email-force-light";
import { Row, Column, Text, Heading, Button, Section, Link } from "@react-email/components";
import type { JSONContent } from "@tiptap/core";
import type { MailyVars } from "./maily-variables";
import { progressBarEmail } from "./maily-extensions/render-utils";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toAbs(url: string, base: string): string {
  if (!url || url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

function makeUrlsAbsolute(node: JSONContent, base: string): JSONContent {
  const out: JSONContent = { ...node };
  if (out.type === "image") {
    // Force height:auto pour préserver le ratio naturel de l'image
    out.attrs = { ...out.attrs, height: "auto", src: out.attrs?.src ? toAbs(out.attrs.src as string, base) : out.attrs?.src };
  } else if (out.type === "logo" && out.attrs?.src) {
    out.attrs = { ...out.attrs, src: toAbs(out.attrs.src as string, base) };
  }
  if (out.type === "editorialHero" && out.attrs?.bgImage) {
    out.attrs = { ...out.attrs, bgImage: toAbs(out.attrs.bgImage as string, base) };
  }
  if (out.type === "imageOverlay" && out.attrs?.imageSrc) {
    out.attrs = { ...out.attrs, imageSrc: toAbs(out.attrs.imageSrc as string, base) };
  }
  if (out.content) out.content = out.content.map(n => makeUrlsAbsolute(n, base));
  return out;
}

function fixUnsubscribeHref(node: JSONContent): JSONContent {
  const out: JSONContent = { ...node };
  if (out.marks) {
    out.marks = out.marks.map(mark => {
      if (
        mark.type === "link" &&
        (mark.attrs?.href == null || mark.attrs.href === "") &&
        typeof out.text === "string" &&
        /d[ée]sabonner|unsubscribe/i.test(out.text)
      ) {
        return { ...mark, attrs: { ...mark.attrs, href: "{unsubscribeUrl}" } };
      }
      return mark;
    });
  }
  if (out.content) out.content = out.content.map(fixUnsubscribeHref);
  return out;
}

// ─── MailyExtended — rendu des nodes custom ───────────────────────────────────

class MailyExtended extends Maily {

  /** Variables capturées pour interpolation dans les attrs des blocs custom. */
  private _vars = new Map<string, string>();

  setVariableValues(vals: Record<string, string>): void {
    Object.entries(vals).forEach(([k, v]) => this._vars.set(k, v));
    super.setVariableValues(vals);
  }

  /** Remplace {varName} par la valeur de la variable correspondante. */
  private v(text: string): string {
    return text.replace(/\{(\w+)\}/g, (_, key) => this._vars.get(key) ?? `{${key}}`);
  }

  bigTypography(node: JSONContent): React.ReactElement {
    const { text = "", bgColor = "#1C1C1E", textColor = "#FFFFFF", fontSize = 48 } = (node.attrs ?? {}) as Record<string, string | number>;
    return (
      <Row style={{ backgroundColor: String(bgColor) }}>
        <Column style={{ padding: "56px 40px", textAlign: "center" }}>
          <Text style={{ color: String(textColor), fontSize: Number(fontSize), fontWeight: 800, lineHeight: "1.1", margin: 0 }}>
            {this.v(String(text))}
          </Text>
        </Column>
      </Row>
    );
  }

  eventBanner(node: JSONContent): React.ReactElement {
    const { line1 = "", line2 = "", line3 = "", bgColor = "#1C1C1E", textColor = "#FFFFFF", accentColor = "#FBBF24" } = (node.attrs ?? {}) as Record<string, string>;
    return (
      <Row style={{ backgroundColor: bgColor }}>
        <Column style={{ padding: "48px 40px", textAlign: "center" }}>
          <Text style={{ color: accentColor, fontSize: 12, fontWeight: 700, letterSpacing: "4px", textTransform: "uppercase", margin: "0 0 12px 0" }}>
            {this.v(line1)}
          </Text>
          <Text style={{ color: textColor, fontSize: 36, fontWeight: 800, letterSpacing: "-1px", lineHeight: "1", margin: "0 0 16px 0" }}>
            {this.v(line2)}
          </Text>
          <Text style={{ color: textColor, fontSize: 18, fontWeight: 500, letterSpacing: "2px", margin: 0, opacity: 0.75 }}>
            {this.v(line3)}
          </Text>
        </Column>
      </Row>
    );
  }

  imageOverlay(node: JSONContent): React.ReactElement {
    const {
      imageSrc = "", title = "", subtitle = "",
      overlayColor = "rgba(0,0,0,0.5)", textColor = "#FFFFFF",
      align = "center", buttonText = "", buttonUrl = "#", ratio = "landscape", bgFit = "cover",
    } = (node.attrs ?? {}) as Record<string, string>;
    const textAlign = align as React.CSSProperties["textAlign"];
    const vTitle      = this.v(title);
    const vSubtitle   = this.v(subtitle);
    const vButtonText = this.v(buttonText);
    const vButtonUrl  = this.v(buttonUrl);
    const vPadding = ratio === "portrait" ? "270px" : ratio === "square" ? "200px" : "60px";
    const vImageSrc = imageSrc ? this.v(imageSrc) : "";

    if (bgFit === "contain" && vImageSrc) {
      // Mode "Ajuster" : image pleine largeur, texte en dessous — pas de background-image CSS, pas de VML nécessaire
      return (
        <Section style={{ backgroundColor: "#1C1C1E" }}>
          <Row>
            <Column style={{ padding: 0 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vImageSrc} alt="" width="600" style={{ display: "block", width: "100%", maxWidth: 600, height: "auto" }} />
            </Column>
          </Row>
          {(vTitle || vSubtitle) && (
            <Row>
              <Column style={{ padding: "32px 40px", textAlign, backgroundColor: overlayColor }}>
                {vTitle && (
                  <Heading as="h1" style={{ color: textColor, fontSize: 32, fontWeight: 800, lineHeight: "1.1", margin: "0 0 12px 0" }}>
                    {vTitle}
                  </Heading>
                )}
                {vSubtitle && (
                  <Text style={{ color: textColor, fontSize: 16, opacity: 0.85, margin: vButtonText ? "0 0 24px 0" : "0" }}>
                    {vSubtitle}
                  </Text>
                )}
                {vButtonText && (
                  <Button href={vButtonUrl} style={{ backgroundColor: "#FFFFFF", color: "#1C1C1E", borderRadius: "9999px", padding: "12px 32px", fontSize: 14, fontWeight: 600, textDecoration: "none" }}>
                    {vButtonText}
                  </Button>
                )}
              </Column>
            </Row>
          )}
        </Section>
      );
    }

    // Cover mode : background-image CSS pour Gmail/Yahoo/SFR/Orange + VML pour Outlook/Hotmail
    if (vImageSrc) {
      const titleHtml   = vTitle    ? `<h1 style="color:${textColor};font-size:36px;font-weight:800;line-height:1.1;margin:0 0 12px 0;font-family:Arial,sans-serif;">${vTitle}</h1>` : "";
      const subtitleHtml = vSubtitle ? `<p style="color:${textColor};font-size:18px;margin:${vButtonText ? "0 0 28px 0" : "0"};font-family:Arial,sans-serif;">${vSubtitle}</p>` : "";
      const buttonHtml  = vButtonText ? `<table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 auto;"><tr><td style="background-color:#FFFFFF;padding:14px 40px;"><a href="${vButtonUrl}" style="color:#1C1C1E;font-family:Arial,sans-serif;font-size:14px;font-weight:600;text-decoration:none;">${vButtonText}</a></td></tr></table>` : "";
      const innerHtml = `<!--[if gte mso 9]><v:rect xmlns:v="urn:schemas-microsoft-com:vml" style="width:600px;" strokecolor="none" fillcolor="#1C1C1E"><v:fill type="frame" src="${vImageSrc}" color="#1C1C1E"/><v:textbox inset="0,0,0,0" style="mso-fit-shape-to-text:true;"><![endif]--><div style="background-image:url(${vImageSrc});background-size:cover;background-position:center;background-color:#1C1C1E;"><div style="background:${overlayColor};padding:${vPadding} 40px;text-align:${align};">${titleHtml}${subtitleHtml}${buttonHtml}</div></div><!--[if gte mso 9]></v:textbox></v:rect><![endif]-->`;
      return (
        <table cellPadding={0} cellSpacing={0} role="presentation" width="100%">
          <tbody><tr>
            <td {...{ bgcolor: "#1C1C1E" } as any} style={{ backgroundColor: "#1C1C1E", padding: 0 }} dangerouslySetInnerHTML={{ __html: innerHtml }} />
          </tr></tbody>
        </table>
      );
    }

    // Pas d'image — rendu React normal, pas de background-image
    return (
      <Section style={{ backgroundColor: "#1C1C1E" }}>
        <Row>
          <Column style={{ padding: `${vPadding} 40px`, textAlign, backgroundColor: overlayColor }}>
            {vTitle && (
              <Heading as="h1" style={{ color: textColor, fontSize: 36, fontWeight: 800, lineHeight: "1.1", margin: "0 0 12px 0" }}>
                {vTitle}
              </Heading>
            )}
            {vSubtitle && (
              <Text style={{ color: textColor, fontSize: 18, opacity: 0.85, margin: vButtonText ? "0 0 28px 0" : "0" }}>
                {vSubtitle}
              </Text>
            )}
            {vButtonText && (
              <Button href={vButtonUrl} style={{ backgroundColor: "#FFFFFF", color: "#1C1C1E", borderRadius: "9999px", padding: "12px 32px", fontSize: 14, fontWeight: 600, textDecoration: "none" }}>
                {vButtonText}
              </Button>
            )}
          </Column>
        </Row>
      </Section>
    );
  }

  loyaltyCard(node: JSONContent): React.ReactElement {
    const {
      tierName = "Bronze", tierColor = "#78350F", accentColor = "#FCD34D",
      showProgress = true, pointsNext = 30,
    } = (node.attrs ?? {}) as Record<string, string | number | boolean>;
    const ptsNext = Number(pointsNext);
    return (
      <Row style={{ backgroundColor: String(tierColor), borderRadius: 16 }}>
        <Column style={{ padding: "28px 28px" }}>
          {/* Header */}
          <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ marginBottom: 20 }}>
            <tbody><tr>
              <td>
                <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 11, fontWeight: 600, letterSpacing: "2px", textTransform: "uppercase", margin: "0 0 4px 0" }}>
                  Programme Fidélité
                </Text>
                <Text style={{ color: String(accentColor), fontSize: 14, fontWeight: 700, margin: 0 }}>
                  {this.v(String(tierName))}
                </Text>
              </td>
              <td style={{ textAlign: "right", verticalAlign: "top" }}>
                <span style={{ backgroundColor: String(accentColor), color: String(tierColor), borderRadius: "9999px", padding: "4px 12px", fontSize: 11, fontWeight: 700, letterSpacing: "1px" }}>
                  {this.v(String(tierName)).toUpperCase()}
                </span>
              </td>
            </tr></tbody>
          </table>
          {/* Points */}
          <Text style={{ color: "#FFFFFF", fontSize: 42, fontWeight: 800, lineHeight: "1", margin: "0 0 4px 0" }}>
            {this._vars.get("points") ?? "?"} <span style={{ fontSize: 18, fontWeight: 500, opacity: 0.7 }}>pts</span>
          </Text>
          <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: 13, margin: "0 0 16px 0" }}>
            Votre solde fidélité
          </Text>
          {/* Barre */}
          {showProgress && (
            <>
              {progressBarEmail(70, 100, String(accentColor), "rgba(255,255,255,0.15)")}
              <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 11, margin: "8px 0 0 0" }}>
                Plus que {ptsNext} pts pour votre prochaine récompense
              </Text>
            </>
          )}
        </Column>
      </Row>
    );
  }

  ownerNote(node: JSONContent): React.ReactElement {
    const {
      message = "", ownerName = "", ownerRole = "",
      accentColor = "#5865F2", bgColor = "#F9F9FB",
    } = (node.attrs ?? {}) as Record<string, string>;
    const lines = this.v(message).split("\n");
    return (
      <Row style={{ backgroundColor: bgColor, borderLeft: `4px solid ${accentColor}` }}>
        <Column style={{ padding: "28px 32px" }}>
          <Text style={{ color: accentColor, fontSize: 48, lineHeight: "0.6", fontFamily: "Georgia, serif", margin: "0 0 16px 0", opacity: 0.6 }}>"</Text>
          <Text style={{ color: "#1C1C1E", fontSize: 16, lineHeight: "1.7", fontStyle: "italic", fontFamily: "Georgia, serif", margin: "0 0 20px 0" }}>
            {lines.map((line, i) => (
              <React.Fragment key={i}>{line}{i < lines.length - 1 && <br />}</React.Fragment>
            ))}
          </Text>
          <table cellPadding={0} cellSpacing={0} role="presentation">
            <tbody><tr>
              <td style={{ width: 40, height: 40, minWidth: 40, borderRadius: "50%", backgroundColor: accentColor, textAlign: "center", verticalAlign: "middle", padding: 0 }}>
                <span style={{ color: "#fff", fontWeight: 700, fontSize: 16, lineHeight: "40px", display: "block" } as React.CSSProperties}>
                  {ownerName ? this.v(ownerName)[0].toUpperCase() : "?"}
                </span>
              </td>
              <td style={{ width: 12 }} />
              <td>
                <Text style={{ fontWeight: 700, fontSize: 14, color: "#1C1C1E", margin: 0 }}>{this.v(ownerName)}</Text>
                <Text style={{ fontSize: 12, color: "#8E8E93", margin: 0 }}>{this.v(ownerRole)}</Text>
              </td>
            </tr></tbody>
          </table>
        </Column>
      </Row>
    );
  }

  rewardUnlocked(node: JSONContent): React.ReactElement {
    const {
      icon = "🎁", headline = "", subline = "",
      bgColor = "#FFFBEB", accentColor = "#D97706",
      buttonText = "Je viens le récupérer", buttonUrl = "#",
    } = (node.attrs ?? {}) as Record<string, string>;
    return (
      <Row style={{ backgroundColor: bgColor }}>
        <Column style={{ padding: "40px 32px", textAlign: "center" }}>
          <Text style={{ fontSize: 48, margin: "0 0 8px 0", textAlign: "center" }}>{icon}</Text>
          <Text style={{ color: "#8E8E93", fontSize: 11, fontWeight: 700, letterSpacing: "3px", textTransform: "uppercase", margin: "0 0 12px 0" }}>
            Vous avez débloqué
          </Text>
          <Heading as="h2" style={{ color: "#1C1C1E", fontSize: 28, fontWeight: 800, lineHeight: "1.2", margin: "0 0 8px 0" }}>
            {this.v(headline)}
          </Heading>
          {subline && (
            <Text style={{ color: "#8E8E93", fontSize: 14, margin: "0 0 28px 0" }}>{this.v(subline)}</Text>
          )}
          <Button
            href={this.v(buttonUrl)}
            style={{ backgroundColor: accentColor, color: "#FFFFFF", borderRadius: "9999px", padding: "14px 40px", fontSize: 14, fontWeight: 600, textDecoration: "none" }}
          >
            {this.v(buttonText)}
          </Button>
        </Column>
      </Row>
    );
  }

  exclusiveInvite(node: JSONContent): React.ReactElement {
    const {
      eventTitle = "", eventDescription = "", eventDate = "",
      eventTime = "", location = "",
      bgColor = "#FFFFFF", accentColor = "#1C1C1E", textColor = "#1C1C1E",
      buttonUrl = "#",
    } = (node.attrs ?? {}) as Record<string, string>;
    return (
      <Row style={{ backgroundColor: bgColor }}>
        <Column>
          {/* Bande accent */}
          <div style={{ backgroundColor: accentColor, height: 6 }} />
          <div style={{ padding: "40px 36px", textAlign: "center" }}>
            <Text style={{ display: "inline-block", border: `1px solid ${accentColor}`, color: accentColor, borderRadius: "9999px", padding: "4px 16px", fontSize: 11, fontWeight: 700, letterSpacing: "3px", textTransform: "uppercase", margin: "0 0 28px 0" }}>
              Invitation privée
            </Text>
            <Heading as="h2" style={{ color: textColor, fontSize: 30, fontWeight: 800, letterSpacing: "-0.5px", margin: "0 0 8px 0" }}>
              {this.v(eventTitle)}
            </Heading>
            {eventDescription && (
              <Text style={{ color: "#8E8E93", fontSize: 15, margin: "0 0 32px 0" }}>{this.v(eventDescription)}</Text>
            )}
            <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ marginBottom: 32 }}>
              <tbody><tr>
                {[["📅", this.v(eventDate)], ["🕕", this.v(eventTime)], ["📍", this.v(location)]].filter(([, v]) => v).map(([emoji, val], i) => (
                  <td key={i} style={{ textAlign: "center", padding: "0 12px" }}>
                    <Text style={{ fontSize: 20, margin: "0 0 4px 0" }}>{emoji}</Text>
                    <Text style={{ fontSize: 13, fontWeight: 700, color: textColor, margin: 0 }}>{val}</Text>
                  </td>
                ))}
              </tr></tbody>
            </table>
            <Button
              href={buttonUrl}
              style={{ backgroundColor: accentColor, color: "#FFFFFF", borderRadius: "9999px", padding: "14px 40px", fontSize: 14, fontWeight: 600, textDecoration: "none" }}
            >
              Je réserve ma place
            </Button>
            <Text style={{ fontSize: 12, color: "#AEAEB2", margin: "16px 0 0 0" }}>
              Places limitées · Réservé à nos client(e)s fidèles
            </Text>
          </div>
        </Column>
      </Row>
    );
  }

  editorialHero(node: JSONContent): React.ReactElement {
    const {
      overline = "", headline = "", subline = "",
      bgColor = "#0A0A0A", bgImage = "", textColor = "#FFFFFF", align = "left",
    } = (node.attrs ?? {}) as Record<string, string>;
    const textAlign = align as React.CSSProperties["textAlign"];
    const bg = bgColor || "#0A0A0A";

    // Avec image : background-image CSS pour Gmail/Yahoo/SFR/Orange + VML pour Outlook/Hotmail
    if (bgImage) {
      const vImg = this.v(bgImage);
      const overlineHtml = overline ? `<p style="color:${textColor};font-size:11px;font-weight:700;letter-spacing:4px;text-transform:uppercase;margin:0 0 16px 0;font-family:Arial,sans-serif;">${this.v(overline)}</p>` : "";
      const headlineHtml = `<h1 style="color:${textColor};font-size:44px;font-weight:800;line-height:1.1;margin:${subline ? "0 0 20px 0" : "0"};font-family:Arial,sans-serif;">${this.v(headline)}</h1>`;
      const sublineHtml  = subline ? `<p style="color:${textColor};font-size:18px;margin:0;font-family:Arial,sans-serif;">${this.v(subline)}</p>` : "";
      const innerHtml = `<!--[if gte mso 9]><v:rect xmlns:v="urn:schemas-microsoft-com:vml" style="width:600px;" strokecolor="none" fillcolor="${bg}"><v:fill type="frame" src="${vImg}" color="${bg}"/><v:textbox inset="0,0,0,0" style="mso-fit-shape-to-text:true;"><![endif]--><div style="background:url('${vImg}') center/cover no-repeat ${bg};padding:0;"><div style="background:rgba(0,0,0,0.42);padding:72px 48px 80px;text-align:${align};">${overlineHtml}${headlineHtml}${sublineHtml}</div></div><!--[if gte mso 9]></v:textbox></v:rect><![endif]-->`;
      return (
        <table cellPadding={0} cellSpacing={0} role="presentation" width="100%">
          <tbody><tr>
            <td {...{ bgcolor: bg } as any} style={{ backgroundColor: bg, padding: 0 }} dangerouslySetInnerHTML={{ __html: innerHtml }} />
          </tr></tbody>
        </table>
      );
    }

    // Sans image — rendu React normal, aucun background-image
    return (
      <Section>
        <Row>
          <Column style={{ backgroundColor: bg, padding: "72px 48px 80px", textAlign }}>
            {overline && (
              <Text style={{ color: textColor, opacity: 0.55, fontSize: 11, fontWeight: 700, letterSpacing: "4px", textTransform: "uppercase", margin: "0 0 16px 0" }}>
                {this.v(overline)}
              </Text>
            )}
            <Heading as="h1" style={{ color: textColor, fontSize: 44, fontWeight: 800, lineHeight: "1.1", margin: subline ? "0 0 20px 0" : "0" }}>
              {this.v(headline)}
            </Heading>
            {subline && (
              <Text style={{ color: textColor, fontSize: 18, opacity: 0.7, margin: 0 }}>{this.v(subline)}</Text>
            )}
          </Column>
        </Row>
      </Section>
    );
  }

  milestoneTrail(node: JSONContent): React.ReactElement {
    const {
      accentColor = "#5865F2",
      bgColor = "#FFFFFF",
      showPointsCallout,
    } = (node.attrs ?? {}) as Record<string, string | boolean>;
    const showCallout = showPointsCallout === true || showPointsCallout === "true";
    let steps: Array<{ label: string; done: boolean }> = [];
    try { steps = JSON.parse(String(node.attrs?.steps ?? "[]")); } catch { steps = []; }

    return (
      <Row>
        {/* bgcolor attribut HTML = immunisé aux overrides dark mode iOS Mail et au moteur Word d'Outlook */}
        <Column {...{ bgcolor: bgColor } as any} style={{ backgroundColor: bgColor as string, padding: "32px 28px" }}>
          {steps.map((step, i) => {
            const isLast = i === steps.length - 1;
            const isCurrent = !step.done && (i === 0 || steps[i - 1].done);
            const circleBg    = step.done ? accentColor as string : isCurrent ? "#FFFFFF" : "#F2F2F7";
            const circleBorder = isCurrent ? `3px solid ${accentColor}` : step.done ? "none" : "2px solid #E5E5EA";
            const circleColor  = step.done ? "#ffffff" : isCurrent ? accentColor as string : "#AEAEB2";
            const lineColor    = step.done ? accentColor as string : "#E5E5EA";
            return (
              <table key={i} width="100%" cellPadding={0} cellSpacing={0} role="presentation">
                <tbody><tr>
                  <td width="28" style={{ width: 28, verticalAlign: "top", paddingRight: 16 }}>
                    {/* Cercle : <td> avec bgcolor pour Outlook + dark mode iOS Mail */}
                    <table cellPadding={0} cellSpacing={0} role="presentation">
                      <tbody><tr>
                        <td
                          width="28" height="28"
                          {...{ bgcolor: circleBg } as any}
                          style={{ width: 28, height: 28, backgroundColor: circleBg, borderRadius: "50%", border: circleBorder, textAlign: "center", verticalAlign: "middle", fontSize: 12, fontWeight: 700, color: circleColor, fontFamily: "Arial,sans-serif", lineHeight: "28px" }}
                        >
                          {step.done ? "✓" : i + 1}
                        </td>
                      </tr></tbody>
                    </table>
                    {/* Trait de connexion : <td> avec bgcolor */}
                    {!isLast && (
                      <table cellPadding={0} cellSpacing={0} role="presentation" style={{ margin: "2px auto 0" }}>
                        <tbody><tr>
                          <td width="2" height="28" {...{ bgcolor: lineColor } as any} style={{ width: 2, height: 28, backgroundColor: lineColor, fontSize: 0, lineHeight: "0" }}>&nbsp;</td>
                        </tr></tbody>
                      </table>
                    )}
                  </td>
                  <td style={{ paddingBottom: isLast ? 0 : 28, paddingTop: 4 }}>
                    <Text style={{ fontSize: 14, fontWeight: isCurrent ? 700 : 500, color: step.done ? "#48484A" : isCurrent ? "#1C1C1E" : "#AEAEB2", margin: 0 }}>
                      {this.v(step.label)}
                    </Text>
                  </td>
                </tr></tbody>
              </table>
            );
          })}

          {/* Bandeau "points manquants" dynamique */}
          {showCallout && (
            <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ marginTop: 20 }}>
              <tbody><tr>
                <td {...{ bgcolor: bgColor } as any} style={{ backgroundColor: bgColor as string, border: `2px solid ${accentColor}`, borderRadius: 10, padding: "10px 16px", textAlign: "center" }}>
                  <Text style={{ fontSize: 13, fontWeight: 600, color: accentColor as string, margin: 0 }}>
                    ✦ Plus que <strong>{this.v("{pointsNext}")}</strong> point(s) pour votre prochaine récompense
                  </Text>
                </td>
              </tr></tbody>
            </table>
          )}
        </Column>
      </Row>
    );
  }
}

// ─── Export principal ─────────────────────────────────────────────────────────

export async function renderMailyTemplate(
  contentJson: JSONContent,
  vars: MailyVars,
  appUrl?: string
): Promise<string> {
  const patched = fixUnsubscribeHref(contentJson);
  const json = appUrl ? makeUrlsAbsolute(patched, appUrl.replace(/\/$/, "")) : patched;
  const maily = new MailyExtended(json);

  maily.setVariableValues({
    firstName:      vars.firstName      ?? "",
    shopName:       vars.shopName       ?? "",
    points:         vars.points         ?? "0",
    visitCount:     vars.visitCount     ?? "0",
    reward:         vars.reward         ?? "",
    storeAddress:   vars.storeAddress   ?? "",
    storePhone:     vars.storePhone     ?? "",
    storeHours:     vars.storeHours     ?? "",
    unsubscribeUrl:  vars.unsubscribeUrl  ?? "",
    optinToken:      vars.optinToken      ?? "",
    welcomeUrl:      vars.welcomeUrl      ?? "",
    birthdayReward:  vars.birthdayReward  ?? "",
    pointsNext:      vars.pointsNext      ?? "",
  });

  const raw = await maily.render();

  return forceEmailLightMode(raw)
    .replace(/\{unsubscribeUrl\}|%7BunsubscribeUrl%7D/g, vars.unsubscribeUrl ?? "")
    .replace(/\{optinToken\}|%7BoptinToken%7D/g,         vars.optinToken     ?? "")
    .replace(/\{welcomeUrl\}|%7BwelcomeUrl%7D/g,         vars.welcomeUrl     ?? "");
}
