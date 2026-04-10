"use client";

import { useState, useRef } from "react";
import {
  Plus, Trash2, ArrowUp, ArrowDown,
  Image as ImageIcon, AlignLeft, AlignCenter, AlignRight,
  Upload, Type, MousePointerClick, Zap, Minus, Share2, Tag,
  ChevronsUpDown, Award, Columns2, LayoutTemplate, Grid3X3, Store,
  X, type LucideIcon,
} from "lucide-react";
import { UI_FEATURES } from "@/lib/ui-flags";

// ─── Types ────────────────────────────────────────────────────────────────────

export type BlockType = "title" | "text" | "image" | "cta" | "spacer" | "reward_badge" | "smart_cta" | "separator" | "social_links" | "discount_code" | "columns" | "hero" | "product_grid" | "store_info";
export type SmartCtaAction = "optin" | "apple_wallet" | "google_wallet" | "web_push";
export type SocialPlatform = "instagram" | "facebook" | "tiktok" | "youtube" | "twitter" | "pinterest" | "linkedin" | "snapchat";

export interface TitleBlock  { type: "title";  id: string; level: "h1" | "h2"; text: string; align: "left" | "center" | "right"; color: string; }
export interface TextBlock   { type: "text";   id: string; content: string; }
export interface ImageBlock  { type: "image";  id: string; url: string; alt: string; ratio: "16/9" | "4/3" | "1/1"; caption: string; zoom?: number; offsetX?: number; offsetY?: number; }
export interface CtaBlock    { type: "cta";    id: string; label: string; url: string; color: string; radius: number; align: "left" | "center" | "right"; }
export interface SpacerBlock { type: "spacer"; id: string; height: number; }
export interface RewardBadgeBlock { type: "reward_badge"; id: string; text: string; bgColor: string; textColor: string; }
export interface SmartCtaBlock { type: "smart_cta"; id: string; action: SmartCtaAction; label: string; icon?: string; color: string; radius: number; align: "left" | "center" | "right"; }
export interface SeparatorBlock { type: "separator"; id: string; color: string; thickness: number; margin: number; lineStyle: "solid" | "dashed" | "dotted"; }
export interface SocialLink { platform: SocialPlatform; url: string; }
export interface SocialLinksBlock { type: "social_links"; id: string; links: SocialLink[]; align: "left" | "center" | "right"; size: number; }
export interface DiscountCodeBlock { type: "discount_code"; id: string; title: string; code: string; description: string; bgColor: string; borderColor: string; codeColor: string; textColor: string; }
export type ColumnSide = { kind: "text"; content: string; color: string } | { kind: "image"; url: string; alt: string };
export interface ColumnsBlock { type: "columns"; id: string; left: ColumnSide; right: ColumnSide; bgColorLeft: string; bgColorRight: string; }
export interface HeroBlock { type: "hero"; id: string; imageUrl: string; eyebrow: string; title: string; ctaLabel: string; ctaUrl: string; ctaStyle: "outline" | "filled"; ctaColor: string; textColor: string; overlayColor: string; overlayOpacity?: number; minHeight: number; }
export interface ProductCard { imageUrl: string; title: string; price: string; ctaLabel: string; ctaUrl: string; }
export interface ProductGridBlock { type: "product_grid"; id: string; cards: [ProductCard, ProductCard]; ctaBorderColor: string; ctaTextColor: string; bgColor: string; }
export interface StoreInfoBlock { type: "store_info"; id: string; address: string; phone: string; hours: string; mapUrl: string; bgColor: string; textColor: string; }
export type Block = TitleBlock | TextBlock | ImageBlock | CtaBlock | SpacerBlock | RewardBadgeBlock | SmartCtaBlock | SeparatorBlock | SocialLinksBlock | DiscountCodeBlock | ColumnsBlock | HeroBlock | ProductGridBlock | StoreInfoBlock;

// ─── Constants ────────────────────────────────────────────────────────────────

const ACCENT = "#5865F2";
const T = { text: "#1C1C1E", textTer: "#8E8E93" };

const BLOCK_LABELS: Record<BlockType, string> = {
  title: "Titre", text: "Texte", image: "Image", cta: "Bouton CTA", spacer: "Espaceur",
  reward_badge: "Badge récompense", smart_cta: "Bouton action",
  separator: "Séparateur", social_links: "Réseaux sociaux", discount_code: "Code promo",
  columns: "2 colonnes", hero: "Hero (image + texte)", product_grid: "Grille produits",
  store_info: "Infos boutique",
};

export const SOCIAL_PLATFORMS: Record<SocialPlatform, { label: string; emoji: string; color: string; svgPath: string; viewBox?: string }> = {
  instagram: { label: "Instagram", emoji: "📸", color: "#E4405F",
    svgPath: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" },
  facebook:  { label: "Facebook",  emoji: "f",  color: "#1877F2",
    svgPath: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" },
  tiktok:    { label: "TikTok",    emoji: "♪",  color: "#010101",
    svgPath: "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" },
  youtube:   { label: "YouTube",   emoji: "▶",  color: "#FF0000",
    svgPath: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" },
  twitter:   { label: "X / Twitter", emoji: "𝕏", color: "#000000",
    svgPath: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" },
  pinterest: { label: "Pinterest", emoji: "P",  color: "#E60023",
    svgPath: "M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z" },
  linkedin:  { label: "LinkedIn",  emoji: "in", color: "#0077B5",
    svgPath: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" },
  snapchat:  { label: "Snapchat",  emoji: "👻", color: "#FFFC00",
    svgPath: "M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.12.063.275.11.44.108.165 0 .33-.045.45-.109.045-.024.09-.036.135-.036.15 0 .27.09.3.225.045.15-.06.3-.24.375-.015.006-.48.195-.945.195-.24 0-.555-.045-.87-.165l-.015.002c-.06 1.2-.285 2.67-.945 3.945.57.225 1.245.336 1.755.336.345 0 .66-.045.84-.12l.03-.012c.075-.03.15-.045.21-.045.255 0 .42.165.42.405 0 .12-.045.24-.135.315-.045.045-1.2 1.125-3.375 1.575-.12.63-.285 1.32-.525 2.01.51.435 1.365 1.23 1.365 1.98 0 .33-.12.615-.345.81-.24.21-.555.315-.855.315-.36 0-.72-.135-1.005-.375-.195-.165-.42-.255-.645-.255-.225 0-.45.09-.645.255-.285.24-.645.375-1.005.375-.3 0-.615-.105-.855-.315-.225-.195-.345-.48-.345-.81 0-.75.855-1.545 1.365-1.98-.24-.69-.405-1.38-.525-2.01-2.175-.45-3.33-1.53-3.375-1.575-.09-.075-.135-.195-.135-.315 0-.24.165-.405.42-.405.06 0 .135.015.21.045l.03.012c.18.075.495.12.84.12.51 0 1.185-.111 1.755-.336-.66-1.275-.885-2.745-.945-3.945l-.015-.002c-.315.12-.63.165-.87.165-.465 0-.93-.189-.945-.195-.18-.075-.285-.225-.24-.375.03-.135.15-.225.3-.225.045 0 .09.012.135.036.12.064.285.109.45.109.165.002.32-.045.44-.108-.008-.165-.018-.33-.03-.51l-.003-.06c-.104-1.628-.23-3.654.299-4.847C7.859 1.07 11.216.793 12.206.793z" },
};

// Définitions des actions smart_cta (wallet/webPush masquées si flags désactivés)
export const SMART_CTA_ACTIONS: Record<SmartCtaAction, { label: string; color: string; icon: string; description: string }> = {
  optin:        { label: "Confirmer mon inscription", color: "#22C55E", icon: "✅", description: "Valide l'opt-in RGPD" },
  apple_wallet: { label: "Ajouter à Apple Wallet",   color: "#1C1C1E", icon: "🍎", description: "Télécharge le pass Wallet" },
  google_wallet:{ label: "Ajouter à Google Wallet",  color: "#4285F4", icon: "🤖", description: "Ouvre Google Wallet" },
  web_push:     { label: "Activer les notifications", color: "#5865F2", icon: "🔔", description: "Page d'abonnement push" },
};

// Actions visibles selon les feature flags
export const VISIBLE_SMART_CTA_ACTIONS = (Object.keys(SMART_CTA_ACTIONS) as SmartCtaAction[]).filter(
  (a) => (a === "optin") || (UI_FEATURES.wallet && (a === "apple_wallet" || a === "google_wallet")) || (UI_FEATURES.webPush && a === "web_push")
);

export const BLOCK_DEFAULTS = {
  title:  { type: "title"  as const, level: "h1"    as const, text: "Votre titre", align: "left" as const, color: "#1C1C1E" },
  text:   { type: "text"   as const, content: "Bonjour {firstName},\n\nVotre message ici." },
  image:  { type: "image"  as const, url: "", alt: "", ratio: "16/9" as const, caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  cta:    { type: "cta"    as const, label: "Voir l'offre", url: "#", color: ACCENT, radius: 8, align: "center" as const },
  spacer: { type: "spacer" as const, height: 24 },
  reward_badge: { type: "reward_badge" as const, text: "✅ {reward} DISPONIBLE", bgColor: "#F0FDF4", textColor: "#15803D" },
  smart_cta: { type: "smart_cta" as const, action: "optin" as SmartCtaAction, label: "", color: "#22C55E", radius: 8, align: "center" as const },
  separator: { type: "separator" as const, color: "#E5E5EA", thickness: 1, margin: 16, lineStyle: "solid" as const },
  social_links: { type: "social_links" as const, links: [{ platform: "instagram" as SocialPlatform, url: "" }, { platform: "facebook" as SocialPlatform, url: "" }], align: "center" as const, size: 32 },
  discount_code: { type: "discount_code" as const, title: "Votre code exclusif", code: "CODE10", description: "Valable 30 jours · Utilisable en boutique", bgColor: "#F0F9FF", borderColor: "#BAE6FD", codeColor: "#1D4ED8", textColor: "#0C4A6E" },
  columns: { type: "columns" as const, left: { kind: "text" as const, content: "Votre texte ici\n\nAjoutez votre message.", color: "#1C1C1E" }, right: { kind: "image" as const, url: "", alt: "" }, bgColorLeft: "#FFFFFF", bgColorRight: "#F5EFE6" },
  hero: { type: "hero" as const, imageUrl: "", eyebrow: "OFFRE LIMITÉE", title: "25 % DE RÉDUCTION", ctaLabel: "EN PROFITER", ctaUrl: "#", ctaStyle: "outline" as const, ctaColor: "#1C1C1E", textColor: "#1C1C1E", overlayColor: "#FFFFFF", overlayOpacity: 15, minHeight: 280 },
  product_grid: { type: "product_grid" as const, cards: [{ imageUrl: "", title: "Produit 1", price: "", ctaLabel: "Voir les détails", ctaUrl: "#" }, { imageUrl: "", title: "Produit 2", price: "", ctaLabel: "Voir les détails", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#D4A0A0", ctaTextColor: "#1C1C1E", bgColor: "#FFFFFF" },
  store_info: { type: "store_info" as const, address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#F8F9FA", textColor: "#1C1C1E" },
};

export const ADD_BLOCKS: { type: BlockType; label: string; Icon: LucideIcon }[] = [
  { type: "title",         label: "Titre",            Icon: Type               },
  { type: "text",          label: "Texte",            Icon: AlignLeft          },
  { type: "image",         label: "Image",            Icon: ImageIcon          },
  { type: "cta",           label: "Bouton CTA",       Icon: MousePointerClick  },
  { type: "smart_cta",     label: "Bouton action",    Icon: Zap                },
  { type: "separator",     label: "Séparateur",       Icon: Minus              },
  { type: "social_links",  label: "Réseaux sociaux",  Icon: Share2             },
  { type: "discount_code", label: "Code promo",       Icon: Tag                },
  { type: "spacer",        label: "Espaceur",         Icon: ChevronsUpDown     },
  { type: "reward_badge",  label: "Badge récompense", Icon: Award              },
  { type: "columns",       label: "2 colonnes",       Icon: Columns2           },
  { type: "hero",          label: "Hero image",       Icon: LayoutTemplate     },
  { type: "product_grid",  label: "Grille produits",  Icon: Grid3X3            },
  { type: "store_info",    label: "Infos boutique",   Icon: Store              },
];

// ─── Helper ───────────────────────────────────────────────────────────────────

export function genBlockId() { return Math.random().toString(36).slice(2, 9); }

// ─── Internal: injectVars ─────────────────────────────────────────────────────

function injectVars(text: string) {
  return text
    .replace(/\{firstName\}/g, "Marie")
    .replace(/\{petName\}/g, "Luna")
    .replace(/\{shopName\}/g, "Ma Boutique")
    .replace(/\{points\}/g, "120")
    .replace(/\{reward\}/g, "Shampooing offert")
    .replace(/\{storeAddress\}/g, "12 rue de la Paix, Paris")
    .replace(/\{storePhone\}/g, "01 23 45 67 89")
    .replace(/\{storeHours\}/g, "Lun–Sam 10h–19h")
    .replace(/\{storeMapUrl\}/g, "#");
}

// ─── Internal: overlay helpers ───────────────────────────────────────────────

/** Extract #rrggbb from any color (hex or rgba). */
function toHex(color: string): string {
  const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (m) return "#" + [m[1], m[2], m[3]].map(n => parseInt(n).toString(16).padStart(2, "0")).join("");
  if (color.startsWith("#")) return color.slice(0, 7);
  return "#ffffff";
}

/** Build rgba from color + optional opacity (0-100). Falls back to color as-is. */
function resolveOverlay(color: string, opacity?: number): string {
  if (opacity === undefined) return color;
  const hex = toHex(color).replace("#", "");
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${(opacity / 100).toFixed(2)})`;
}

// ─── Internal: BlockPreview ───────────────────────────────────────────────────

function BlockPreview({ block }: { block: Block }) {
  if (block.type === "title") {
    return (
      <p style={{
        margin: 0, fontFamily: "Arial, sans-serif",
        fontSize: block.level === "h1" ? 18 : 15,
        fontWeight: 700, color: block.color,
        textAlign: block.align, lineHeight: 1.3,
      }}>
        {injectVars(block.text) || <span style={{ color: "#C7C7CC" }}>Titre…</span>}
      </p>
    );
  }
  if (block.type === "text") {
    return (
      <p style={{ margin: 0, fontFamily: "Arial, sans-serif", fontSize: 14, color: "#1C1C1E", lineHeight: 1.6, whiteSpace: "pre-line" }}>
        {injectVars(block.content) || <span style={{ color: "#C7C7CC" }}>Texte…</span>}
      </p>
    );
  }
  if (block.type === "image") {
    const ratioMap = { "16/9": "56.25%", "4/3": "75%", "1/1": "100%" };
    const ratio = block.ratio ?? "16/9";
    const zoom = block.zoom ?? 1;
    const ox = block.offsetX ?? 50;
    const oy = block.offsetY ?? 50;
    // Build the same Sharp-cropped URL that the real email uses → pixel-perfect preview
    let imgSrc = block.url || "";
    if (imgSrc && imgSrc.includes("/api/image/")) {
      const sep = imgSrc.includes("?") ? "&" : "?";
      imgSrc = `${imgSrc}${sep}ratio=${ratio.replace("/", ":")}&zoom=${zoom}&ox=${ox}&oy=${oy}`;
    }
    return (
      <div>
        <div style={{ position: "relative", paddingTop: ratioMap[ratio], background: "#F2F2F7", borderRadius: 8, overflow: "hidden" }}>
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={block.alt || ""}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "fill", display: "block" }}
            />
          ) : (
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <ImageIcon style={{ height: 28, width: 28, color: "#C7C7CC" }} />
            </div>
          )}
        </div>
        {block.caption && <p style={{ margin: "4px 0 0", fontSize: 12, color: "#8E8E93", fontFamily: "Arial, sans-serif" }}>{block.caption}</p>}
      </div>
    );
  }
  if (block.type === "cta") {
    return (
      <div style={{ textAlign: block.align }}>
        <span style={{ display: "inline-block", background: block.color, color: "#fff", padding: "11px 24px", borderRadius: block.radius, fontSize: 14, fontWeight: 700, fontFamily: "Arial, sans-serif" }}>
          {block.label || "Bouton"}
        </span>
      </div>
    );
  }
  if (block.type === "smart_cta") {
    const def = SMART_CTA_ACTIONS[block.action];
    const label = block.label || def.label;
    const icon = block.icon !== undefined ? block.icon : def.icon;
    return (
      <div style={{ textAlign: block.align }}>
        <span style={{ display: "inline-block", background: block.color, color: "#fff", padding: "11px 24px", borderRadius: block.radius, fontSize: 14, fontWeight: 700, fontFamily: "Arial, sans-serif", opacity: 0.95 }}>
          {icon ? `${icon} ` : ""}{label}
        </span>
        <p style={{ margin: "4px 0 0", fontSize: 10, color: "#8E8E93", fontFamily: "Arial, sans-serif" }}>
          {def.description} — URL personnalisée par client à l&apos;envoi
        </p>
      </div>
    );
  }
  if (block.type === "spacer") {
    return <div style={{ height: block.height }} />;
  }
  if (block.type === "reward_badge") {
    return (
      <div style={{ borderRadius: 10, padding: "8px 12px", background: block.bgColor, border: `1px solid rgba(0,0,0,0.08)` }}>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: block.textColor, fontFamily: "Arial, sans-serif" }}>
          {injectVars(block.text || "")}
        </p>
      </div>
    );
  }
  if (block.type === "separator") {
    return (
      <div style={{ padding: `${block.margin}px 0` }}>
        <hr style={{ border: "none", borderTop: `${block.thickness}px ${block.lineStyle} ${block.color}`, margin: 0 }} />
      </div>
    );
  }
  if (block.type === "social_links") {
    return (
      <div style={{ textAlign: block.align, padding: "4px 0" }}>
        {block.links.filter(l => l.url !== undefined).map((link, i) => {
          const p = SOCIAL_PLATFORMS[link.platform];
          const iconColor = p.color === "#FFFC00" ? "#000000" : "#FFFFFF";
          return (
            <span key={i} style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              width: block.size, height: block.size, borderRadius: "50%",
              background: p.color, margin: "0 4px", flexShrink: 0,
            }}>
              <svg viewBox="0 0 24 24" width={block.size * 0.54} height={block.size * 0.54} fill={iconColor}>
                <path d={p.svgPath} />
              </svg>
            </span>
          );
        })}
      </div>
    );
  }
  if (block.type === "discount_code") {
    return (
      <div style={{ borderRadius: 12, padding: "14px 16px", background: block.bgColor, border: `1.5px dashed ${block.borderColor}`, textAlign: "center" }}>
        {block.title && <p style={{ margin: "0 0 6px", fontSize: 11, fontWeight: 600, color: block.textColor, fontFamily: "Arial, sans-serif", letterSpacing: "0.04em", textTransform: "uppercase" }}>{block.title}</p>}
        <p style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 900, color: block.codeColor, fontFamily: "monospace", letterSpacing: "0.14em" }}>{block.code || "CODE"}</p>
        {block.description && <p style={{ margin: 0, fontSize: 11, color: block.textColor, fontFamily: "Arial, sans-serif", opacity: 0.75 }}>{block.description}</p>}
      </div>
    );
  }
  if (block.type === "hero") {
    return (
      <div style={{ position: "relative", minHeight: block.minHeight, borderRadius: 8, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 10, padding: "24px 20px", background: block.imageUrl ? undefined : "#E8D5D5" }}>
        {block.imageUrl && (
          <img src={block.imageUrl} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        )}
        <div style={{ position: "absolute", inset: 0, background: resolveOverlay(block.overlayColor, block.overlayOpacity) }} />
        <div style={{ position: "relative", textAlign: "center", zIndex: 1 }}>
          {block.eyebrow && <p style={{ margin: "0 0 8px", fontSize: 10, fontWeight: 600, color: block.textColor, fontFamily: "Arial, sans-serif", letterSpacing: "0.14em", textTransform: "uppercase" }}>{injectVars(block.eyebrow)}</p>}
          <p style={{ margin: "0 0 16px", fontSize: 26, fontWeight: 900, color: block.textColor, fontFamily: "Arial, sans-serif", lineHeight: 1.1 }}>{injectVars(block.title)}</p>
          {block.ctaLabel && (
            <span style={{
              display: "inline-block", padding: "10px 24px", fontSize: 12, fontWeight: 700,
              fontFamily: "Arial, sans-serif", cursor: "default", letterSpacing: "0.06em",
              ...(block.ctaStyle === "outline"
                ? { border: `2px solid ${block.ctaColor}`, color: block.ctaColor, background: "rgba(255,255,255,0.25)", borderRadius: 4 }
                : { background: block.ctaColor, color: "#fff", borderRadius: 4 }),
            }}>
              {block.ctaLabel}
            </span>
          )}
        </div>
      </div>
    );
  }
  if (block.type === "product_grid") {
    return (
      <div style={{ display: "flex", gap: 8, background: block.bgColor, padding: "8px 0" }}>
        {block.cards.map((card, i) => (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5, textAlign: "center" }}>
            <div style={{ position: "relative", paddingTop: "100%", background: "#F2F2F7", overflow: "hidden" }}>
              {card.imageUrl ? (
                <img src={card.imageUrl} alt={card.title} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <ImageIcon style={{ height: 20, width: 20, color: "#C7C7CC" }} />
                </div>
              )}
            </div>
            <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: "#1C1C1E", fontFamily: "Arial, sans-serif" }}>{card.title}</p>
            {card.price && <p style={{ margin: 0, fontSize: 11, color: "#8E8E93", fontFamily: "Arial, sans-serif" }}>{card.price}</p>}
            <span style={{ display: "inline-block", border: `1.5px solid ${block.ctaBorderColor}`, color: block.ctaTextColor, padding: "5px 10px", fontSize: 10, fontWeight: 600, borderRadius: 4, fontFamily: "Arial, sans-serif" }}>
              {card.ctaLabel}
            </span>
          </div>
        ))}
      </div>
    );
  }
  if (block.type === "store_info") {
    return (
      <div style={{ borderRadius: 10, padding: "12px 14px", background: block.bgColor, border: "1px solid #E5E5EA" }}>
        {[block.address, block.phone, block.hours].filter(Boolean).map((line, i) => (
          <p key={i} style={{ margin: "0 0 4px", fontSize: 13, color: block.textColor, fontFamily: "Arial, sans-serif" }}>{line}</p>
        ))}
        {block.mapUrl && (
          <p style={{ margin: "6px 0 0", fontSize: 12, fontWeight: 700, color: ACCENT, fontFamily: "Arial, sans-serif" }}>Voir sur la carte →</p>
        )}
      </div>
    );
  }
  if (block.type === "columns") {
    const renderSide = (side: ColumnSide, bg: string) => (
      <div style={{ flex: 1, background: bg, padding: side.kind === "text" ? "12px 10px" : 0, overflow: "hidden" }}>
        {side.kind === "text" ? (
          <p style={{ margin: 0, fontSize: 12, color: side.color, fontFamily: "Arial, sans-serif", lineHeight: 1.5, whiteSpace: "pre-line" }}>
            {injectVars(side.content) || <span style={{ color: "#C7C7CC" }}>Texte…</span>}
          </p>
        ) : side.url ? (
          <img src={side.url} alt={side.alt} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", minHeight: 80 }} />
        ) : (
          <div style={{ minHeight: 80, display: "flex", alignItems: "center", justifyContent: "center", background: "#F2F2F7" }}>
            <ImageIcon style={{ height: 20, width: 20, color: "#C7C7CC" }} />
          </div>
        )}
      </div>
    );
    return (
      <div style={{ display: "flex", borderRadius: 8, overflow: "hidden", minHeight: 80 }}>
        {renderSide(block.left, block.bgColorLeft)}
        {renderSide(block.right, block.bgColorRight)}
      </div>
    );
  }
  return null;
}

// ─── Internal: ImageBlockEditor ───────────────────────────────────────────────

function ImageBlockEditor({ block, onChange }: { block: ImageBlock; onChange: (b: Block) => void }) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);

  const upload = async (file: File) => {
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/admin/upload-template-asset?type=banner", { method: "POST", body: fd });
      const data = await res.json() as { url?: string };
      if (data.url) onChange({ ...block, url: data.url });
    } catch { /* ignore */ }
    setUploading(false);
  };

  const zoom = block.zoom ?? 1;
  const offsetX = block.offsetX ?? 50;
  const offsetY = block.offsetY ?? 50;

  const ratioMap: Record<string, number> = { "16/9": 9 / 16, "4/3": 3 / 4, "1/1": 1 };
  const previewW = 296;
  const previewH = Math.round(previewW * (ratioMap[block.ratio] ?? 9 / 16));

  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    dragRef.current = { startX: e.clientX, startY: e.clientY, ox: offsetX, oy: offsetY };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    // Sensitivity: base drag distance = 1.5× preview size → full 0–100% range
    // Works at any zoom level, including zoom=1 (useful for cover crop positioning)
    const dragBase = Math.max(zoom, 1) * previewW * 1.5;
    const dragBaseH = Math.max(zoom, 1) * previewH * 1.5;
    const newOx = Math.max(0, Math.min(100, dragRef.current.ox - (dx / dragBase) * 100));
    const newOy = Math.max(0, Math.min(100, dragRef.current.oy - (dy / dragBaseH) * 100));
    onChange({ ...block, offsetX: newOx, offsetY: newOy });
  };
  const onMouseUp = () => { dragRef.current = null; };

  return (
    <div className="space-y-2 pt-2">
      {/* Upload zone */}
      <div onClick={() => fileRef.current?.click()}
        className="flex items-center justify-center rounded-xl cursor-pointer overflow-hidden"
        style={{ height: 60, border: "2px dashed #C7C7CC", background: "#FAFAFA" }}>
        {uploading ? (
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#E5E5EA", borderTopColor: ACCENT }} />
        ) : block.url ? (
          <div className="flex items-center gap-2">
            <Upload style={{ height: 14, width: 14, color: "#8E8E93" }} />
            <p className="text-[11px]" style={{ color: "#8E8E93" }}>Changer l&apos;image</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <Upload style={{ height: 18, width: 18, color: "#AEAEB2" }} />
            <p className="text-[11px]" style={{ color: "#AEAEB2" }}>Uploader une image</p>
          </div>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); }} />

      {/* Ratio */}
      <div className="flex gap-1.5">
        {(["16/9", "4/3", "1/1"] as const).map(r => (
          <button key={r} onClick={() => onChange({ ...block, ratio: r })}
            className="rounded-lg px-3 py-1 text-xs font-semibold"
            style={block.ratio === r ? { background: ACCENT, color: "#fff" } : { background: "#E5E5EA", color: T.text }}>
            {r}
          </button>
        ))}
      </div>

      {/* Crop preview — only when image uploaded */}
      {block.url && (
        <div className="space-y-1.5">
          <p className="text-[10px]" style={{ color: "#8E8E93" }}>
            Cadrage <span style={{ color: "#AEAEB2" }}>· glisser pour repositionner · zoomer pour recadrer</span>
          </p>
          <div
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
            className="rounded-xl select-none"
            style={{
              width: previewW,
              height: previewH,
              overflow: "hidden",
              cursor: "grab",
              border: "1px solid #E5E5EA",
              position: "relative",
            }}
          >
            <div style={{
              position: "absolute", inset: 0,
              backgroundImage: `url(${block.url})`,
              backgroundSize: "cover",
              backgroundPosition: `${offsetX}% ${offsetY}%`,
              backgroundRepeat: "no-repeat",
              // For zoom < 1 keep cover (no whitespace in drag editor — Sharp handles the real crop)
              transform: zoom > 1 ? `scale(${zoom})` : undefined,
              transformOrigin: `${offsetX}% ${offsetY}%`,
            }} />
          </div>
          {/* Zoom slider */}
          <div className="flex items-center gap-2">
            <span className="text-sm">🔍</span>
            <input
              type="range" min={25} max={300} step={5}
              value={Math.round(zoom * 100)}
              onChange={e => onChange({ ...block, zoom: Number(e.target.value) / 100 })}
              className="flex-1 accent-[#5865F2]"
            />
            <span className="text-[10px] w-9 text-right tabular-nums" style={{ color: T.textTer }}>
              {Math.round(zoom * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Internal: RewardBadgeEditor ─────────────────────────────────────────────

function RewardBadgeEditor({ block, onChange }: { block: RewardBadgeBlock; onChange: (b: Block) => void }) {
  const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" };
  const inputClass = "w-full rounded-lg px-3 py-2 text-sm outline-none";
  return (
    <div className="space-y-2 pt-2">
      <input type="text" value={block.text} onChange={e => onChange({ ...block, text: e.target.value })}
        placeholder="✅ {reward} DISPONIBLE" className={inputClass} style={inputStyle} />
      <p className="text-[10px]" style={{ color: "#AEAEB2" }}>Variables : {"{reward}"} {"{firstName}"}</p>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <span className="text-xs" style={{ color: "#8E8E93" }}>Fond</span>
          <input type="color" value={block.bgColor} onChange={e => onChange({ ...block, bgColor: e.target.value })}
            className="h-7 w-7 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs" style={{ color: "#8E8E93" }}>Texte</span>
          <input type="color" value={block.textColor} onChange={e => onChange({ ...block, textColor: e.target.value })}
            className="h-7 w-7 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
        </div>
      </div>
    </div>
  );
}

// ─── Internal: ColumnsBlockEditor ────────────────────────────────────────────

export function ColumnSideEditor({ side, block, onChange }: { side: "left" | "right"; block: ColumnsBlock; onChange: (b: Block) => void }) {
  const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text };
  const s = block[side];
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const label = side === "left" ? "Colonne gauche" : "Colonne droite";

  const updateSide = (patch: Partial<ColumnSide>) =>
    onChange({ ...block, [side]: { ...block[side], ...patch } } as Block);

  const upload = async (file: File) => {
    setUploading(true);
    const fd = new FormData(); fd.append("file", file);
    try {
      const res = await fetch("/api/admin/upload-template-asset?type=banner", { method: "POST", body: fd });
      const d = await res.json() as { url?: string };
      if (d.url) updateSide({ kind: "image", url: d.url, alt: "" } as Partial<ColumnSide>);
    } catch { /* ignore */ }
    setUploading(false);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-[10px] font-semibold" style={{ color: T.textTer }}>{label}</span>
        <div className="flex gap-1 ml-auto">
          {(["text", "image"] as const).map(k => (
            <button key={k} onClick={() => updateSide(k === "text" ? { kind: "text", content: "", color: "#1C1C1E" } : { kind: "image", url: "", alt: "" } as Partial<ColumnSide>)}
              className="rounded px-2 py-0.5 text-[10px] font-semibold"
              style={s.kind === k ? { background: ACCENT, color: "#fff" } : { background: "#E5E5EA", color: T.text }}>
              {k === "text" ? "Texte" : "Image"}
            </button>
          ))}
        </div>
      </div>
      {s.kind === "text" ? (
        <>
          <textarea value={s.content} onChange={e => updateSide({ content: e.target.value } as Partial<ColumnSide>)}
            rows={3} placeholder="Votre texte…" className="w-full rounded-lg px-2 py-1.5 text-xs outline-none resize-none" style={inputStyle} />
          <input type="color" value={s.color}
            onChange={e => updateSide({ color: e.target.value } as Partial<ColumnSide>)}
            className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} />
        </>
      ) : (
        <>
          <div onClick={() => fileRef.current?.click()} className="flex items-center justify-center rounded-lg cursor-pointer" style={{ height: 48, border: "2px dashed #C7C7CC", background: "#FAFAFA" }}>
            {uploading
              ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#E5E5EA", borderTopColor: ACCENT }} />
              : <span className="text-[10px]" style={{ color: "#AEAEB2" }}>{s.url ? "Changer" : "Uploader"}</span>}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); }} />
        </>
      )}
      <div className="flex items-center gap-1.5">
        <span className="text-[10px]" style={{ color: T.textTer }}>Fond</span>
        <input type="color" value={side === "left" ? block.bgColorLeft : block.bgColorRight}
          onChange={e => onChange({ ...block, [side === "left" ? "bgColorLeft" : "bgColorRight"]: e.target.value } as Block)}
          className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} />
      </div>
    </div>
  );
}

export function ColumnsBlockEditor({ block, onChange }: { block: ColumnsBlock; onChange: (b: Block) => void }) {
  return (
    <div className="pt-2 space-y-3">
      <div className="grid grid-cols-2 gap-3 pt-1" style={{ borderTop: "1px solid #F2F2F7" }}>
        <ColumnSideEditor side="left"  block={block} onChange={onChange} />
        <ColumnSideEditor side="right" block={block} onChange={onChange} />
      </div>
    </div>
  );
}

// ─── Internal: HeroBlockEditor ────────────────────────────────────────────────

export function HeroBlockEditor({ block, onChange }: { block: HeroBlock; onChange: (b: Block) => void }) {
  const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text };
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setUploading(true);
    const fd = new FormData(); fd.append("file", file);
    try {
      const res = await fetch("/api/admin/upload-template-asset?type=banner", { method: "POST", body: fd });
      const d = await res.json() as { url?: string };
      if (d.url) onChange({ ...block, imageUrl: d.url });
    } catch { /* ignore */ }
    setUploading(false);
  };

  return (
    <div className="space-y-2 pt-2">
      <div onClick={() => fileRef.current?.click()}
        className="flex items-center justify-center rounded-xl cursor-pointer overflow-hidden"
        style={{ height: 56, border: "2px dashed #C7C7CC", background: "#FAFAFA" }}>
        {uploading
          ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#E5E5EA", borderTopColor: ACCENT }} />
          : <p className="text-[11px]" style={{ color: "#AEAEB2" }}>{block.imageUrl ? "Changer l'image de fond" : "Importer l'image hero"}</p>}
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); }} />
      <input type="text" value={block.eyebrow} onChange={e => onChange({ ...block, eyebrow: e.target.value })}
        placeholder="Sous-titre (ex: OFFRE LIMITÉE)" className="w-full rounded-lg px-3 py-2 text-xs outline-none uppercase tracking-widest" style={inputStyle} />
      <input type="text" value={block.title} onChange={e => onChange({ ...block, title: e.target.value })}
        placeholder="Grand titre" className="w-full rounded-lg px-3 py-2 text-sm font-bold outline-none" style={inputStyle} />
      <input type="text" value={block.ctaLabel} onChange={e => onChange({ ...block, ctaLabel: e.target.value })}
        placeholder="Texte du bouton" className="w-full rounded-lg px-3 py-2 text-sm outline-none" style={inputStyle} />
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px]" style={{ color: T.textTer }}>Texte</span>
          <input type="color" value={block.textColor} onChange={e => onChange({ ...block, textColor: e.target.value })}
            className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px]" style={{ color: T.textTer }}>Bouton</span>
          <input type="color" value={block.ctaColor} onChange={e => onChange({ ...block, ctaColor: e.target.value })}
            className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px]" style={{ color: T.textTer }}>Overlay</span>
          <input type="color" value={toHex(block.overlayColor)}
            onChange={e => onChange({ ...block, overlayColor: e.target.value })}
            className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} />
        </div>
        <div className="flex items-center gap-1.5 flex-1 min-w-[100px]">
          <span className="text-[10px]" style={{ color: T.textTer }}>{block.overlayOpacity ?? 15}%</span>
          <input type="range" min={0} max={100} step={5} value={block.overlayOpacity ?? 15}
            onChange={e => onChange({ ...block, overlayOpacity: Number(e.target.value) })}
            className="flex-1" />
        </div>
        <div className="flex gap-1 ml-auto">
          {(["outline", "filled"] as const).map(s => (
            <button key={s} onClick={() => onChange({ ...block, ctaStyle: s })}
              className="rounded px-2 py-0.5 text-[10px] font-semibold"
              style={block.ctaStyle === s ? { background: ACCENT, color: "#fff" } : { background: "#E5E5EA", color: T.text }}>
              {s === "outline" ? "Contour" : "Plein"}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[10px]" style={{ color: T.textTer }}>Hauteur min.</span>
        <input type="range" min={160} max={480} step={20} value={block.minHeight}
          onChange={e => onChange({ ...block, minHeight: Number(e.target.value) })} className="flex-1" />
        <span className="text-[10px] w-10" style={{ color: T.textTer }}>{block.minHeight}px</span>
      </div>
    </div>
  );
}

// ─── Internal: ProductGridBlockEditor ────────────────────────────────────────

export function ProductGridBlockEditor({ block, onChange }: { block: ProductGridBlock; onChange: (b: Block) => void }) {
  const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text };
  const [uploading0, setUploading0] = useState(false);
  const [uploading1, setUploading1] = useState(false);
  const fileRef0 = useRef<HTMLInputElement>(null);
  const fileRef1 = useRef<HTMLInputElement>(null);

  const uploading = [uploading0, uploading1];
  const fileRefs  = [fileRef0, fileRef1];
  const setUploading = [setUploading0, setUploading1];

  const uploadCard = async (idx: 0 | 1, file: File) => {
    setUploading[idx](true);
    const fd = new FormData(); fd.append("file", file);
    try {
      const res = await fetch("/api/admin/upload-template-asset?type=banner", { method: "POST", body: fd });
      const d = await res.json() as { url?: string };
      if (d.url) {
        const cards = [...block.cards] as [ProductCard, ProductCard];
        cards[idx] = { ...cards[idx], imageUrl: d.url };
        onChange({ ...block, cards });
      }
    } catch { /* ignore */ }
    setUploading[idx](false);
  };

  const updateCard = (idx: 0 | 1, patch: Partial<ProductCard>) => {
    const cards = [...block.cards] as [ProductCard, ProductCard];
    cards[idx] = { ...cards[idx], ...patch };
    onChange({ ...block, cards });
  };

  return (
    <div className="space-y-3 pt-2">
      {([0, 1] as const).map(i => (
        <div key={i} className="space-y-1.5 rounded-lg p-2" style={{ background: "#F8F9FA" }}>
          <p className="text-[10px] font-semibold" style={{ color: T.textTer }}>Produit {i + 1}</p>
          <div onClick={() => fileRefs[i].current?.click()}
            className="flex items-center justify-center rounded-lg cursor-pointer"
            style={{ height: 40, border: "2px dashed #C7C7CC", background: "#FAFAFA" }}>
            {uploading[i]
              ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#E5E5EA", borderTopColor: ACCENT }} />
              : <p className="text-[10px]" style={{ color: "#AEAEB2" }}>{block.cards[i].imageUrl ? "Changer l'image" : "Importer l'image"}</p>}
          </div>
          <input ref={fileRefs[i]} type="file" accept="image/*" className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) uploadCard(i, f); }} />
          <input type="text" value={block.cards[i].title} onChange={e => updateCard(i, { title: e.target.value })}
            placeholder="Nom du produit" className="w-full rounded px-2 py-1 text-xs outline-none" style={inputStyle} />
          <input type="text" value={block.cards[i].price} onChange={e => updateCard(i, { price: e.target.value })}
            placeholder="Prix (ex: 29,90 €)" className="w-full rounded px-2 py-1 text-xs outline-none" style={inputStyle} />
          <input type="text" value={block.cards[i].ctaLabel} onChange={e => updateCard(i, { ctaLabel: e.target.value })}
            placeholder="Texte du bouton" className="w-full rounded px-2 py-1 text-xs outline-none" style={inputStyle} />
          <input type="url" value={block.cards[i].ctaUrl} onChange={e => updateCard(i, { ctaUrl: e.target.value })}
            placeholder="URL" className="w-full rounded px-2 py-1 text-xs outline-none" style={inputStyle} />
        </div>
      ))}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px]" style={{ color: T.textTer }}>Bouton</span>
          <input type="color" value={block.ctaBorderColor} onChange={e => onChange({ ...block, ctaBorderColor: e.target.value })}
            className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px]" style={{ color: T.textTer }}>Fond</span>
          <input type="color" value={block.bgColor} onChange={e => onChange({ ...block, bgColor: e.target.value })}
            className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} />
        </div>
      </div>
    </div>
  );
}

// ─── Internal: BlockEditor ────────────────────────────────────────────────────

function BlockEditor({ block, onChange }: { block: Block; onChange: (b: Block) => void }) {
  const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text };
  const inputClass = "w-full rounded-lg px-3 py-2 text-sm outline-none";

  const AlignButtons = ({ value, onAlign }: { value: "left" | "center" | "right"; onAlign: (a: "left" | "center" | "right") => void }) => (
    <>
      {([{ a: "left" as const, I: AlignLeft }, { a: "center" as const, I: AlignCenter }, { a: "right" as const, I: AlignRight }]).map(({ a, I }) => (
        <button key={a} onClick={() => onAlign(a)}
          className="flex h-7 w-7 items-center justify-center rounded-lg"
          style={value === a ? { background: ACCENT, color: "#fff" } : { background: "#E5E5EA", color: T.text }}>
          <I className="h-3.5 w-3.5" />
        </button>
      ))}
    </>
  );

  if (block.type === "title") {
    return (
      <div className="space-y-2 pt-2">
        <input type="text" value={block.text} onChange={e => onChange({ ...block, text: e.target.value })}
          placeholder="Titre…" className={inputClass} style={inputStyle} />
        <div className="flex items-center gap-1.5 flex-wrap">
          {(["h1", "h2"] as const).map(l => (
            <button key={l} onClick={() => onChange({ ...block, level: l })}
              className="rounded-lg px-2.5 py-1 text-xs font-bold"
              style={block.level === l ? { background: ACCENT, color: "#fff" } : { background: "#E5E5EA", color: T.text }}>
              {l.toUpperCase()}
            </button>
          ))}
          <div className="w-px h-5 mx-1" style={{ background: "#E5E5EA" }} />
          <AlignButtons value={block.align} onAlign={a => onChange({ ...block, align: a })} />
          <div className="w-px h-5 mx-1" style={{ background: "#E5E5EA" }} />
          <input type="color" value={block.color} onChange={e => onChange({ ...block, color: e.target.value })}
            className="h-7 w-7 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
        </div>
      </div>
    );
  }
  if (block.type === "text") {
    return (
      <div className="space-y-1 pt-2">
        <textarea value={block.content} onChange={e => onChange({ ...block, content: e.target.value })}
          rows={4} placeholder="Texte…"
          className="w-full rounded-lg px-3 py-2 text-sm outline-none resize-none" style={inputStyle} />
        <p className="text-[10px]" style={{ color: "#AEAEB2" }}>
          Variables : {"{firstName}"} {"{petName}"} {"{shopName}"} {"{points}"} {"{reward}"}
        </p>
      </div>
    );
  }
  if (block.type === "image") return <ImageBlockEditor block={block} onChange={onChange} />;
  if (block.type === "reward_badge") return <RewardBadgeEditor block={block} onChange={onChange} />;
  if (block.type === "cta") {
    return (
      <div className="space-y-2 pt-2">
        <input type="text" value={block.label} onChange={e => onChange({ ...block, label: e.target.value })}
          placeholder="Texte du bouton" className={inputClass} style={inputStyle} />
        <input type="url" value={block.url} onChange={e => onChange({ ...block, url: e.target.value })}
          placeholder="https://…" className={inputClass} style={inputStyle} />
        <div className="flex items-center gap-2">
          <input type="color" value={block.color} onChange={e => onChange({ ...block, color: e.target.value })}
            className="h-7 w-7 shrink-0 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
          <input type="range" min={0} max={50} value={block.radius}
            onChange={e => onChange({ ...block, radius: Number(e.target.value) })} className="flex-1" />
          <span className="text-xs shrink-0 w-10" style={{ color: T.textTer }}>{block.radius}px</span>
        </div>
        <div className="flex items-center gap-1.5">
          {[{ label: "Carré", r: 0 }, { label: "Arrondi", r: 8 }, { label: "Pill", r: 50 }].map(({ label, r }) => (
            <button key={r} onClick={() => onChange({ ...block, radius: r })}
              className="flex-1 rounded-lg py-1 text-[11px] font-semibold"
              style={block.radius === r ? { background: ACCENT, color: "#fff" } : { background: "#E5E5EA", color: T.text }}>
              {label}
            </button>
          ))}
          <div className="w-px h-5 shrink-0" style={{ background: "#E5E5EA" }} />
          <AlignButtons value={block.align} onAlign={a => onChange({ ...block, align: a })} />
        </div>
      </div>
    );
  }
  if (block.type === "smart_cta") {
    const actions = VISIBLE_SMART_CTA_ACTIONS.map(k => [k, SMART_CTA_ACTIONS[k]] as [SmartCtaAction, typeof SMART_CTA_ACTIONS[SmartCtaAction]]);
    return (
      <div className="space-y-2 pt-2">
        {/* Action selector */}
        <div className="grid grid-cols-2 gap-1.5">
          {actions.map(([key, def]) => (
            <button
              key={key}
              onClick={() => onChange({ ...block, action: key, label: "", icon: "", color: block.color === SMART_CTA_ACTIONS[block.action].color ? def.color : block.color })}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-left transition-all"
              style={block.action === key
                ? { background: def.color, color: "#fff" }
                : { background: "#F2F2F7", color: T.text }}
            >
              <span className="text-sm shrink-0">{def.icon}</span>
              <span className="text-xs font-semibold truncate">{def.label}</span>
            </button>
          ))}
        </div>
        {/* Label override */}
        <input
          type="text"
          value={block.label}
          onChange={e => onChange({ ...block, label: e.target.value })}
          placeholder={SMART_CTA_ACTIONS[block.action].label}
          className={inputClass}
          style={inputStyle}
        />
        <p className="text-[10px]" style={{ color: "#AEAEB2" }}>Laisser vide pour le texte par défaut</p>
        {/* Icon override */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={block.icon ?? ""}
            onChange={e => onChange({ ...block, icon: e.target.value })}
            placeholder="Emoji"
            className={inputClass}
            style={{ ...inputStyle, width: 64, textAlign: "center", fontSize: 18 }}
          />
          <button
            onClick={() => onChange({ ...block, icon: "" })}
            className="text-xs px-2 py-1 rounded-lg"
            style={{ background: "#F2F2F7", color: "#8E8E93" }}
          >Supprimer</button>
          <button
            onClick={() => onChange({ ...block, icon: undefined })}
            className="text-xs px-2 py-1 rounded-lg"
            style={{ background: "#F2F2F7", color: "#8E8E93" }}
          >Défaut</button>
        </div>
        <p className="text-[10px]" style={{ color: "#AEAEB2" }}>Icône du bouton — vide pour le masquer, ou &quot;Défaut&quot; pour l&apos;icône automatique</p>
        {/* Color + radius + align */}
        <div className="flex items-center gap-2">
          <input type="color" value={block.color}
            onChange={e => onChange({ ...block, color: e.target.value })}
            className="h-7 w-7 shrink-0 rounded-lg cursor-pointer"
            style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
          <input type="range" min={0} max={24} value={block.radius}
            onChange={e => onChange({ ...block, radius: Number(e.target.value) })} className="flex-1" />
          <span className="text-xs shrink-0" style={{ color: T.textTer }}>{block.radius}px</span>
          <div className="w-px h-5 shrink-0" style={{ background: "#E5E5EA" }} />
          <AlignButtons value={block.align} onAlign={a => onChange({ ...block, align: a })} />
        </div>
      </div>
    );
  }
  if (block.type === "spacer") {
    return (
      <div className="flex items-center gap-3 pt-2">
        <span className="text-xs shrink-0" style={{ color: T.textTer }}>Hauteur</span>
        <input type="range" min={8} max={80} step={8} value={block.height}
          onChange={e => onChange({ ...block, height: Number(e.target.value) })} className="flex-1" />
        <span className="text-xs shrink-0" style={{ color: T.textTer }}>{block.height}px</span>
      </div>
    );
  }
  if (block.type === "separator") {
    return (
      <div className="space-y-2 pt-2">
        <div className="flex items-center gap-2">
          <span className="text-xs shrink-0" style={{ color: T.textTer }}>Couleur</span>
          <input type="color" value={block.color} onChange={e => onChange({ ...block, color: e.target.value })}
            className="h-7 w-7 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
          <div className="w-px h-5" style={{ background: "#E5E5EA" }} />
          <span className="text-xs shrink-0" style={{ color: T.textTer }}>Épaisseur</span>
          <input type="range" min={1} max={6} value={block.thickness}
            onChange={e => onChange({ ...block, thickness: Number(e.target.value) })} className="flex-1" />
          <span className="text-xs w-5 shrink-0" style={{ color: T.textTer }}>{block.thickness}px</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs shrink-0" style={{ color: T.textTer }}>Style</span>
          <div className="flex gap-1.5 flex-1">
            {(["solid", "dashed", "dotted"] as const).map(s => (
              <button key={s} onClick={() => onChange({ ...block, lineStyle: s })}
                className="flex-1 rounded-lg py-1 text-[11px] font-semibold"
                style={block.lineStyle === s ? { background: ACCENT, color: "#fff" } : { background: "#E5E5EA", color: T.text }}>
                {s === "solid" ? "Plein" : s === "dashed" ? "Tirets" : "Points"}
              </button>
            ))}
          </div>
          <div className="w-px h-5" style={{ background: "#E5E5EA" }} />
          <span className="text-xs shrink-0" style={{ color: T.textTer }}>Marge</span>
          <input type="range" min={4} max={40} step={4} value={block.margin}
            onChange={e => onChange({ ...block, margin: Number(e.target.value) })} className="w-16" />
        </div>
      </div>
    );
  }
  if (block.type === "social_links") {
    const allPlatforms = Object.keys(SOCIAL_PLATFORMS) as SocialPlatform[];
    const activePlatforms = new Set(block.links.map(l => l.platform));
    return (
      <div className="space-y-2 pt-2">
        <p className="text-[10px] font-semibold" style={{ color: T.textTer }}>Réseaux actifs</p>
        <div className="grid grid-cols-2 gap-1.5">
          {allPlatforms.map(p => {
            const def = SOCIAL_PLATFORMS[p];
            const isActive = activePlatforms.has(p);
            return (
              <button key={p} onClick={() => {
                if (isActive) onChange({ ...block, links: block.links.filter(l => l.platform !== p) });
                else onChange({ ...block, links: [...block.links, { platform: p, url: "" }] });
              }}
                className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all"
                style={isActive ? { background: def.color, color: def.color === "#FFFC00" ? "#000" : "#fff" } : { background: "#F2F2F7", color: T.text }}>
                <svg viewBox="0 0 24 24" width={13} height={13} fill={isActive ? (def.color === "#FFFC00" ? "#000" : "#fff") : T.text} style={{ flexShrink: 0 }}>
                  <path d={def.svgPath} />
                </svg>
                <span className="truncate">{def.label}</span>
              </button>
            );
          })}
        </div>
        {block.links.map((link, i) => (
          <input key={link.platform} type="url"
            value={link.url}
            onChange={e => onChange({ ...block, links: block.links.map((l, j) => j === i ? { ...l, url: e.target.value } : l) })}
            placeholder={`URL ${SOCIAL_PLATFORMS[link.platform].label}`}
            className="w-full rounded-lg px-3 py-1.5 text-xs outline-none"
            style={inputStyle} />
        ))}
        <div className="flex items-center gap-2">
          <span className="text-xs shrink-0" style={{ color: T.textTer }}>Taille icônes</span>
          <input type="range" min={20} max={48} step={4} value={block.size}
            onChange={e => onChange({ ...block, size: Number(e.target.value) })} className="flex-1" />
          <span className="text-xs shrink-0 w-8" style={{ color: T.textTer }}>{block.size}px</span>
          <div className="w-px h-5" style={{ background: "#E5E5EA" }} />
          <AlignButtons value={block.align} onAlign={a => onChange({ ...block, align: a })} />
        </div>
      </div>
    );
  }
  if (block.type === "discount_code") {
    return (
      <div className="space-y-2 pt-2">
        <input type="text" value={block.title} onChange={e => onChange({ ...block, title: e.target.value })}
          placeholder="Titre (ex: Votre code exclusif)" className="w-full rounded-lg px-3 py-2 text-sm outline-none" style={inputStyle} />
        <input type="text" value={block.code} onChange={e => onChange({ ...block, code: e.target.value.toUpperCase() })}
          placeholder="CODE" className="w-full rounded-lg px-3 py-2 text-sm font-mono font-bold tracking-widest outline-none" style={inputStyle} />
        <input type="text" value={block.description} onChange={e => onChange({ ...block, description: e.target.value })}
          placeholder="Validité, conditions…" className="w-full rounded-lg px-3 py-2 text-sm outline-none" style={inputStyle} />
        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col gap-1 items-center">
            <span className="text-[10px]" style={{ color: T.textTer }}>Fond</span>
            <input type="color" value={block.bgColor} onChange={e => onChange({ ...block, bgColor: e.target.value })}
              className="h-7 w-full rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
          </div>
          <div className="flex flex-col gap-1 items-center">
            <span className="text-[10px]" style={{ color: T.textTer }}>Code</span>
            <input type="color" value={block.codeColor} onChange={e => onChange({ ...block, codeColor: e.target.value })}
              className="h-7 w-full rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
          </div>
          <div className="flex flex-col gap-1 items-center">
            <span className="text-[10px]" style={{ color: T.textTer }}>Bordure</span>
            <input type="color" value={block.borderColor} onChange={e => onChange({ ...block, borderColor: e.target.value })}
              className="h-7 w-full rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
          </div>
        </div>
      </div>
    );
  }
  if (block.type === "columns")      return <ColumnsBlockEditor     block={block} onChange={onChange} />;
  if (block.type === "hero")         return <HeroBlockEditor        block={block} onChange={onChange} />;
  if (block.type === "product_grid") return <ProductGridBlockEditor block={block} onChange={onChange} />;
  if (block.type === "store_info") {
    return (
      <div className="space-y-2 pt-2">
        <input type="text" value={block.address} onChange={e => onChange({ ...block, address: e.target.value })}
          placeholder="📍 Adresse" className={inputClass} style={inputStyle} />
        <input type="text" value={block.phone} onChange={e => onChange({ ...block, phone: e.target.value })}
          placeholder="📞 Téléphone" className={inputClass} style={inputStyle} />
        <input type="text" value={block.hours} onChange={e => onChange({ ...block, hours: e.target.value })}
          placeholder="🕐 Horaires (ex: Lun–Sam 9h–19h)" className={inputClass} style={inputStyle} />
        <input type="url" value={block.mapUrl} onChange={e => onChange({ ...block, mapUrl: e.target.value })}
          placeholder="Lien Google Maps (optionnel)" className={inputClass} style={inputStyle} />
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs" style={{ color: "#8E8E93" }}>Fond</span>
            <input type="color" value={block.bgColor} onChange={e => onChange({ ...block, bgColor: e.target.value })}
              className="h-7 w-7 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs" style={{ color: "#8E8E93" }}>Texte</span>
            <input type="color" value={block.textColor} onChange={e => onChange({ ...block, textColor: e.target.value })}
              className="h-7 w-7 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
          </div>
        </div>
      </div>
    );
  }
  return null;
}

// ─── Internal: BlockRow ───────────────────────────────────────────────────────

function BlockRow({
  block, isSelected, isFirst, isLast,
  onSelect, onChange, onDelete, onMoveUp, onMoveDown,
}: {
  block: Block; isSelected: boolean; isFirst: boolean; isLast: boolean;
  onSelect: () => void; onChange: (b: Block) => void;
  onDelete: () => void; onMoveUp: () => void; onMoveDown: () => void;
}) {
  const sub =
    block.type === "title" && block.text ? ` — ${block.text.slice(0, 22)}${block.text.length > 22 ? "…" : ""}` :
    block.type === "text"  && block.content ? ` — ${block.content.slice(0, 22)}${block.content.length > 22 ? "…" : ""}` :
    block.type === "cta"   && block.label ? ` — ${block.label}` :
    block.type === "smart_cta" ? ` — ${block.label || SMART_CTA_ACTIONS[block.action].label}` : "";

  return (
    <div className="rounded-xl overflow-hidden"
      style={{ border: isSelected ? `2px solid ${ACCENT}` : "1px solid #E5E5EA", background: "#FFFFFF" }}>
      <div className="flex items-center gap-2 px-3 py-2 cursor-pointer select-none"
        style={{ background: isSelected ? "#EEF0FF" : "#FAFAFA" }} onClick={onSelect}>
        <span className="text-xs font-semibold flex-1 truncate" style={{ color: isSelected ? ACCENT : T.text }}>
          {BLOCK_LABELS[block.type]}{sub}
        </span>
        <button onClick={e => { e.stopPropagation(); onMoveUp(); }} disabled={isFirst}
          className="flex h-6 w-6 items-center justify-center rounded disabled:opacity-25" style={{ color: T.textTer }}>
          <ArrowUp className="h-3 w-3" />
        </button>
        <button onClick={e => { e.stopPropagation(); onMoveDown(); }} disabled={isLast}
          className="flex h-6 w-6 items-center justify-center rounded disabled:opacity-25" style={{ color: T.textTer }}>
          <ArrowDown className="h-3 w-3" />
        </button>
        <button onClick={e => { e.stopPropagation(); onDelete(); }}
          className="flex h-6 w-6 items-center justify-center rounded" style={{ color: "#FF3B30" }}>
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
      {isSelected && (
        <div className="px-3 pb-3">
          <BlockEditor block={block} onChange={onChange} />
        </div>
      )}
    </div>
  );
}

// ─── BlockEmailEditor ─────────────────────────────────────────────────────────

export interface BlockEmailEditorProps {
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
}

export function BlockEmailEditor({ blocks, onChange }: BlockEmailEditorProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);

  const addBlock = (type: BlockType) => {
    const id = genBlockId();
    const newBlock = { ...BLOCK_DEFAULTS[type], id } as Block;
    onChange([...blocks, newBlock]);
    setSelectedId(id);
    setShowAddMenu(false);
  };

  const updateBlock = (updated: Block) => {
    onChange(blocks.map(b => b.id === updated.id ? updated : b));
  };

  const deleteBlock = (id: string) => {
    onChange(blocks.filter(b => b.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const moveBlock = (index: number, dir: -1 | 1) => {
    const next = [...blocks];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-2">
      {blocks.map((block, i) => (
        <BlockRow
          key={block.id}
          block={block}
          isSelected={selectedId === block.id}
          isFirst={i === 0}
          isLast={i === blocks.length - 1}
          onSelect={() => setSelectedId(selectedId === block.id ? null : block.id)}
          onChange={updateBlock}
          onDelete={() => deleteBlock(block.id)}
          onMoveUp={() => moveBlock(i, -1)}
          onMoveDown={() => moveBlock(i, 1)}
        />
      ))}

      <div className="flex flex-col gap-1">
        <button
          onClick={() => setShowAddMenu(v => !v)}
          className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-colors"
          style={{ border: `1.5px dashed ${ACCENT}`, color: ACCENT, background: "#EEF0FF" }}>
          {showAddMenu ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showAddMenu ? "Fermer" : "Ajouter un bloc"}
        </button>
        {showAddMenu && (
          <div className="rounded-2xl overflow-hidden"
            style={{ border: "1px solid #E5E5EA", background: "#fff" }}>
            <div className="grid grid-cols-3 gap-px p-1" style={{ background: "#E5E5EA" }}>
              {ADD_BLOCKS.map(({ type, label, Icon }) => (
                <button key={type} onClick={() => addBlock(type)}
                  className="flex flex-col items-center gap-2 rounded-xl px-2 py-3.5 text-center transition-colors hover:bg-[#EEF0FF] active:scale-95"
                  style={{ background: "#fff", minHeight: 72 }}>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: "#F2F2F7" }}>
                    <Icon className="h-4 w-4" style={{ color: ACCENT }} />
                  </div>
                  <span className="text-[11px] font-medium leading-tight" style={{ color: T.text }}>{label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── BlockEmailPreview ────────────────────────────────────────────────────────

export interface BlockEmailPreviewProps {
  blocks: Block[];
  campaignName?: string;
}

export function BlockEmailPreview({ blocks, campaignName = "" }: BlockEmailPreviewProps) {
  return (
    <div style={{ width: "100%", maxWidth: 320, background: "#fff", borderRadius: 16, overflow: "hidden", boxShadow: "0 4px 20px rgba(0,0,0,0.12)" }}>
      <div style={{ padding: "10px 14px 8px", background: "#F8F9FA", borderBottom: "1px solid #E5E5EA" }}>
        <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: "#1C1C1E" }}>{campaignName.trim() || "Nouveau message"}</p>
        <p style={{ margin: "2px 0 0", fontSize: 10, color: "#8E8E93" }}>Ma Boutique &lt;noreply@…&gt;</p>
      </div>
      <div style={{ padding: "16px 16px 20px" }}>
        {blocks.length === 0 ? (
          <p style={{ textAlign: "center", fontSize: 13, color: "#C7C7CC", padding: "20px 0" }}>
            Ajoutez des blocs dans le panneau gauche
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {blocks.map(b => <BlockPreview key={b.id} block={b} />)}
          </div>
        )}
      </div>
    </div>
  );
}
