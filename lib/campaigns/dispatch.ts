import { Resend } from "resend";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { sendPushNotification, type WebPushSubscription } from "@/lib/push";
import { sendAppleWalletPush } from "@/lib/wallet/apple-push";
import { signOptinToken, getAppUrl } from "@/lib/utils";
import type { CustomCondition, CustomSegmentDef } from "@/app/(admin)/segments/segment-definitions";
import { renderMailyTemplate } from "@/lib/campaigns/maily-render";
import { forceEmailLightMode } from "@/lib/campaigns/email-force-light";
import type { JSONContent } from "@tiptap/core";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Block {
  type: "title" | "text" | "image" | "cta" | "spacer" | "reward_badge" | "smart_cta" | "separator" | "social_links" | "discount_code" | "columns" | "hero" | "product_grid" | "store_info";
  id: string;
  [key: string]: unknown;
}

interface CustomerRow {
  id: string;
  email: string;
  first_name: string | null;
  visit_count: number;
  points_balance: number | null;
}

interface SegmentCondition {
  type: "rfm" | "tag" | "product";
  value: string;
}

// ─── Resend ───────────────────────────────────────────────────────────────────

function getResend() {
  return new Resend(process.env.RESEND_API_KEY ?? "");
}

function buildFrom(shopName: string): string {
  const email = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
  const name = shopName.trim().replace(/"/g, "'");
  return name ? `"${name}" <${email}>` : email;
}

// ─── Variable injection ───────────────────────────────────────────────────────

function injectVars(text: string, vars: Record<string, string>): string {
  return text
    .replace(/\{firstName\}/g,    vars.firstName    ?? "")
    .replace(/\{shopName\}/g,     vars.shopName     ?? "")
    .replace(/\{points\}/g,       vars.points       ?? "0")
    .replace(/\{visitCount\}/g,   vars.visitCount   ?? "0")
    .replace(/\{reward\}/g,       vars.reward       ?? "")
    .replace(/\{storeAddress\}/g, vars.storeAddress ?? "")
    .replace(/\{storePhone\}/g,   vars.storePhone   ?? "")
    .replace(/\{storeHours\}/g,   vars.storeHours   ?? "")
    .replace(/\{storeMapUrl\}/g,  vars.storeMapUrl  ?? "");
}

/** Build rgba string from color + opacity (0-100). Falls back to color as-is if opacity not set. */
function resolveOverlay(color: string, opacity?: number): string {
  if (opacity === undefined) return color ?? "rgba(255,255,255,0.1)";
  const hex = (color ?? "#ffffff").replace("#", "");
  const r = parseInt(hex.slice(0, 2) || "ff", 16);
  const g = parseInt(hex.slice(2, 4) || "ff", 16);
  const b = parseInt(hex.slice(4, 6) || "ff", 16);
  return `rgba(${r},${g},${b},${(opacity / 100).toFixed(2)})`;
}

// ─── Block → HTML ─────────────────────────────────────────────────────────────

function absoluteUrl(url: string, appUrl: string): string {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${appUrl}${url.startsWith("/") ? "" : "/"}${url}`;
}

function blockToHtml(block: Block, vars: Record<string, string>, appUrl: string): string {
  switch (block.type) {
    case "title": {
      const b = block as unknown as { level: "h1" | "h2"; text: string; align: string; color: string };
      const size = b.level === "h1" ? "22px" : "17px";
      return `<tr><td style="padding:0 24px 16px;font-family:Arial,sans-serif;font-size:${size};font-weight:700;color:${b.color ?? "#1c1c1e"};text-align:${b.align ?? "left"};">${injectVars(b.text ?? "", vars)}</td></tr>`;
    }
    case "text": {
      const b = block as unknown as { content: string };
      const html = injectVars(b.content ?? "", vars).replace(/\n/g, "<br/>");
      return `<tr><td style="padding:0 24px 16px;font-family:Arial,sans-serif;font-size:15px;color:#1c1c1e;line-height:1.6;">${html}</td></tr>`;
    }
    case "image": {
      const b = block as unknown as { url: string; alt: string; ratio?: "16/9" | "4/3" | "1/1"; zoom?: number; offsetX?: number; offsetY?: number };
      if (!b.url) return "";
      const ratioHeights: Record<string, number> = { "16/9": 338, "4/3": 450, "1/1": 600 };
      const ratio = b.ratio ?? "16/9";
      const height = ratioHeights[ratio] ?? 338;
      const zoom = b.zoom ?? 1;
      const ox = b.offsetX ?? 50;
      const oy = b.offsetY ?? 50;
      let src = absoluteUrl(b.url, appUrl);
      if (src.includes("/api/image/")) {
        const sep = src.includes("?") ? "&" : "?";
        src = `${src}${sep}ratio=${ratio.replace("/", ":")}&zoom=${zoom}&ox=${ox}&oy=${oy}`;
      }
      return `<tr><td style="padding:0 0 16px;line-height:0;font-size:0;"><img src="${src}" alt="${b.alt ?? ""}" width="600" height="${height}" style="display:block;width:100%;height:auto;border:0;" /></td></tr>`;
    }
    case "cta": {
      const b = block as unknown as { label: string; url: string; color: string; radius: number; align: string };
      const color = b.color ?? "#5865F2";
      return `<tr><td align="${b.align ?? "center"}" style="padding:0 24px 16px;"><table cellpadding="0" cellspacing="0" style="display:inline-table;"><tr><td style="background-color:${color};border-radius:${b.radius ?? 8}px;"><a href="${b.url ?? "#"}" style="display:inline-block;background-color:${color};color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;padding:14px 32px;border-radius:${b.radius ?? 8}px;-webkit-text-fill-color:#ffffff;">${b.label ?? "Voir l'offre"}</a></td></tr></table></td></tr>`;
    }
    case "smart_cta": {
      const b = block as unknown as { action: string; label: string; icon?: string; color: string; radius: number; align: string };
      const defaultLabels: Record<string, string> = {
        optin:        "Confirmer mon inscription",
        apple_wallet: "Ajouter à Apple Wallet",
        google_wallet:"Ajouter à Google Wallet",
        web_push:     "Activer les notifications",
      };
      const defaultColors: Record<string, string> = {
        optin: "#22C55E", apple_wallet: "#1C1C1E", google_wallet: "#4285F4", web_push: "#5865F2",
      };
      const defaultIcons: Record<string, string> = {
        optin: "✅", apple_wallet: "🍎", google_wallet: "🤖", web_push: "🔔",
      };
      const token = vars.optinToken ?? "";
      const urlMap: Record<string, string> = {
        optin:        `${appUrl}/api/customers/confirm?token=${token}`,
        apple_wallet: `${appUrl}/api/wallet/apple?token=${token}`,
        google_wallet:`${appUrl}/api/wallet/google?token=${token}`,
        web_push:     `${appUrl}/welcome?token=${token}`,
      };
      const label = b.label || defaultLabels[b.action] || "Cliquez ici";
      const color = b.color || defaultColors[b.action] || "#5865F2";
      const url   = urlMap[b.action] || "#";
      // icon: "" means explicitly hidden, undefined means use default
      const icon  = (b.icon === "" || b.icon === null) ? "" : (b.icon ?? defaultIcons[b.action] ?? "");
      const buttonText = icon ? `${icon} ${label}` : label;
      return `<tr><td align="${b.align ?? "center"}" style="padding:0 24px 16px;"><table cellpadding="0" cellspacing="0" style="display:inline-table;"><tr><td style="background-color:${color};border-radius:${b.radius ?? 8}px;"><a href="${url}" style="display:inline-block;background-color:${color};color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;padding:14px 32px;border-radius:${b.radius ?? 8}px;-webkit-text-fill-color:#ffffff;">${buttonText}</a></td></tr></table></td></tr>`;
    }
    case "spacer": {
      const b = block as unknown as { height: number };
      return `<tr><td style="height:${b.height ?? 16}px;line-height:${b.height ?? 16}px;font-size:1px;">&nbsp;</td></tr>`;
    }
    case "reward_badge": {
      const b = block as unknown as { text: string; bgColor: string; textColor: string };
      const html = injectVars(b.text ?? "✅ Récompense disponible", vars);
      return `<tr><td style="padding:0 24px 16px;"><table cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;"><tr><td style="background:${b.bgColor ?? "#F0FDF4"};border-radius:10px;padding:10px 14px;font-family:Arial,sans-serif;font-size:13px;font-weight:700;color:${b.textColor ?? "#15803D"};">${html}</td></tr></table></td></tr>`;
    }
    case "separator": {
      const b = block as unknown as { color: string; thickness: number; margin: number; lineStyle: string };
      return `<tr><td style="padding:${b.margin ?? 16}px 24px;"><hr style="border:none;border-top:${b.thickness ?? 1}px ${b.lineStyle ?? "solid"} ${b.color ?? "#E5E5EA"};margin:0;" /></td></tr>`;
    }
    case "social_links": {
      const b = block as unknown as { links: { platform: string; url: string }[]; align: string; size: number };
      const size = b.size ?? 32;
      const platformColors: Record<string, string> = {
        instagram: "#E4405F", facebook: "#1877F2", tiktok: "#010101",
        youtube: "#FF0000", twitter: "#000000", pinterest: "#E60023",
        linkedin: "#0077B5", snapchat: "#FFFC00",
      };
      const platformSvg: Record<string, string> = {
        instagram: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z",
        facebook:  "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z",
        tiktok:    "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z",
        youtube:   "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
        twitter:   "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
        pinterest: "M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z",
        linkedin:  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
        snapchat:  "M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.12.063.275.11.44.108.165 0 .33-.045.45-.109.045-.024.09-.036.135-.036.15 0 .27.09.3.225.045.15-.06.3-.24.375-.015.006-.48.195-.945.195-.24 0-.555-.045-.87-.165l-.015.002c-.06 1.2-.285 2.67-.945 3.945.57.225 1.245.336 1.755.336.345 0 .66-.045.84-.12l.03-.012c.075-.03.15-.045.21-.045.255 0 .42.165.42.405 0 .12-.045.24-.135.315-.045.045-1.2 1.125-3.375 1.575-.12.63-.285 1.32-.525 2.01.51.435 1.365 1.23 1.365 1.98 0 .33-.12.615-.345.81-.24.21-.555.315-.855.315-.36 0-.72-.135-1.005-.375-.195-.165-.42-.255-.645-.255-.225 0-.45.09-.645.255-.285.24-.645.375-1.005.375-.3 0-.615-.105-.855-.315-.225-.195-.345-.48-.345-.81 0-.75.855-1.545 1.365-1.98-.24-.69-.405-1.38-.525-2.01-2.175-.45-3.33-1.53-3.375-1.575-.09-.075-.135-.195-.135-.315 0-.24.165-.405.42-.405.06 0 .135.015.21.045l.03.012c.18.075.495.12.84.12.51 0 1.185-.111 1.755-.336-.66-1.275-.885-2.745-.945-3.945l-.015-.002c-.315.12-.63.165-.87.165-.465 0-.93-.189-.945-.195-.18-.075-.285-.225-.24-.375.03-.135.15-.225.3-.225.045 0 .09.012.135.036.12.064.285.109.45.109.165.002.32-.045.44-.108-.008-.165-.018-.33-.03-.51l-.003-.06c-.104-1.628-.23-3.654.299-4.847C7.859 1.07 11.216.793 12.206.793z",
      };
      const icons = (b.links ?? []).filter(l => l.url).map(l => {
        const bg = platformColors[l.platform] ?? "#888888";
        const fg = l.platform === "snapchat" ? "#000000" : "#ffffff";
        const svgPath = platformSvg[l.platform];
        // PNG servi par /api/social-icon/[platform] — compatible tous clients email (pas de SVG inline ni data: URI)
        const inner = svgPath
          ? `<img src="${appUrl}/api/social-icon/${l.platform}" width="${size}" height="${size}" alt="${l.platform}" style="display:block;border-radius:50%;border:0;" />`
          : `<span style="display:block;width:${size}px;height:${size}px;border-radius:50%;background-color:${bg};font-family:Arial,sans-serif;font-size:${Math.round(size*0.38)}px;font-weight:700;color:${fg};text-align:center;line-height:${size}px;">${l.platform.slice(0, 2).toUpperCase()}</span>`;
        return `<a href="${l.url}" style="display:inline-block;width:${size}px;height:${size}px;border-radius:50%;text-decoration:none;margin:0 4px;vertical-align:middle;overflow:hidden;">${inner}</a>`;
      }).join("");
      return `<tr><td align="${b.align ?? "center"}" style="padding:8px 24px 16px;">${icons}</td></tr>`;
    }
    case "hero": {
      const b = block as unknown as { imageUrl: string; eyebrow: string; title: string; ctaLabel: string; ctaUrl: string; ctaStyle: string; ctaColor: string; textColor: string; overlayColor: string; overlayOpacity?: number; minHeight: number };
      const src = b.imageUrl ? absoluteUrl(b.imageUrl, appUrl) : "";
      const overlay = resolveOverlay(b.overlayColor ?? "rgba(255,255,255,0.1)", b.overlayOpacity);
      const eyebrowHtml = b.eyebrow ? `<p style="margin:0 0 10px;font-family:Arial,sans-serif;font-size:11px;font-weight:600;color:${b.textColor ?? "#1c1c1e"};letter-spacing:0.14em;text-transform:uppercase;">${injectVars(b.eyebrow, vars)}</p>` : "";
      const titleHtml = `<p style="margin:0 0 20px;font-family:Arial,sans-serif;font-size:36px;font-weight:900;color:${b.textColor ?? "#1c1c1e"};line-height:1.1;">${injectVars(b.title ?? "", vars)}</p>`;
      const ctaHtml = b.ctaLabel ? `<a href="${b.ctaUrl ?? "#"}" style="display:inline-block;padding:12px 28px;font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:0.06em;text-decoration:none;${b.ctaStyle === "outline" ? `border:2px solid ${b.ctaColor ?? "#1c1c1e"};color:${b.ctaColor ?? "#1c1c1e"};background:rgba(255,255,255,0.25);border-radius:4px;` : `background:${b.ctaColor ?? "#1c1c1e"};color:#fff;border-radius:4px;`}">${b.ctaLabel}</a>` : "";
      const innerStyle = `padding:60px 40px;text-align:center;${src ? `background-image:url(${src});background-size:cover;background-position:center;` : "background:#E8D5D5;"}min-height:${b.minHeight ?? 280}px;`;
      return `<tr><td style="${innerStyle}"><div style="background:${overlay};margin:-60px -40px;padding:60px 40px;">${eyebrowHtml}${titleHtml}${ctaHtml}</div></td></tr>`;
    }
    case "product_grid": {
      const b = block as unknown as { cards: { imageUrl: string; title: string; price: string; ctaLabel: string; ctaUrl: string }[]; ctaBorderColor: string; ctaTextColor: string; bgColor: string };
      const cells = (b.cards ?? []).slice(0, 2).map(card => {
        const imgSrc = card.imageUrl ? absoluteUrl(card.imageUrl, appUrl) : "";
        const imgHtml = imgSrc ? `<img src="${imgSrc}" alt="${card.title ?? ""}" width="280" style="display:block;width:100%;height:auto;border:0;" />` : `<div style="background:#f2f2f7;height:200px;">&nbsp;</div>`;
        const priceHtml = card.price ? `<p style="margin:4px 0 8px;font-family:Arial,sans-serif;font-size:13px;color:#8e8e93;">${card.price}</p>` : "";
        const ctaHtml = card.ctaLabel ? `<a href="${card.ctaUrl ?? "#"}" style="display:inline-block;border:1.5px solid ${b.ctaBorderColor ?? "#D4A0A0"};color:${b.ctaTextColor ?? "#1c1c1e"};padding:8px 16px;font-family:Arial,sans-serif;font-size:12px;font-weight:600;text-decoration:none;border-radius:4px;">${card.ctaLabel}</a>` : "";
        return `<td width="50%" valign="top" style="background:${b.bgColor ?? "#fff"};padding:0 0 16px;text-align:center;">${imgHtml}<p style="margin:12px 8px 4px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;color:#1c1c1e;">${card.title ?? ""}</p>${priceHtml}${ctaHtml}</td>`;
      }).join("");
      return `<tr><td style="padding:0;"><table cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;"><tr>${cells}</tr></table></td></tr>`;
    }
    case "columns": {
      const b = block as unknown as { left: { kind: string; content?: string; url?: string; alt?: string; color?: string }; right: { kind: string; content?: string; url?: string; alt?: string; color?: string }; bgColorLeft: string; bgColorRight: string };
      const renderCell = (side: typeof b.left, bg: string) => {
        if (side.kind === "image" && side.url) {
          const src = absoluteUrl(side.url, appUrl);
          return `<td width="50%" valign="top" style="background:${bg ?? "#fff"};padding:0;line-height:0;font-size:0;"><img src="${src}" alt="${side.alt ?? ""}" width="300" style="display:block;width:100%;height:auto;border:0;" /></td>`;
        }
        const html = injectVars(side.content ?? "", vars).replace(/\n/g, "<br/>");
        return `<td width="50%" valign="top" style="background:${bg ?? "#fff"};padding:16px 14px;font-family:Arial,sans-serif;font-size:14px;color:${side.color ?? "#1c1c1e"};line-height:1.6;">${html}</td>`;
      };
      return `<tr><td style="padding:0;"><table cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;"><tr>${renderCell(b.left, b.bgColorLeft)}${renderCell(b.right, b.bgColorRight)}</tr></table></td></tr>`;
    }
    case "discount_code": {
      const b = block as unknown as { title: string; code: string; description: string; bgColor: string; borderColor: string; codeColor: string; textColor: string };
      return `<tr><td style="padding:0 24px 16px;"><table cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;"><tr><td style="background:${b.bgColor ?? "#F0F9FF"};border:2px dashed ${b.borderColor ?? "#BAE6FD"};border-radius:12px;padding:16px;text-align:center;">${b.title ? `<p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:11px;font-weight:600;color:${b.textColor ?? "#0C4A6E"};letter-spacing:0.06em;text-transform:uppercase;">${b.title}</p>` : ""}<p style="margin:0 0 6px;font-family:'Courier New',monospace;font-size:24px;font-weight:900;color:${b.codeColor ?? "#1D4ED8"};letter-spacing:0.14em;">${b.code ?? "CODE"}</p>${b.description ? `<p style="margin:0;font-family:Arial,sans-serif;font-size:11px;color:${b.textColor ?? "#0C4A6E"};opacity:0.7;">${b.description}</p>` : ""}</td></tr></table></td></tr>`;
    }
    case "store_info": {
      const b = block as unknown as { address: string; phone: string; hours: string; mapUrl: string; bgColor: string; textColor: string };
      const address = injectVars(b.address ?? "", vars);
      const phone   = injectVars(b.phone   ?? "", vars);
      const hours   = injectVars(b.hours   ?? "", vars);
      const mapUrl  = injectVars(b.mapUrl  ?? "", vars);
      const lines = [address, phone, hours].filter(Boolean);
      const content = lines.map(line => `<p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:14px;color:${b.textColor ?? "#1c1c1e"};">${line}</p>`).join("");
      const mapLink = mapUrl ? `<a href="${mapUrl}" style="display:inline-block;margin-top:8px;font-family:Arial,sans-serif;font-size:13px;font-weight:700;color:#5865F2;text-decoration:none;">Voir sur la carte →</a>` : "";
      return `<tr><td style="padding:0 24px 16px;"><table cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;"><tr><td style="background:${b.bgColor ?? "#F8F9FA"};border-radius:10px;padding:14px 16px;">${content}${mapLink}</td></tr></table></td></tr>`;
    }
    default:
      return "";
  }
}

export function buildEmailHtml(blocks: Block[], shopName: string, vars: Record<string, string>, appUrl: string): string {
  const rows = blocks.map(b => blockToHtml(b, vars, appUrl)).join("");
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const safeShopName = esc(shopName);
  return forceEmailLightMode(`<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="color-scheme" content="light only" />
<meta name="supported-color-schemes" content="light" />
<meta http-equiv="X-UA-Compatible" content="IE=edge" />
<title>${safeShopName}</title>
<style>
  :root { color-scheme: light only; }
  body { margin: 0; padding: 0; background: #F2F2F7; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
  table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
  img { border: 0; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }
  a { color: inherit; }
  .email-wrapper { width: 100%; background: #F2F2F7; }
  .email-container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 0; }
  .email-footer { padding: 24px; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; font-size: 11px; color: #AEAEB2; line-height: 1.5; }
  .email-footer a { color: #AEAEB2; text-decoration: underline; }
  @media only screen and (min-width: 640px) {
    .email-wrapper { padding: 24px 16px; }
    .email-container { border-radius: 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
  }
  @media only screen and (max-width: 639px) {
    .email-container { width: 100% !important; }
    td[style*="font-size:36px"] { font-size: 28px !important; }
    td[style*="font-size:22px"] { font-size: 18px !important; }
    td[style*="padding:60px 40px"] { padding: 40px 24px !important; }
    td[style*="padding:0 24px"] { padding: 0 16px 14px !important; }
  }
</style>
</head>
<body>
<!--[if mso | IE]><table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%"><tr><td><![endif]-->
<table role="presentation" class="email-wrapper" cellpadding="0" cellspacing="0" width="100%">
  <tr>
    <td align="center" style="padding:0;">
      <!--[if mso | IE]><table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600"><tr><td><![endif]-->
      <table role="presentation" class="email-container" cellpadding="0" cellspacing="0" width="600">
        <!-- top padding -->
        <tr><td style="height:24px;line-height:24px;font-size:1px;">&nbsp;</td></tr>
        <!-- blocks -->
        ${rows}
        <!-- footer -->
        <tr><td class="email-footer">
          Vous recevez ce message car vous êtes client(e) de <strong>${safeShopName}</strong>.<br />
          <a href="{unsubscribeUrl}">Se désabonner</a>
        </td></tr>
      </table>
      <!--[if mso | IE]></td></tr></table><![endif]-->
    </td>
  </tr>
</table>
<!--[if mso | IE]></td></tr></table><![endif]-->
</body>
</html>`);
}

// ─── Audience resolution ──────────────────────────────────────────────────────

function dates() {
  const now = Date.now();
  return {
    d30:  new Date(now - 30  * 86_400_000).toISOString(),
    d45:  new Date(now - 45  * 86_400_000).toISOString(),
    d60:  new Date(now - 60  * 86_400_000).toISOString(),
    d90:  new Date(now - 90  * 86_400_000).toISOString(),
    d120: new Date(now - 120 * 86_400_000).toISOString(),
    d180: new Date(now - 180 * 86_400_000).toISOString(),
  };
}

function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

/** Translates a single CustomCondition into a SQL fragment (no placeholders — values are numbers). */
function conditionToSql(cond: CustomCondition): string {
  switch (cond.op) {
    case "visit_count_gte":     return `visit_count >= ${cond.value}`;
    case "last_visit_lte_days": return `last_visit_at >= '${daysAgo(cond.value)}'`;
    case "last_visit_gte_days": return `last_visit_at < '${daysAgo(cond.value)}'`;
    case "created_lte_days":    return `created_at >= '${daysAgo(cond.value)}'`;
    case "points_gte":          return `points_balance >= ${cond.value}`;
    case "points_lte":          return `points_balance <= ${cond.value}`;
    default: return "1=1";
  }
}

const BASE_OPTED_IN = "shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL";

function resolveCustomSegmentIds(
  db: ReturnType<typeof getDb>,
  shopId: string,
  customSegId: string
): Set<string> {
  const shop = db.prepare("SELECT custom_segments FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;
  const segs = (JSON.parse(shop?.custom_segments || "null") ?? []) as CustomSegmentDef[];
  const seg = segs.find(s => s.id === customSegId);
  if (!seg || seg.conditions.length === 0) return new Set();

  if (seg.operator === "and") {
    const whereParts = seg.conditions.map(conditionToSql);
    const sql = `SELECT id FROM customers WHERE ${BASE_OPTED_IN} AND ${whereParts.join(" AND ")} LIMIT 5000`;
    const rows = db.prepare(sql).all(shopId) as { id: string }[];
    return new Set(rows.map(r => r.id));
  }

  // OR — union of individual condition result sets
  const result = new Set<string>();
  for (const cond of seg.conditions) {
    const sql = `SELECT id FROM customers WHERE ${BASE_OPTED_IN} AND ${conditionToSql(cond)} LIMIT 5000`;
    const rows = db.prepare(sql).all(shopId) as { id: string }[];
    rows.forEach(r => result.add(r.id));
  }
  return result;
}

function idsForSegment(
  db: ReturnType<typeof getDb>,
  shopId: string,
  segmentId: string
): Set<string> {
  if (segmentId.startsWith("custom_segment:")) {
    return resolveCustomSegmentIds(db, shopId, segmentId.slice("custom_segment:".length));
  }

  const d = dates();

  function query(extra: string, params: unknown[] = []): Set<string> {
    const sql = `SELECT id FROM customers WHERE ${BASE_OPTED_IN}${extra ? " AND " + extra : ""}`;
    const rows = db.prepare(sql).all(shopId, ...params) as { id: string }[];
    return new Set(rows.map(r => r.id));
  }

  switch (segmentId) {
    case "champions":
      return query(`last_visit_at >= '${d.d30}' AND visit_count >= 5`);
    case "actifs":
      return query(`last_visit_at >= '${d.d60}' AND visit_count >= 3`);
    case "nouveaux":
      return query(`created_at >= '${d.d30}'`);
    case "a_risque":
      return query(`visit_count >= 3 AND last_visit_at < '${d.d60}' AND last_visit_at >= '${d.d90}'`);
    case "fantomes":
      return query(`visit_count = 1 AND last_visit_at < '${d.d180}'`);
    case "a_relancer":
      return query(`last_visit_at < '${d.d45}' AND last_visit_at >= '${d.d120}'`);
    case "perdus":
    case "perdu":
      return query(`last_visit_at < '${d.d120}'`);
    case "proches_graal": {
      const reward = db.prepare(
        "SELECT points_cost FROM loyalty_rewards WHERE shop_id = ? AND active = 1 ORDER BY points_cost ASC LIMIT 1"
      ).get(shopId) as { points_cost: number } | undefined;
      const min = reward?.points_cost ?? 0;
      if (!min) return new Set();
      const floor = Math.floor(min * 0.8);
      return query(`points_balance >= ${floor} AND points_balance < ${min}`);
    }
    case "anniversaire_imminent": {
      const days: string[] = [];
      for (let i = 0; i < 7; i++) {
        const d2 = new Date(Date.now() + i * 86_400_000);
        days.push(`${String(d2.getMonth() + 1).padStart(2, "0")}-${String(d2.getDate()).padStart(2, "0")}`);
      }
      const placeholders = days.map(() => "?").join(", ");
      const sql = `SELECT id FROM customers WHERE ${BASE_OPTED_IN} AND birth_month_day IN (${placeholders})`;
      const rows = db.prepare(sql).all(shopId, ...days) as { id: string }[];
      return new Set(rows.map(r => r.id));
    }
    case "sans_wallet": {
      const sql = `SELECT id FROM customers WHERE ${BASE_OPTED_IN} AND apple_push_token IS NULL AND google_wallet_object_id IS NULL`;
      const rows = db.prepare(sql).all(shopId) as { id: string }[];
      return new Set(rows.map(r => r.id));
    }
    default:
      return query("");
  }
}

function idsForTag(
  db: ReturnType<typeof getDb>,
  shopId: string,
  tag: string
): Set<string> {
  // tags is stored as a JSON array in visits; use json_each to match
  const rows = db.prepare(
    `SELECT DISTINCT v.customer_id
     FROM visits v, json_each(v.tags) je
     WHERE v.shop_id = ? AND je.value = ?`
  ).all(shopId, tag) as { customer_id: string }[];
  return new Set(rows.map(r => r.customer_id));
}

function intersect(sets: Set<string>[]): Set<string> {
  if (!sets.length) return new Set();
  return sets.reduce((acc, s) => new Set([...acc].filter(id => s.has(id))));
}
function union(sets: Set<string>[]): Set<string> {
  const out = new Set<string>();
  for (const s of sets) s.forEach(id => out.add(id));
  return out;
}

function resolveAudience(
  db: ReturnType<typeof getDb>,
  shopId: string,
  campaign: {
    segment_type: string | null;
    segment_rules: { conditions?: SegmentCondition[]; operators?: ("and" | "or")[]; operator?: "and" | "or" } | null;
  }
): string[] {
  const { segment_type, segment_rules } = campaign;

  // Ciblage de clients spécifiques (IDs directs)
  if (segment_type === "specific" && (segment_rules as any)?.customer_ids?.length) {
    return (segment_rules as any).customer_ids as string[];
  }

  // Compound custom audience
  if (segment_type === "custom" && segment_rules?.conditions?.length) {
    const { conditions, operators, operator: globalOp } = segment_rules;
    const sets = conditions.map(c =>
      c.type === "tag" || c.type === "product" ? idsForTag(db, shopId, c.value) : idsForSegment(db, shopId, c.value)
    );
    if (operators && operators.length === sets.length - 1) {
      let result = sets[0];
      for (let i = 1; i < sets.length; i++) {
        result = operators[i - 1] === "or" ? union([result, sets[i]]) : intersect([result, sets[i]]);
      }
      return [...result];
    }
    const op = globalOp === "or" ? "or" : "and";
    return [...(op === "or" ? union(sets) : intersect(sets))];
  }

  // Single RFM segment
  if (segment_type && segment_type !== "tous") {
    return [...idsForSegment(db, shopId, segment_type)];
  }

  // tous → all opted-in
  const rows = db.prepare(
    "SELECT id FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL"
  ).all(shopId) as { id: string }[];
  return rows.map(r => r.id);
}

// ─── Main dispatch ────────────────────────────────────────────────────────────

const BATCH = 50;
const PII_FIELDS = ["email", "first_name", "last_name", "phone"] as const;

export async function dispatchCampaign(
  campaignId: string,
  shopId: string,
  opts?: { capDecision?: "queue" | "override" | "exclude"; expiresAt?: string },
): Promise<{ sent: number; queued: number; skipped: number }> {
  const db  = getDb(shopId);
  const key = shopKey(shopId);

  // Fetch campaign
  const campaignRow = db.prepare(
    "SELECT * FROM campaigns WHERE id = ? AND shop_id = ? LIMIT 1"
  ).get(campaignId, shopId) as any;

  if (!campaignRow) throw new Error("Campagne introuvable");
  if (campaignRow.sent_at) return { sent: 0, queued: 0, skipped: 0 }; // already sent

  const campaign = {
    ...campaignRow,
    offer:         JSON.parse(campaignRow.offer         || "null"),
    channels:      JSON.parse(campaignRow.channels      || "null"),
    segment_rules: JSON.parse(campaignRow.segment_rules || "null"),
    timing:        JSON.parse(campaignRow.timing        || "null"),
  };

  const offer = (campaign.offer ?? {}) as {
    email?: { blocks?: Block[]; maily_json?: unknown; subject?: string; preheader?: string };
    apple_push?: { title: string; body: string };
    web_push?: { title: string; body: string };
    // Ancien format (compat)
    mode?: string;
    blocks?: Block[];
    pushTitle?: string;
    pushBody?: string;
  };

  const mailyJson: unknown | null = offer.email?.maily_json ?? null;

  const emailContent: Block[] | null = (() => {
    if (mailyJson) return null; // Mode Maily — pas de blocks
    if (offer.email?.blocks?.length) return offer.email.blocks;
    if ((offer.mode === "email" || offer.mode === "both") && offer.blocks?.length) return offer.blocks;
    return null;
  })();
  const applePushContent: { title: string; body: string } | null = offer.apple_push ?? null;
  const webPushContent: { title: string; body: string } | null = offer.web_push ?? null;

  if (!emailContent && !mailyJson && !applePushContent && !webPushContent) return { sent: 0, queued: 0, skipped: 0 };

  // Fetch shop info
  const shop = db.prepare("SELECT * FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;
  const shopName: string = shop?.name ?? "Ma Boutique";
  const loyaltyMode: "visits" | "points" = shop?.loyalty_mode === "points" ? "points" : "visits";
  const appUrl = getAppUrl();

  // Parse shop theme for store info variables
  let shopTheme: Record<string, string> = {};
  try { if (shop?.theme) shopTheme = JSON.parse(shop.theme); } catch { /* ignore */ }
  const storeAddress   = shopTheme.store_address   ?? "";
  const storePhone     = shopTheme.store_phone     ?? "";
  const storeHours     = shopTheme.store_hours     ?? "";
  const storeMapUrl    = shopTheme.store_map_url   ?? "";
  const birthdayReward = shopTheme.birthday_reward ?? "";

  // Resolve audience
  const audienceIds = resolveAudience(db, shopId, campaign);
  console.log(`[dispatchCampaign] ${campaignId} audience=${audienceIds.length} segment_type=${campaign.segment_type}`);
  if (!audienceIds.length) {
    console.log(`[dispatchCampaign] ${campaignId} → 0 destinataires (audience vide)`);
    return { sent: 0, queued: 0, skipped: 0 };
  }

  // Fetch & decrypt customer details in chunks
  type FullCustomerRow = CustomerRow & { apple_push_token: string | null };
  let customers: FullCustomerRow[] = [];
  for (let i = 0; i < audienceIds.length; i += 500) {
    const chunk = audienceIds.slice(i, i + 500);
    const placeholders = chunk.map(() => "?").join(", ");
    const rows = db.prepare(
      `SELECT id, email, first_name, visit_count, points_balance, apple_push_token
       FROM customers
       WHERE id IN (${placeholders}) AND shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL`
    ).all(...chunk, shopId) as any[];
    const decrypted = rows.map(r => decryptRow(r, key, ["email", "first_name"])) as FullCustomerRow[];
    customers = customers.concat(decrypted);
  }

  console.log(`[dispatchCampaign] ${campaignId} customers opted_in with email=${customers.filter(c => !!c.email).length}/${customers.length}`);
  if (!customers.length) {
    console.log(`[dispatchCampaign] ${campaignId} → 0 clients opted_in trouvés`);
    return { sent: 0, queued: 0, skipped: 0 };
  }

  // ── Frequency cap accumulators (email only) ───────────────────────────────
  let queuedCount = 0;
  let skippedCount = 0;

  // Web push: load subscriptions for audience customers
  type PushSub = { customer_id: string; endpoint: string; p256dh: string; auth: string };
  const webPushSubMap = new Map<string, PushSub[]>();
  if (webPushContent) {
    for (let i = 0; i < customers.length; i += 500) {
      const chunk = customers.slice(i, i + 500).map(c => c.id);
      const placeholders = chunk.map(() => "?").join(", ");
      const rows = db.prepare(
        `SELECT customer_id, endpoint, p256dh, auth
         FROM push_subscriptions
         WHERE customer_id IN (${placeholders}) AND shop_id = ?`
      ).all(...chunk, shopId) as PushSub[];
      for (const sub of rows) {
        if (!webPushSubMap.has(sub.customer_id)) webPushSubMap.set(sub.customer_id, []);
        webPushSubMap.get(sub.customer_id)!.push(sub);
      }
    }
  }

  const resend = getResend();
  const from = buildFrom(shopName);
  const subjectTemplate = (offer.email?.subject as string | undefined)?.trim() || (campaign.name as string);
  const preheaderTemplate = (offer.email?.preheader as string | undefined)?.trim() ?? "";

  let sent = 0;

  // Tokens optin : générés une fois, réutilisés pour email + web push (URL de clic)
  const optinSecret = process.env.OPTIN_SECRET ?? "";
  const optinTokenMap = new Map<string, string>();
  await Promise.all(customers.filter(c => !!c.email).map(async c => {
    const token = await signOptinToken(shopId, c.email, optinSecret).catch(() => "");
    optinTokenMap.set(c.id, token);
  }));

  // ── Email ─────────────────────────────────────────────────────────────────
  if (emailContent || mailyJson) {
    const emailCustomers = customers.filter(c => !!c.email);

    // ── Frequency cap ───────────────────────────────────────────────────────
    const cap = (shop?.frequency_cap_30d as number) ?? 3;
    const capDecision = opts?.capDecision ?? "queue";
    const expiresAt = opts?.expiresAt ?? new Date(Date.now() + 7 * 86_400_000).toISOString();

    const sendCounts = new Map<string, number>();
    if (emailCustomers.length > 0) {
      for (let i = 0; i < emailCustomers.length; i += 500) {
        const chunk = emailCustomers.slice(i, i + 500).map(c => c.id);
        const ph = chunk.map(() => "?").join(",");
        const rows = db.prepare(
          `SELECT customer_id, COUNT(*) as cnt FROM campaign_sends
           WHERE customer_id IN (${ph}) AND shop_id = ? AND sent_at > datetime('now', '-30 days')
           GROUP BY customer_id`
        ).all(...chunk, shopId) as { customer_id: string; cnt: number }[];
        for (const r of rows) sendCounts.set(r.customer_id, r.cnt);
      }
    }

    const toSend: typeof emailCustomers = [];
    const toQueue: typeof emailCustomers = [];

    for (const c of emailCustomers) {
      const recentCount = sendCounts.get(c.id) ?? 0;
      if (recentCount >= cap) {
        if (capDecision === "override") {
          toSend.push(c);
        } else if (capDecision === "queue") {
          toQueue.push(c);
        } else {
          skippedCount++;
        }
      } else {
        toSend.push(c);
      }
    }

    // Insert queued customers
    if (toQueue.length > 0) {
      const insertQueue = db.prepare(
        "INSERT OR IGNORE INTO email_queue (shop_id, campaign_id, customer_id, estimated_send_at, expires_at) VALUES (?, ?, ?, ?, ?)"
      );
      for (const c of toQueue) {
        const oldest = db.prepare(
          `SELECT sent_at FROM campaign_sends WHERE customer_id = ? AND shop_id = ?
           AND sent_at > datetime('now', '-30 days') ORDER BY sent_at ASC LIMIT 1`
        ).get(c.id, shopId) as { sent_at: string } | undefined;
        let estimatedSendAt: string | null = null;
        if (oldest) {
          const d = new Date(oldest.sent_at);
          d.setDate(d.getDate() + 30);
          estimatedSendAt = d.toISOString();
        }
        insertQueue.run(shopId, campaignId, c.id, estimatedSendAt, expiresAt);
      }
      queuedCount = toQueue.length;
    }

    const insertSend = db.prepare(
      "INSERT INTO campaign_sends (campaign_id, shop_id, customer_id, resend_id) VALUES (?, ?, ?, ?)"
    );

    // Query rewards once for {reward} variable injection
    const rewardRows = db.prepare(
      "SELECT name, points_cost FROM loyalty_rewards WHERE shop_id = ? AND active = 1 ORDER BY points_cost ASC"
    ).all(shopId) as { name: string; points_cost: number }[];

    for (let i = 0; i < toSend.length; i += BATCH) {
      const batch = toSend.slice(i, i + BATCH);
      const emails = await Promise.all(batch.map(async c => {
        const loyaltyBalance = loyaltyMode === "visits"
          ? String(c.visit_count ?? 0)
          : String(c.points_balance ?? 0);
        const balance = loyaltyMode === "visits" ? (c.visit_count ?? 0) : (c.points_balance ?? 0);
        const nextReward = rewardRows.find(r => r.points_cost > balance);
        const vars = {
          firstName:    c.first_name ?? "",
          shopName,
          points:       loyaltyBalance,
          visitCount:   String(c.visit_count ?? 0),
          reward:       nextReward?.name ?? "",
          pointsNext:   nextReward ? String(nextReward.points_cost - balance) : "",
          optinToken:   optinTokenMap.get(c.id) ?? "",
          unsubscribeUrl: `${appUrl}/unsubscribe?token=${optinTokenMap.get(c.id) ?? ""}`,
          welcomeUrl:     `${appUrl}/welcome?token=${optinTokenMap.get(c.id) ?? ""}`,
          storeAddress, storePhone, storeHours, storeMapUrl,
          birthdayReward,
        };
        let html: string;
        try {
          const rawHtml = mailyJson
            ? await renderMailyTemplate(mailyJson as JSONContent, vars, appUrl)
            : buildEmailHtml(emailContent!, shopName, vars, appUrl);
          const withVars = rawHtml.replace(/\{unsubscribeUrl\}/g, vars.unsubscribeUrl);
          // Inject hidden preheader at the start of <body> to control the inbox snippet
          const preheaderText = injectVars(preheaderTemplate, vars);
          const padding = "&zwnj;&nbsp;".repeat(80); // blocks body text from leaking into the snippet
          const preheaderTag = preheaderText
            ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheaderText}${padding}</div>`
            : "";
          const withPreheader = preheaderTag
            ? (withVars.includes("<body")
                ? withVars.replace(/(<body[^>]*>)/i, `$1${preheaderTag}`)
                : preheaderTag + withVars)
            : withVars;
          // Inject 1×1 tracking pixel for open tracking
          const trackToken = Buffer.from(campaignId).toString("base64url");
          const pixelTag = `<img src="${appUrl}/api/track/open/${trackToken}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;" />`;
          html = withPreheader.includes("</body>")
            ? withPreheader.replace(/<\/body>/i, `${pixelTag}</body>`)
            : withPreheader + pixelTag;
        } catch (renderErr) {
          console.error("[dispatch] renderMailyTemplate error:", renderErr);
          return null;
        }
        return {
          from,
          to: c.email,
          subject: injectVars(subjectTemplate, vars),
          html,
          openTracking: true,
          clickTracking: true,
        } as any;
      }));

      const validEmails = emails.filter((e): e is NonNullable<typeof e> => e !== null);
      if (!validEmails.length) continue;

      try {
        const result = await resend.batch.send(validEmails);
        // Resend v6 wraps the response: { data: { data: [...] }, error } — two levels of .data
        const resultData = (result as any)?.data?.data as { id: string }[] | undefined;
        if (Array.isArray(resultData)) {
          sent += resultData.length;
          db.transaction(() => {
            resultData.forEach((r: { id: string }, idx: number) => {
              if (r.id) insertSend.run(campaignId, shopId, batch[idx].id, r.id);
            });
          })();
        } else {
          sent += batch.length;
        }
      } catch (e) {
        console.error("[dispatchCampaign] email batch error", e);
      }
    }
  }

  // ── Apple Wallet push ─────────────────────────────────────────────────────
  if (applePushContent) {
    const appleCustomers = customers.filter(c => !!c.apple_push_token);
    console.log(`[dispatchCampaign] Apple push → ${appleCustomers.length} clients`);
    let appleCount = 0;
    for (const c of appleCustomers) {
      const ok = await sendAppleWalletPush(c.apple_push_token!);
      if (ok) { appleCount++; sent++; }
    }
    console.log(`[dispatchCampaign] Apple push envoyé: ${appleCount}/${appleCustomers.length}`);
  }

  // ── Web push ──────────────────────────────────────────────────────────────
  if (webPushContent && webPushSubMap.size > 0) {
    const expiredEndpoints: string[] = [];

    for (const c of customers) {
      const subs = webPushSubMap.get(c.id);
      if (!subs?.length) continue;
      if (applePushContent && !!c.apple_push_token) continue;

      const personalVars = {
        firstName: c.first_name ?? "",
        shopName,
        points: loyaltyMode === "visits" ? String(c.visit_count ?? 0) : String(c.points_balance ?? 0),
        visitCount: String(c.visit_count ?? 0),
        reward: "",
        unsubscribeUrl: "",
      };
      const personalTitle = injectVars(webPushContent.title, personalVars);
      const personalBody  = injectVars(webPushContent.body,  personalVars);

      // Icône : logo boutique en PNG (WebP refusé par certains Android), fallback icône Récurrence
      const rawLogoUrl = shop?.email_header_logo_url ?? shop?.wallet_logo_url ?? null;
      const shopIconUrl = rawLogoUrl
        ? (() => {
            const abs = rawLogoUrl.startsWith("http") ? rawLogoUrl : `${appUrl}${rawLogoUrl.startsWith("/") ? "" : "/"}${rawLogoUrl}`;
            // Forcer PNG via sharp si c'est une URL /api/image (proxy Minio)
            return abs.includes("/api/image/") ? `${abs}${abs.includes("?") ? "&" : "?"}format=png` : abs;
          })()
        : `${appUrl}/icons/icon-192x192.png`;

      // URL de clic : page carte fidélité du client
      const customerToken = optinTokenMap.get(c.id) ?? "";
      const clickUrl = customerToken
        ? `${appUrl}/welcome?token=${customerToken}`
        : `${appUrl}/welcome`;

      for (const sub of subs) {
        const subscription: WebPushSubscription = {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        };
        try {
          const ok = await sendPushNotification(subscription, {
            title: personalTitle,
            body:  personalBody,
            icon:  shopIconUrl,
            url:   clickUrl,
          });
          if (ok) { sent++; }
          else { expiredEndpoints.push(sub.endpoint); }
        } catch (e) {
          console.error("[dispatchCampaign] web push error", e);
        }
      }
    }

    // Nettoyer les subscriptions expirées (410/404 de web-push)
    if (expiredEndpoints.length > 0) {
      const placeholders = expiredEndpoints.map(() => "?").join(", ");
      db.prepare(
        `DELETE FROM push_subscriptions WHERE shop_id = ? AND endpoint IN (${placeholders})`
      ).run(shopId, ...expiredEndpoints);
    }
  }

  // Mark campaign as sent and persist sent count in stats
  db.prepare(
    "UPDATE campaigns SET sent_at = ?, status = 'completed', stats = json_set(COALESCE(stats, '{}'), '$.sent', ?) WHERE id = ? AND shop_id = ?"
  ).run(new Date().toISOString(), sent, campaignId, shopId);

  return { sent, queued: queuedCount, skipped: skippedCount };
}

// ─── Dispatch a single queued email ──────────────────────────────────────────

export async function dispatchQueuedEmail(campaignId: string, customerId: string, shopId: string): Promise<boolean> {
  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const campaignRow = db.prepare(
    "SELECT * FROM campaigns WHERE id = ? AND shop_id = ? LIMIT 1"
  ).get(campaignId, shopId) as any;
  if (!campaignRow) return false;

  const campaign = {
    ...campaignRow,
    offer:         JSON.parse(campaignRow.offer         || "null"),
    channels:      JSON.parse(campaignRow.channels      || "null"),
    segment_rules: JSON.parse(campaignRow.segment_rules || "null"),
    timing:        JSON.parse(campaignRow.timing        || "null"),
  };

  const offer = campaign.offer ?? {};
  const mailyJson = offer.email?.maily_json ?? null;
  const emailContent: Block[] | null = (() => {
    if (mailyJson) return null;
    if (offer.email?.blocks?.length) return offer.email.blocks;
    if ((offer.mode === "email" || offer.mode === "both") && offer.blocks?.length) return offer.blocks;
    return null;
  })();

  if (!emailContent && !mailyJson) return false;

  const customerRow = db.prepare(
    "SELECT id, email, first_name, visit_count, points_balance FROM customers WHERE id = ? AND shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL LIMIT 1"
  ).get(customerId, shopId) as any;
  if (!customerRow || !customerRow.email) return false;

  const customer = decryptRow(customerRow, key, ["email", "first_name"]) as any;
  if (!customer.email) return false;

  const shop = db.prepare("SELECT * FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;
  const shopName: string = shop?.name ?? "Ma Boutique";
  const loyaltyMode: "visits" | "points" = shop?.loyalty_mode === "points" ? "points" : "visits";
  const appUrl = getAppUrl();

  let shopTheme: Record<string, string> = {};
  try { if (shop?.theme) shopTheme = JSON.parse(shop.theme); } catch { /* ignore */ }
  const storeAddress   = shopTheme.store_address   ?? "";
  const storePhone     = shopTheme.store_phone     ?? "";
  const storeHours     = shopTheme.store_hours     ?? "";
  const storeMapUrl    = shopTheme.store_map_url   ?? "";
  const birthdayReward = shopTheme.birthday_reward ?? "";

  const optinSecret = process.env.OPTIN_SECRET ?? "";
  const optinToken = await signOptinToken(shopId, customer.email, optinSecret).catch(() => "");

  const loyaltyBalance = loyaltyMode === "visits"
    ? String(customer.visit_count ?? 0)
    : String(customer.points_balance ?? 0);
  const queuedRewardRows = db.prepare(
    "SELECT name, points_cost FROM loyalty_rewards WHERE shop_id = ? AND active = 1 ORDER BY points_cost ASC"
  ).all(shopId) as { name: string; points_cost: number }[];
  const queuedBalance = loyaltyMode === "visits" ? (customer.visit_count ?? 0) : (customer.points_balance ?? 0);
  const queuedNextReward = queuedRewardRows.find(r => r.points_cost > queuedBalance);
  const pointsNext = queuedNextReward
    ? String(queuedNextReward.points_cost - queuedBalance)
    : "";
  const vars = {
    firstName:      customer.first_name ?? "",
    shopName,
    points:         loyaltyBalance,
    visitCount:     String(customer.visit_count ?? 0),
    reward:         queuedNextReward?.name ?? "",
    pointsNext,
    optinToken,
    unsubscribeUrl: `${appUrl}/unsubscribe?token=${optinToken}`,
    welcomeUrl:     `${appUrl}/welcome?token=${optinToken}`,
    storeAddress, storePhone, storeHours, storeMapUrl, birthdayReward,
  };

  let html: string;
  try {
    const rawHtml = mailyJson
      ? await renderMailyTemplate(mailyJson as JSONContent, vars, appUrl)
      : buildEmailHtml(emailContent!, shopName, vars, appUrl);
    const withVars = rawHtml.replace(/\{unsubscribeUrl\}/g, vars.unsubscribeUrl);
    const queuedPreheaderTemplate = (campaign.offer?.email?.preheader as string | undefined)?.trim() ?? "";
    const queuedPreheaderText = injectVars(queuedPreheaderTemplate, vars);
    const queuedPadding = "&zwnj;&nbsp;".repeat(80);
    const queuedPreheaderTag = queuedPreheaderText
      ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${queuedPreheaderText}${queuedPadding}</div>`
      : "";
    html = queuedPreheaderTag
      ? (withVars.includes("<body")
          ? withVars.replace(/(<body[^>]*>)/i, `$1${queuedPreheaderTag}`)
          : queuedPreheaderTag + withVars)
      : withVars;
  } catch (e) {
    console.error("[dispatchQueuedEmail] render error:", e);
    return false;
  }

  const resend = getResend();
  const from = buildFrom(shopName);
  const subjectTemplate = (campaign.offer?.email?.subject as string | undefined)?.trim() || (campaignRow.name as string);
  const subject = injectVars(subjectTemplate, vars);

  try {
    const result = await resend.emails.send({ from, to: customer.email, subject, html, openTracking: true, clickTracking: true } as any);
    const resendId = (result as any)?.data?.id ?? (result as any)?.id ?? null;
    db.prepare(
      "INSERT INTO campaign_sends (campaign_id, shop_id, customer_id, resend_id) VALUES (?, ?, ?, ?)"
    ).run(campaignId, shopId, customerId, resendId);
    return true;
  } catch (e) {
    console.error("[dispatchQueuedEmail] send error:", e);
    return false;
  }
}
