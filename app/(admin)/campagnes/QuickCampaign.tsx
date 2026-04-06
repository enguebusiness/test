"use client";

import { useState, useEffect, useRef } from "react";
import {
  X, Plus, Trash2, ArrowUp, ArrowDown, Send,
  Image as ImageIcon, AlignLeft, AlignCenter, AlignRight,
  Mail, Bell, Upload, Check, ChevronDown, Search, Users,
} from "lucide-react";
import { SEGMENT_DEFS, type CustomSegmentDef } from "../segments/segment-definitions";
import { TemplatePickerModal } from "./TemplatePickerModal";

// ─── Types ──────────────────────────────────────────────────────────────────

type BlockType = "title" | "text" | "image" | "cta" | "spacer" | "separator" | "social_links" | "discount_code" | "reward_badge" | "smart_cta" | "columns" | "hero" | "product_grid";

interface TitleBlock  { type: "title";  id: string; level: "h1" | "h2"; text: string; align: "left" | "center" | "right"; color: string; }
interface TextBlock   { type: "text";   id: string; content: string; }
interface ImageBlock  { type: "image";  id: string; url: string; alt: string; ratio: "16/9" | "4/3" | "1/1"; caption: string; zoom?: number; offsetX?: number; offsetY?: number; }
interface CtaBlock    { type: "cta";    id: string; label: string; url: string; color: string; radius: number; align: "left" | "center" | "right"; }
interface SpacerBlock { type: "spacer"; id: string; height: number; }
interface SeparatorBlock   { type: "separator";   id: string; color: string; thickness: number; margin: number; lineStyle: "solid" | "dashed" | "dotted"; }
interface SocialLinksBlock { type: "social_links"; id: string; links: { platform: string; url: string }[]; align: "left" | "center" | "right"; size: number; }
interface DiscountCodeBlock { type: "discount_code"; id: string; title: string; code: string; description: string; bgColor: string; borderColor: string; codeColor: string; textColor: string; }
interface RewardBadgeBlock  { type: "reward_badge"; id: string; text: string; bgColor: string; textColor: string; }
interface SmartCtaBlock     { type: "smart_cta";    id: string; action: string; label: string; icon?: string; color: string; radius: number; align: "left" | "center" | "right"; }
type ColumnSide = { kind: "text"; content: string; color: string } | { kind: "image"; url: string; alt: string };
interface ColumnsBlock      { type: "columns"; id: string; left: ColumnSide; right: ColumnSide; bgColorLeft: string; bgColorRight: string; }
interface HeroBlock         { type: "hero"; id: string; imageUrl: string; eyebrow: string; title: string; ctaLabel: string; ctaUrl: string; ctaStyle: "outline" | "filled"; ctaColor: string; textColor: string; overlayColor: string; minHeight: number; }
interface ProductCard       { imageUrl: string; title: string; price: string; ctaLabel: string; ctaUrl: string; }
interface ProductGridBlock  { type: "product_grid"; id: string; cards: [ProductCard, ProductCard]; ctaBorderColor: string; ctaTextColor: string; bgColor: string; }
type Block = TitleBlock | TextBlock | ImageBlock | CtaBlock | SpacerBlock | SeparatorBlock | SocialLinksBlock | DiscountCodeBlock | RewardBadgeBlock | SmartCtaBlock | ColumnsBlock | HeroBlock | ProductGridBlock;

export interface SegmentCondition {
  type: "rfm" | "tag" | "product";
  value: string;
  label: string;
  icon: string;
}

export interface CustomerInfo {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
}

function customerDisplayName(c: CustomerInfo): string {
  const name = [c.first_name, c.last_name].filter(Boolean).join(" ");
  return name || c.email;
}

export interface QuickCampaignInitialData {
  campaignName?: string;
  emailSubject?: string;
  emailBlocks?: Block[];          // null = canal email ignoré
  applePush?: { title: string; body: string } | null;
  webPush?: { title: string; body: string } | null;
  segmentConditions?: SegmentCondition[];
  segmentOperators?: ("and" | "or")[];
  specificCustomers?: CustomerInfo[];
  // Legacy compat
  mode?: "email" | "wallet";
  blocks?: Block[];
  pushTitle?: string;
  pushBody?: string;
  channels?: string[];
}

interface Props {
  visitTags: string[];
  customSegments?: CustomSegmentDef[];
  onClose: () => void;
  onCreated: () => void;
  initialData?: QuickCampaignInitialData;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const ACCENT = "#5865F2";
const T = { text: "#1C1C1E", textTer: "#8E8E93" };

const BLOCK_LABELS: Record<BlockType, string> = {
  title: "Titre", text: "Texte", image: "Image", cta: "Bouton CTA", spacer: "Espaceur",
  separator: "Séparateur", social_links: "Réseaux sociaux", discount_code: "Code promo",
  reward_badge: "Badge récompense", smart_cta: "Bouton action", columns: "2 colonnes",
  hero: "Hero image", product_grid: "Grille produits",
};

const SOCIAL_COLORS: Record<string, string> = {
  instagram: "#E4405F", facebook: "#1877F2", tiktok: "#010101",
  youtube: "#FF0000", twitter: "#000000", pinterest: "#E60023",
  linkedin: "#0077B5", snapchat: "#FFFC00",
};
const SOCIAL_SVG: Record<string, string> = {
  instagram: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z",
  facebook:  "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z",
  tiktok:    "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z",
  youtube:   "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
  twitter:   "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
  pinterest: "M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z",
  linkedin:  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  snapchat:  "M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.12.063.275.11.44.108.165 0 .33-.045.45-.109.045-.024.09-.036.135-.036.15 0 .27.09.3.225.045.15-.06.3-.24.375-.015.006-.48.195-.945.195-.24 0-.555-.045-.87-.165l-.015.002c-.06 1.2-.285 2.67-.945 3.945.57.225 1.245.336 1.755.336.345 0 .66-.045.84-.12l.03-.012c.075-.03.15-.045.21-.045.255 0 .42.165.42.405 0 .12-.045.24-.135.315-.045.045-1.2 1.125-3.375 1.575-.12.63-.285 1.32-.525 2.01.51.435 1.365 1.23 1.365 1.98 0 .33-.12.615-.345.81-.24.21-.555.315-.855.315-.36 0-.72-.135-1.005-.375-.195-.165-.42-.255-.645-.255-.225 0-.45.09-.645.255-.285.24-.645.375-1.005.375-.3 0-.615-.105-.855-.315-.225-.195-.345-.48-.345-.81 0-.75.855-1.545 1.365-1.98-.24-.69-.405-1.38-.525-2.01-2.175-.45-3.33-1.53-3.375-1.575-.09-.075-.135-.195-.135-.315 0-.24.165-.405.42-.405.06 0 .135.015.21.045l.03.012c.18.075.495.12.84.12.51 0 1.185-.111 1.755-.336-.66-1.275-.885-2.745-.945-3.945l-.015-.002c-.315.12-.63.165-.87.165-.465 0-.93-.189-.945-.195-.18-.075-.285-.225-.24-.375.03-.135.15-.225.3-.225.045 0 .09.012.135.036.12.064.285.109.45.109.165.002.32-.045.44-.108-.008-.165-.018-.33-.03-.51l-.003-.06c-.104-1.628-.23-3.654.299-4.847C7.859 1.07 11.216.793 12.206.793z",
};

const BLOCK_DEFAULTS = {
  title:  { type: "title"  as const, level: "h1"    as const, text: "Votre titre", align: "left" as const, color: "#1C1C1E" },
  text:   { type: "text"   as const, content: "Bonjour {firstName},\n\nVotre message ici." },
  image:  { type: "image"  as const, url: "", alt: "", ratio: "16/9" as const, caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  cta:    { type: "cta"    as const, label: "Voir l'offre", url: "#", color: ACCENT, radius: 8, align: "center" as const },
  spacer: { type: "spacer" as const, height: 24 },
  separator: { type: "separator" as const, color: "#E5E5EA", thickness: 1, margin: 16, lineStyle: "solid" as const },
  social_links: { type: "social_links" as const, links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center" as const, size: 32 },
  discount_code: { type: "discount_code" as const, title: "Votre code exclusif", code: "CODE10", description: "Valable 30 jours", bgColor: "#F0F9FF", borderColor: "#BAE6FD", codeColor: "#1D4ED8", textColor: "#0C4A6E" },
  reward_badge: { type: "reward_badge" as const, text: "✅ {reward} DISPONIBLE", bgColor: "#F0FDF4", textColor: "#15803D" },
  smart_cta: { type: "smart_cta" as const, action: "optin", label: "", color: "#22C55E", radius: 8, align: "center" as const },
  columns: { type: "columns" as const, left: { kind: "text" as const, content: "Votre texte ici.", color: "#1C1C1E" }, right: { kind: "image" as const, url: "", alt: "" }, bgColorLeft: "#FFFFFF", bgColorRight: "#F5EFE6" },
  hero: { type: "hero" as const, imageUrl: "", eyebrow: "OFFRE LIMITÉE", title: "25 % DE RÉDUCTION", ctaLabel: "EN PROFITER", ctaUrl: "#", ctaStyle: "outline" as const, ctaColor: "#1C1C1E", textColor: "#1C1C1E", overlayColor: "rgba(255,255,255,0.15)", minHeight: 280 },
  product_grid: { type: "product_grid" as const, cards: [{ imageUrl: "", title: "Produit 1", price: "", ctaLabel: "Voir les détails", ctaUrl: "#" }, { imageUrl: "", title: "Produit 2", price: "", ctaLabel: "Voir les détails", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#D4A0A0", ctaTextColor: "#1C1C1E", bgColor: "#FFFFFF" },
};

const ADD_BLOCKS: { type: BlockType; label: string; icon: string }[] = [
  { type: "title",         label: "Titre",           icon: "T"  },
  { type: "text",          label: "Texte",           icon: "¶"  },
  { type: "image",         label: "Image",           icon: "🖼" },
  { type: "cta",           label: "Bouton CTA",      icon: "→"  },
  { type: "separator",     label: "Séparateur",      icon: "─"  },
  { type: "social_links",  label: "Réseaux sociaux", icon: "📱" },
  { type: "discount_code", label: "Code promo",      icon: "🎫" },
  { type: "spacer",        label: "Espaceur",        icon: "↕"  },
  { type: "reward_badge",  label: "Badge récompense", icon: "✅" },
  { type: "columns",       label: "2 colonnes",       icon: "⬜⬜" },
  { type: "hero",          label: "Hero image",       icon: "🌅" },
  { type: "product_grid",  label: "Grille produits",  icon: "🛍️" },
];

function genId() { return Math.random().toString(36).slice(2, 9); }

function injectVars(text: string) {
  return text
    .replace(/\{firstName\}/g, "Marie")
    .replace(/\{petName\}/g, "Luna")
    .replace(/\{shopName\}/g, "Ma Boutique")
    .replace(/\{points\}/g, "120")
    .replace(/\{reward\}/g, "Shampooing offert");
}

// ─── Block Preview ───────────────────────────────────────────────────────────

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
    return (
      <div>
        <div style={{ position: "relative", paddingTop: ratioMap[block.ratio], background: "#F2F2F7", borderRadius: 8, overflow: "hidden" }}>
          {block.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={block.url} alt={block.alt} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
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
  if (block.type === "spacer") {
    return <div style={{ height: block.height }} />;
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
        {block.links.map((link, i) => {
          const bg = SOCIAL_COLORS[link.platform] ?? "#888";
          const iconFill = link.platform === "snapchat" ? "#000000" : "#FFFFFF";
          const svgPath = SOCIAL_SVG[link.platform];
          return (
            <span key={i} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: block.size, height: block.size, borderRadius: "50%", background: bg, margin: "0 4px", flexShrink: 0 }}>
              {svgPath ? (
                <svg viewBox="0 0 24 24" width={block.size * 0.54} height={block.size * 0.54} fill={iconFill}>
                  <path d={svgPath} />
                </svg>
              ) : (
                <span style={{ color: iconFill, fontSize: block.size * 0.4, fontWeight: 700 }}>{link.platform[0]?.toUpperCase()}</span>
              )}
            </span>
          );
        })}
      </div>
    );
  }
  if (block.type === "discount_code") {
    return (
      <div style={{ borderRadius: 10, padding: "12px 14px", background: block.bgColor, border: `1.5px dashed ${block.borderColor}`, textAlign: "center" }}>
        {block.title && <p style={{ margin: "0 0 4px", fontSize: 10, fontWeight: 600, color: block.textColor, fontFamily: "Arial, sans-serif", textTransform: "uppercase", letterSpacing: "0.05em" }}>{block.title}</p>}
        <p style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 900, color: block.codeColor, fontFamily: "monospace", letterSpacing: "0.14em" }}>{block.code || "CODE"}</p>
        {block.description && <p style={{ margin: 0, fontSize: 10, color: block.textColor, fontFamily: "Arial, sans-serif", opacity: 0.75 }}>{block.description}</p>}
      </div>
    );
  }
  if (block.type === "reward_badge") {
    return (
      <div style={{ borderRadius: 8, padding: "7px 10px", background: block.bgColor, border: "1px solid rgba(0,0,0,0.06)" }}>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: block.textColor, fontFamily: "Arial, sans-serif" }}>
          {injectVars(block.text || "")}
        </p>
      </div>
    );
  }
  if (block.type === "hero") {
    return (
      <div style={{ position: "relative", minHeight: block.minHeight, borderRadius: 8, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 10, padding: "24px 20px", background: block.imageUrl ? undefined : "#E8D5D5" }}>
        {block.imageUrl && <img src={block.imageUrl} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
        <div style={{ position: "absolute", inset: 0, background: block.overlayColor }} />
        <div style={{ position: "relative", textAlign: "center", zIndex: 1 }}>
          {block.eyebrow && <p style={{ margin: "0 0 8px", fontSize: 10, fontWeight: 600, color: block.textColor, fontFamily: "Arial, sans-serif", letterSpacing: "0.14em", textTransform: "uppercase" }}>{injectVars(block.eyebrow)}</p>}
          <p style={{ margin: "0 0 14px", fontSize: 24, fontWeight: 900, color: block.textColor, fontFamily: "Arial, sans-serif", lineHeight: 1.1 }}>{injectVars(block.title)}</p>
          {block.ctaLabel && (
            <span style={{ display: "inline-block", padding: "9px 20px", fontSize: 12, fontWeight: 700, fontFamily: "Arial, sans-serif", letterSpacing: "0.06em",
              ...(block.ctaStyle === "outline" ? { border: `2px solid ${block.ctaColor}`, color: block.ctaColor, background: "rgba(255,255,255,0.25)", borderRadius: 4 } : { background: block.ctaColor, color: "#fff", borderRadius: 4 }) }}>
              {block.ctaLabel}
            </span>
          )}
        </div>
      </div>
    );
  }
  if (block.type === "product_grid") {
    return (
      <div style={{ display: "flex", gap: 8, background: block.bgColor, padding: "4px 0" }}>
        {block.cards.map((card, i) => (
          <div key={i} style={{ flex: 1, textAlign: "center" }}>
            <div style={{ position: "relative", paddingTop: "100%", background: "#F2F2F7", overflow: "hidden" }}>
              {card.imageUrl ? <img src={card.imageUrl} alt={card.title} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                : <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ color: "#C7C7CC" }}>🖼</span></div>}
            </div>
            <p style={{ margin: "6px 0 2px", fontSize: 11, fontWeight: 700, color: "#1C1C1E", fontFamily: "Arial, sans-serif" }}>{card.title}</p>
            {card.price && <p style={{ margin: "0 0 4px", fontSize: 11, color: "#8E8E93", fontFamily: "Arial, sans-serif" }}>{card.price}</p>}
            <span style={{ display: "inline-block", border: `1.5px solid ${block.ctaBorderColor}`, color: block.ctaTextColor, padding: "5px 10px", fontSize: 10, fontWeight: 600, borderRadius: 4 }}>{card.ctaLabel}</span>
          </div>
        ))}
      </div>
    );
  }
  if (block.type === "columns") {
    const renderSide = (side: ColumnSide, bg: string) => (
      <div style={{ flex: 1, background: bg, overflow: "hidden", minHeight: 60 }}>
        {side.kind === "text" ? (
          <p style={{ margin: 0, padding: "10px 8px", fontSize: 11, color: side.color, fontFamily: "Arial, sans-serif", lineHeight: 1.5, whiteSpace: "pre-line" }}>
            {injectVars(side.content) || <span style={{ color: "#C7C7CC" }}>Texte…</span>}
          </p>
        ) : side.url ? (
          <img src={side.url} alt={side.alt} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        ) : (
          <div style={{ height: 60, display: "flex", alignItems: "center", justifyContent: "center", background: "#F2F2F7" }}>
            <span style={{ fontSize: 16, color: "#C7C7CC" }}>🖼</span>
          </div>
        )}
      </div>
    );
    return (
      <div style={{ display: "flex", borderRadius: 6, overflow: "hidden" }}>
        {renderSide(block.left, block.bgColorLeft)}
        {renderSide(block.right, block.bgColorRight)}
      </div>
    );
  }
  if (block.type === "smart_cta") {
    const defaultIcons: Record<string, string> = { optin: "✅", apple_wallet: "🍎", google_wallet: "🤖", web_push: "🔔" };
    const icon = block.icon !== undefined ? block.icon : (defaultIcons[block.action] ?? "");
    const label = block.label || "Action";
    return (
      <div style={{ textAlign: block.align }}>
        <span style={{ display: "inline-block", background: block.color, color: "#fff", padding: "10px 22px", borderRadius: block.radius, fontSize: 13, fontWeight: 700, fontFamily: "Arial, sans-serif" }}>
          {icon ? `${icon} ` : ""}{label}
        </span>
      </div>
    );
  }
  return null;
}

// ─── Image Block Editor ──────────────────────────────────────────────────────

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
    const overflow = zoom - 1;
    if (overflow < 0.01) return;
    const newOx = Math.max(0, Math.min(100, dragRef.current.ox - (dx / (overflow * previewW)) * 100));
    const newOy = Math.max(0, Math.min(100, dragRef.current.oy - (dy / (overflow * previewH)) * 100));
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
            <p className="text-xs" style={{ color: "#8E8E93" }}>Changer l&apos;image</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <Upload style={{ height: 18, width: 18, color: "#AEAEB2" }} />
            <p className="text-xs" style={{ color: "#AEAEB2" }}>Uploader une image</p>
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
          <p className="text-xs" style={{ color: "#8E8E93" }}>
            Cadrage <span style={{ color: "#AEAEB2" }}>· glisser pour déplacer</span>
          </p>
          <div
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
            className="rounded-xl overflow-hidden select-none"
            style={{
              width: previewW,
              height: previewH,
              backgroundImage: `url(${block.url})`,
              backgroundSize: `${zoom * 100}%`,
              backgroundPosition: `${offsetX}% ${offsetY}%`,
              backgroundRepeat: "no-repeat",
              cursor: zoom > 1.01 ? "grab" : "default",
              border: "1px solid #E5E5EA",
            }}
          />
          {/* Zoom slider */}
          <div className="flex items-center gap-2">
            <span className="text-sm">🔍</span>
            <input
              type="range" min={100} max={300} step={5}
              value={Math.round(zoom * 100)}
              onChange={e => onChange({ ...block, zoom: Number(e.target.value) / 100 })}
              className="flex-1 accent-[#5865F2]"
            />
            <span className="text-xs w-9 text-right tabular-nums" style={{ color: T.textTer }}>
              {Math.round(zoom * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Block Editor ────────────────────────────────────────────────────────────

function BlockEditor({ block, onChange }: { block: Block; onChange: (b: Block) => void }) {
  const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text };
  const inputClass = "w-full rounded-lg px-3 py-2 text-sm outline-none";
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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

  const insertVar = (tag: string) => {
    const el = textareaRef.current;
    if (block.type !== "text") return;
    if (!el) { onChange({ ...block, content: (block as { content: string }).content + tag }); return; }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const content = (block as { content: string }).content;
    const next = content.slice(0, start) + tag + content.slice(end);
    onChange({ ...block, content: next } as Block);
    setTimeout(() => { el.focus(); el.setSelectionRange(start + tag.length, start + tag.length); }, 0);
  };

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
      <div className="space-y-1.5 pt-2">
        <textarea ref={textareaRef} value={block.content} onChange={e => onChange({ ...block, content: e.target.value })}
          rows={4} placeholder="Texte…"
          className="w-full rounded-lg px-3 py-2 text-sm outline-none resize-none" style={inputStyle} />
        <div className="flex flex-wrap gap-1">
          {["{firstName}", "{shopName}", "{points}", "{reward}"].map(tag => (
            <button key={tag} onClick={() => insertVar(tag)}
              className="rounded-md px-1.5 py-0.5 text-[10px] font-mono font-semibold"
              style={{ background: "#EEF0FF", color: ACCENT }}>
              {tag}
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (block.type === "image") return <ImageBlockEditor block={block} onChange={onChange} />;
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
          <span className="text-xs shrink-0 w-8" style={{ color: T.textTer }}>{block.radius}px</span>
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
          <span className="text-xs" style={{ color: T.textTer }}>Couleur</span>
          <input type="color" value={block.color} onChange={e => onChange({ ...block, color: e.target.value })}
            className="h-7 w-7 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
          <span className="text-xs ml-2" style={{ color: T.textTer }}>Épaisseur</span>
          <input type="range" min={1} max={6} value={block.thickness}
            onChange={e => onChange({ ...block, thickness: Number(e.target.value) })} className="flex-1" />
          <span className="text-xs w-5" style={{ color: T.textTer }}>{block.thickness}px</span>
        </div>
        <div className="flex gap-1.5">
          {(["solid", "dashed", "dotted"] as const).map(s => (
            <button key={s} onClick={() => onChange({ ...block, lineStyle: s })}
              className="flex-1 rounded-lg py-1 text-[11px] font-semibold"
              style={block.lineStyle === s ? { background: ACCENT, color: "#fff" } : { background: "#E5E5EA", color: T.text }}>
              {s === "solid" ? "Plein" : s === "dashed" ? "Tirets" : "Points"}
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (block.type === "discount_code") {
    return (
      <div className="space-y-2 pt-2">
        <input type="text" value={block.title} onChange={e => onChange({ ...block, title: e.target.value })}
          placeholder="Titre" className={inputClass} style={inputStyle} />
        <input type="text" value={block.code} onChange={e => onChange({ ...block, code: e.target.value.toUpperCase() })}
          placeholder="CODE" className="w-full rounded-lg px-3 py-2 text-sm font-mono font-bold tracking-widest outline-none" style={inputStyle} />
        <input type="text" value={block.description} onChange={e => onChange({ ...block, description: e.target.value })}
          placeholder="Conditions…" className={inputClass} style={inputStyle} />
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1"><span className="text-[10px]" style={{ color: T.textTer }}>Fond</span>
            <input type="color" value={block.bgColor} onChange={e => onChange({ ...block, bgColor: e.target.value })} className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} /></div>
          <div className="flex items-center gap-1"><span className="text-[10px]" style={{ color: T.textTer }}>Code</span>
            <input type="color" value={block.codeColor} onChange={e => onChange({ ...block, codeColor: e.target.value })} className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} /></div>
          <div className="flex items-center gap-1"><span className="text-[10px]" style={{ color: T.textTer }}>Bord.</span>
            <input type="color" value={block.borderColor} onChange={e => onChange({ ...block, borderColor: e.target.value })} className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} /></div>
        </div>
      </div>
    );
  }
  if (block.type === "social_links") {
    return (
      <div className="space-y-2 pt-2">
        {block.links.map((link, i) => (
          <input key={link.platform} type="url" value={link.url}
            onChange={e => onChange({ ...block, links: block.links.map((l, j) => j === i ? { ...l, url: e.target.value } : l) })}
            placeholder={`URL ${link.platform}`} className={inputClass} style={inputStyle} />
        ))}
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: T.textTer }}>Taille</span>
          <input type="range" min={20} max={48} step={4} value={block.size}
            onChange={e => onChange({ ...block, size: Number(e.target.value) })} className="flex-1" />
          <span className="text-xs w-8" style={{ color: T.textTer }}>{block.size}px</span>
        </div>
      </div>
    );
  }
  if (block.type === "reward_badge") {
    return (
      <div className="space-y-2 pt-2">
        <input type="text" value={block.text} onChange={e => onChange({ ...block, text: e.target.value })}
          placeholder="✅ {reward} DISPONIBLE" className={inputClass} style={inputStyle} />
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1"><span className="text-[10px]" style={{ color: T.textTer }}>Fond</span>
            <input type="color" value={block.bgColor} onChange={e => onChange({ ...block, bgColor: e.target.value })} className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} /></div>
          <div className="flex items-center gap-1"><span className="text-[10px]" style={{ color: T.textTer }}>Texte</span>
            <input type="color" value={block.textColor} onChange={e => onChange({ ...block, textColor: e.target.value })} className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} /></div>
        </div>
      </div>
    );
  }
  if (block.type === "smart_cta") {
    const defaultIcons: Record<string, string> = { optin: "✅", apple_wallet: "🍎", google_wallet: "🤖", web_push: "🔔" };
    return (
      <div className="space-y-2 pt-2">
        <input type="text" value={block.label} onChange={e => onChange({ ...block, label: e.target.value })}
          placeholder="Texte du bouton" className={inputClass} style={inputStyle} />
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={block.icon !== undefined ? block.icon : (defaultIcons[block.action] ?? "")}
            onChange={e => onChange({ ...block, icon: e.target.value })}
            placeholder="Emoji"
            className={inputClass}
            style={{ ...inputStyle, width: 52, textAlign: "center", fontSize: 16 }}
          />
          <button onClick={() => onChange({ ...block, icon: "" })} className="text-xs px-2 py-1 rounded-lg" style={{ background: "#F2F2F7", color: "#8E8E93" }}>Supprimer</button>
          <button onClick={() => onChange({ ...block, icon: undefined })} className="text-xs px-2 py-1 rounded-lg" style={{ background: "#F2F2F7", color: "#8E8E93" }}>Défaut</button>
        </div>
        <div className="flex items-center gap-2">
          <input type="color" value={block.color} onChange={e => onChange({ ...block, color: e.target.value })}
            className="h-7 w-7 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
          <input type="range" min={0} max={50} value={block.radius}
            onChange={e => onChange({ ...block, radius: Number(e.target.value) })} className="flex-1" />
          <span className="text-xs w-8" style={{ color: T.textTer }}>{block.radius}px</span>
        </div>
      </div>
    );
  }
  if (block.type === "hero") {
    return (
      <div className="space-y-2 pt-2">
        <input type="text" value={block.eyebrow} onChange={e => onChange({ ...block, eyebrow: e.target.value })}
          placeholder="SOUS-TITRE UPPERCASE" className="w-full rounded-lg px-3 py-1.5 text-xs outline-none uppercase tracking-widest" style={inputStyle} />
        <input type="text" value={block.title} onChange={e => onChange({ ...block, title: e.target.value })}
          placeholder="Grand titre" className="w-full rounded-lg px-3 py-2 text-sm font-bold outline-none" style={inputStyle} />
        <input type="text" value={block.ctaLabel} onChange={e => onChange({ ...block, ctaLabel: e.target.value })}
          placeholder="Texte bouton" className="w-full rounded-lg px-3 py-1.5 text-sm outline-none" style={inputStyle} />
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1"><span className="text-[10px]" style={{ color: T.textTer }}>Texte</span>
            <input type="color" value={block.textColor} onChange={e => onChange({ ...block, textColor: e.target.value })} className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} /></div>
          <div className="flex items-center gap-1"><span className="text-[10px]" style={{ color: T.textTer }}>Bouton</span>
            <input type="color" value={block.ctaColor} onChange={e => onChange({ ...block, ctaColor: e.target.value })} className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} /></div>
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
        <p className="text-[10px]" style={{ color: "#AEAEB2" }}>Pour changer l'image de fond, utilisez l'éditeur de modèles avancé.</p>
      </div>
    );
  }
  if (block.type === "product_grid") {
    const updateCard = (idx: 0 | 1, patch: Partial<ProductCard>) => {
      const cards = [...block.cards] as [ProductCard, ProductCard];
      cards[idx] = { ...cards[idx], ...patch };
      onChange({ ...block, cards });
    };
    return (
      <div className="space-y-2 pt-2">
        {([0, 1] as const).map(i => (
          <div key={i} className="space-y-1 rounded-lg p-2" style={{ background: "#F8F9FA" }}>
            <p className="text-[10px] font-semibold" style={{ color: T.textTer }}>Produit {i + 1}</p>
            <input type="text" value={block.cards[i].title} onChange={e => updateCard(i, { title: e.target.value })}
              placeholder="Nom du produit" className="w-full rounded px-2 py-1 text-xs outline-none" style={inputStyle} />
            <input type="text" value={block.cards[i].price} onChange={e => updateCard(i, { price: e.target.value })}
              placeholder="Prix (ex: 29,90 €)" className="w-full rounded px-2 py-1 text-xs outline-none" style={inputStyle} />
            <input type="text" value={block.cards[i].ctaLabel} onChange={e => updateCard(i, { ctaLabel: e.target.value })}
              placeholder="Texte du bouton" className="w-full rounded px-2 py-1 text-xs outline-none" style={inputStyle} />
          </div>
        ))}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1"><span className="text-[10px]" style={{ color: T.textTer }}>Bouton</span>
            <input type="color" value={block.ctaBorderColor} onChange={e => onChange({ ...block, ctaBorderColor: e.target.value })} className="h-6 w-6 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} /></div>
        </div>
      </div>
    );
  }
  if (block.type === "columns") {
    const updateSide = (side: "left" | "right", patch: Partial<ColumnSide>) =>
      onChange({ ...block, [side]: { ...block[side], ...patch } } as Block);
    return (
      <div className="space-y-3 pt-2">
        {(["left", "right"] as const).map(side => {
          const s = block[side];
          const label = side === "left" ? "Gauche" : "Droite";
          return (
            <div key={side} className="space-y-1.5 rounded-lg p-2" style={{ background: "#F8F9FA" }}>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-semibold" style={{ color: T.textTer }}>{label}</span>
                <div className="flex gap-1 ml-auto">
                  {(["text", "image"] as const).map(k => (
                    <button key={k} onClick={() => updateSide(side, k === "text" ? { kind: "text", content: "", color: "#1C1C1E" } : { kind: "image", url: "", alt: "" } as Partial<ColumnSide>)}
                      className="rounded px-2 py-0.5 text-[10px] font-semibold"
                      style={s.kind === k ? { background: ACCENT, color: "#fff" } : { background: "#E5E5EA", color: T.text }}>
                      {k === "text" ? "Texte" : "Image"}
                    </button>
                  ))}
                </div>
              </div>
              {s.kind === "text" ? (
                <textarea value={s.content} onChange={e => updateSide(side, { content: e.target.value } as Partial<ColumnSide>)}
                  rows={2} placeholder="Texte…" className="w-full rounded px-2 py-1 text-xs outline-none resize-none" style={inputStyle} />
              ) : (
                <p className="text-[10px]" style={{ color: T.textTer }}>URL image : chargez via l'éditeur de modèles</p>
              )}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px]" style={{ color: T.textTer }}>Fond</span>
                <input type="color" value={side === "left" ? block.bgColorLeft : block.bgColorRight}
                  onChange={e => onChange({ ...block, [side === "left" ? "bgColorLeft" : "bgColorRight"]: e.target.value } as Block)}
                  className="h-5 w-5 rounded cursor-pointer" style={{ padding: "1px", border: "1px solid #E5E5EA" }} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  return null;
}

// ─── Block Row ───────────────────────────────────────────────────────────────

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
    block.type === "cta"   && block.label ? ` — ${block.label}` : "";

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

// ─── Email Preview ───────────────────────────────────────────────────────────

function EmailPreview({ blocks, campaignName }: { blocks: Block[]; campaignName: string }) {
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

// ─── Wallet Push Preview ─────────────────────────────────────────────────────

function WalletPushPreview({ pushTitle, pushBody }: { pushTitle: string; pushBody: string }) {
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return (
    <div style={{ width: "100%", maxWidth: 320, background: "#1C1C1E", borderRadius: 40, overflow: "hidden", boxShadow: "0 8px 40px rgba(0,0,0,0.4)", padding: "40px 20px 28px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, padding: "0 4px" }}>
        <span style={{ color: "#fff", fontSize: 13, fontWeight: 600, fontFamily: "system-ui, sans-serif" }}>9:41</span>
        <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "system-ui, sans-serif" }}>●●● 100%</span>
      </div>
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <p style={{ margin: 0, color: "#fff", fontSize: 60, fontWeight: 200, fontFamily: "system-ui, sans-serif", letterSpacing: -2, lineHeight: 1 }}>9:41</p>
        <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.55)", fontSize: 14, fontFamily: "system-ui, sans-serif" }}>{today}</p>
      </div>
      <div style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(20px)", borderRadius: 16, padding: "12px 14px", border: "1px solid rgba(255,255,255,0.18)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: ACCENT, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 18 }}>🎁</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif" }}>Ma Boutique</p>
              <p style={{ margin: 0, fontSize: 10, color: "rgba(255,255,255,0.45)", fontFamily: "system-ui, sans-serif" }}>À l&apos;instant</p>
            </div>
            <p style={{ margin: "3px 0 0", fontSize: 13, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif", lineHeight: 1.3 }}>
              {injectVars(pushTitle) || <span style={{ color: "rgba(255,255,255,0.35)" }}>Titre de la notification</span>}
            </p>
            {pushBody && <p style={{ margin: "3px 0 0", fontSize: 12, color: "rgba(255,255,255,0.72)", fontFamily: "system-ui, sans-serif", lineHeight: 1.4 }}>{injectVars(pushBody)}</p>}
          </div>
        </div>
      </div>
      <div style={{ width: 120, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.35)", margin: "24px auto 0" }} />
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** "Prêt-à-porter > Bas > Jupes" → { path: "Prêt-à-porter > Bas", leaf: "Jupes" } */
function splitTagLabel(tag: string): { path: string; leaf: string } {
  const parts = tag.split(" > ").map(s => s.trim()).filter(Boolean);
  if (parts.length <= 1) return { path: "", leaf: tag };
  return { path: parts.slice(0, -1).join(" > "), leaf: parts[parts.length - 1] };
}

// ─── Compound Segment Builder ─────────────────────────────────────────────────

function SegmentBuilder({
  conditions, operators, visitTags, customSegments, posProducts,
  onChange, onOperatorToggle, estimate, estimating,
}: {
  conditions: SegmentCondition[];
  operators: ("and" | "or")[];   // length = conditions.length - 1, one per gap
  visitTags: string[];
  customSegments: CustomSegmentDef[];
  posProducts: string[];
  onChange: (c: SegmentCondition[], ops: ("and" | "or")[]) => void;
  onOperatorToggle: (gapIndex: number) => void;
  estimate: number | null;
  estimating: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  // Close picker on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const addCondition = (c: SegmentCondition) => {
    if (conditions.some(x => x.type === c.type && x.value === c.value)) return;
    // Inherit the last operator as default for the new gap
    const newOps = [...operators, operators[operators.length - 1] ?? "and"];
    onChange([...conditions, c], newOps);
    setOpen(false);
  };

  const remove = (idx: number) => {
    const newConds = conditions.filter((_, i) => i !== idx);
    // Remove the operator at gap idx (or idx-1 if last)
    const newOps = operators.filter((_, i) => i !== (idx === 0 ? 0 : idx - 1)).slice(0, newConds.length - 1);
    onChange(newConds, newOps);
  };

  const existingKeys = new Set(conditions.map(c => `${c.type}:${c.value}`));

  return (
    <div>
      <p className="text-xs font-semibold mb-2" style={{ color: T.textTer }}>Audience</p>

      {/* Pills with inline operators between them */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        {conditions.length === 0 ? (
          <span className="rounded-full px-2.5 py-1 text-xs font-semibold"
            style={{ background: "#F2F2F7", color: T.textTer }}>
            👥 Tous les clients
          </span>
        ) : (
          conditions.map((c, i) => {
            const leaf = c.type === "tag" ? splitTagLabel(c.label).leaf : c.label;
            const op = operators[i - 1]; // operator BEFORE this condition
            return (
              <span key={i} className="contents">
                {/* Inline operator badge between conditions */}
                {i > 0 && (
                  <button
                    onClick={() => onOperatorToggle(i - 1)}
                    className="rounded-full px-2 py-0.5 text-xs font-black uppercase tracking-wide transition-all hover:opacity-80 active:scale-95"
                    style={op === "and"
                      ? { background: ACCENT, color: "#fff" }
                      : { background: "#34C759", color: "#fff" }}
                    title="Cliquer pour basculer ET / OU"
                  >
                    {op === "and" ? "ET" : "OU"}
                  </button>
                )}
                <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
                  style={{ background: c.type === "tag" ? "#F0FDF4" : c.type === "product" ? "#FFF7ED" : "#EEF0FF", color: c.type === "tag" ? "#15803D" : c.type === "product" ? "#C2410C" : ACCENT }}>
                  {c.icon} {leaf}
                  <button onClick={() => remove(i)} className="ml-0.5 text-sm leading-none hover:opacity-60">×</button>
                </span>
              </span>
            );
          })
        )}

        {/* Add condition button */}
        <div className="relative" ref={pickerRef}>
          <button onClick={() => setOpen(v => !v)}
            className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
            style={{ background: open ? ACCENT : "#F2F2F7", color: open ? "#fff" : T.textTer, border: "1px dashed #C7C7CC" }}>
            <Plus className="h-3 w-3" /> Filtre
          </button>

          {open && (
            <div className="absolute left-0 top-full z-30 mt-1 w-72 rounded-xl overflow-hidden"
              style={{ border: "1px solid #E5E5EA", background: "#FFFFFF", boxShadow: "0 4px 16px rgba(0,0,0,0.10)" }}>
              <div className="p-3 space-y-3 max-h-72 overflow-y-auto">

                {/* Predefined segments */}
                <div>
                  <p className="text-xs font-bold tracking-wide mb-1.5" style={{ color: T.textTer }}>SEGMENTS</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SEGMENT_DEFS.map(s => {
                      const key = `rfm:${s.id}`;
                      const already = existingKeys.has(key);
                      return (
                        <button key={s.id}
                          onClick={() => !already && addCondition({ type: "rfm", value: s.id, label: s.label, icon: s.icon })}
                          className="rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
                          style={already
                            ? { background: "#EEF0FF", color: ACCENT, opacity: 0.5, cursor: "default" }
                            : { background: "#F2F2F7", color: T.text }}>
                          {s.icon} {s.label}
                          {already && <Check className="inline h-3 w-3 ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom segments */}
                {customSegments.length > 0 && (
                  <div>
                    <p className="text-xs font-bold tracking-wide mb-1.5" style={{ color: T.textTer }}>MES SEGMENTS</p>
                    <div className="flex flex-wrap gap-1.5">
                      {customSegments.map(s => {
                        const key = `rfm:custom_segment:${s.id}`;
                        const already = existingKeys.has(key);
                        return (
                          <button key={s.id}
                            onClick={() => !already && addCondition({ type: "rfm", value: `custom_segment:${s.id}`, label: s.label, icon: s.icon })}
                            className="rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
                            style={already
                              ? { background: s.badgeBg, color: s.badgeColor, opacity: 0.5, cursor: "default" }
                              : { background: s.badgeBg, color: s.badgeColor }}>
                            {s.icon} {s.label}
                            {already && <Check className="inline h-3 w-3 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Tag affinities */}
                {visitTags.length > 0 && (
                  <div>
                    <p className="text-xs font-bold tracking-wide mb-1.5" style={{ color: T.textTer }}>AFFINITÉ CATÉGORIE</p>
                    <div className="flex flex-wrap gap-1.5">
                      {visitTags.map(tag => {
                        const key = `tag:${tag}`;
                        const already = existingKeys.has(key);
                        const { leaf } = splitTagLabel(tag);
                        return (
                          <button key={tag}
                            onClick={() => !already && addCondition({ type: "tag", value: tag, label: tag, icon: "🏷️" })}
                            className="rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
                            style={already
                              ? { background: "#F0FDF4", color: "#15803D", opacity: 0.5, cursor: "default" }
                              : { background: "#F2F2F7", color: T.text }}>
                            🏷️ {leaf}
                            {already && <Check className="inline h-3 w-3 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Articles SumUp */}
                {posProducts.length > 0 && (
                  <div>
                    <p className="text-xs font-bold tracking-wide mb-1.5" style={{ color: T.textTer }}>A ACHETÉ L'ARTICLE</p>
                    <div className="flex flex-wrap gap-1.5">
                      {posProducts.map(product => {
                        const key = `product:${product}`;
                        const already = existingKeys.has(key);
                        return (
                          <button key={product}
                            onClick={() => !already && addCondition({ type: "product", value: product, label: product, icon: "🛍️" })}
                            className="rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
                            style={already
                              ? { background: "#FFF7ED", color: "#C2410C", opacity: 0.5, cursor: "default" }
                              : { background: "#F2F2F7", color: T.text }}>
                            🛍️ {product}
                            {already && <Check className="inline h-3 w-3 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
              <button onClick={() => setOpen(false)}
                className="w-full py-2 text-xs text-center"
                style={{ borderTop: "1px solid #F2F2F7", color: T.textTer }}>
                Fermer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Hint when 2+ conditions */}
      {conditions.length >= 2 && (
        <p className="text-xs mb-1.5" style={{ color: "#AEAEB2" }}>
          Cliquez sur ET / OU pour changer la logique entre deux filtres.
        </p>
      )}

      {/* Estimate */}
      <p className="text-xs" style={{ color: ACCENT, minHeight: 16 }}>
        {estimating ? "Calcul…" : estimate !== null
          ? `≈ ${estimate} client${estimate > 1 ? "s" : ""} ciblé${estimate > 1 ? "s" : ""}`
          : ""}
      </p>
    </div>
  );
}

// ─── Customer Selector ────────────────────────────────────────────────────────

function CustomerSelector({
  selected, onAdd, onRemove,
}: {
  selected: CustomerInfo[];
  onAdd: (c: CustomerInfo) => void;
  onRemove: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CustomerInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedIds = new Set(selected.map(c => c.id));

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (query.trim().length < 2) { setResults([]); return; }
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/customers?q=${encodeURIComponent(query)}&limit=8`);
        const data = await res.json() as { customers: CustomerInfo[] };
        setResults((data.customers ?? []).filter(c => !selectedIds.has(c.id)));
      } catch { /* ignore */ }
      setLoading(false);
    }, 280);
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-2">
      {/* Pills clients sélectionnés */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map(c => (
            <span
              key={c.id}
              className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
              style={{ background: "#EEF0FF", color: ACCENT }}
            >
              👤 {customerDisplayName(c)}
              <button
                onClick={() => onRemove(c.id)}
                className="ml-0.5 text-sm leading-none hover:opacity-60"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Champ de recherche */}
      <div className="relative">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5"
            style={{ color: T.textTer }}
          />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Rechercher par nom ou email…"
            className="w-full rounded-xl py-2.5 pl-8 pr-9 text-sm outline-none"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
          />
          {loading && (
            <div
              className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin rounded-full border-2 border-t-transparent"
              style={{ borderColor: "#E5E5EA", borderTopColor: ACCENT }}
            />
          )}
        </div>

        {/* Dropdown résultats */}
        {results.length > 0 && (
          <div
            className="absolute left-0 right-0 top-full z-30 mt-1 rounded-xl overflow-hidden"
            style={{ border: "1px solid #E5E5EA", background: "#FFFFFF", boxShadow: "0 4px 16px rgba(0,0,0,0.10)" }}
          >
            {results.map(c => (
              <button
                key={c.id}
                onClick={() => { onAdd(c); setQuery(""); setResults([]); }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#F8F9FA]"
              >
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{ background: "#EEF0FF", color: ACCENT }}
                >
                  {(c.first_name?.[0] ?? c.email[0] ?? "?").toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate" style={{ color: T.text }}>
                    {customerDisplayName(c)}
                  </p>
                  <p className="text-xs truncate" style={{ color: T.textTer }}>{c.email}</p>
                </div>
                <Plus className="h-3.5 w-3.5 shrink-0" style={{ color: ACCENT }} />
              </button>
            ))}
          </div>
        )}
      </div>

      {selected.length === 0 && (
        <p className="text-xs" style={{ color: "#AEAEB2" }}>
          Tapez au moins 2 caractères pour chercher un client.
        </p>
      )}
    </div>
  );
}

// ─── Layout Components (module-level to avoid focus loss on re-render) ────────

function StepProgressBar({ current }: { current: 1 | 2 | 3 }) {
  const steps = [
    { n: 1, label: "Email" },
    { n: 2, label: "Apple" },
    { n: 3, label: "Web" },
  ];
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      {steps.map((s, i) => (
        <span key={s.n} className="contents">
          {i > 0 && (
            <div className="h-px w-8" style={{ background: current > s.n - 1 ? ACCENT : "#E5E5EA" }} />
          )}
          <div
            className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={
              s.n === current
                ? { background: ACCENT, color: "#fff" }
                : s.n < current
                  ? { background: "#EEF0FF", color: ACCENT }
                  : { background: "#F2F2F7", color: T.textTer }
            }
          >
            {s.n < current && <Check className="h-3 w-3" />}
            {s.label}
          </div>
        </span>
      ))}
    </div>
  );
}

function FullScreenShell({ children, onClose, campaignName }: { children: React.ReactNode; onClose: () => void; campaignName: string }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "#F5F5F5" }}>
      {/* Top bar */}
      <div className="flex items-center gap-3 px-5 py-3 shrink-0"
        style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E5EA" }}>
        <button onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          style={{ background: "#F2F2F7" }}>
          <X className="h-4 w-4" style={{ color: T.textTer }} />
        </button>
        <p className="flex-1 text-sm font-semibold truncate" style={{ color: T.text }}>
          {campaignName.trim() || "Nouvelle campagne"}
        </p>
      </div>
      {children}
    </div>
  );
}

function CenteredBody({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-start justify-center overflow-y-auto py-10 px-4">
      <div className="w-full max-w-2xl">
        {children}
      </div>
    </div>
  );
}

function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4"
      style={{ background: "#FFFFFF", borderTop: "1px solid #E5E5EA" }}>
      {children}
    </div>
  );
}

function BtnBack({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold"
      style={{ background: "#F2F2F7", color: T.text }}>
      ← Retour
    </button>
  );
}

function BtnSkip({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="rounded-xl px-4 py-2 text-sm font-semibold"
      style={{ color: T.textTer }}>
      Passer cette étape
    </button>
  );
}

function BtnNext({ onClick, label = "Continuer →" }: { onClick: () => void; label?: string }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white"
      style={{ background: "#34C759" }}>
      {label}
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function QuickCampaign({ visitTags, customSegments = [], onClose, onCreated, initialData }: Props) {
  const [step, setStep] = useState(0); // 0=audience, 1=email, 2=apple, 3=web, 4=summary
  const [campaignName, setCampaignName] = useState(initialData?.campaignName ?? "");

  // Email
  const [emailSubject, setEmailSubject] = useState(initialData?.emailSubject ?? "");
  const [emailBlocks, setEmailBlocks] = useState<Block[]>(
    initialData?.emailBlocks ?? initialData?.blocks ??
    [{ type: "text", id: genId(), content: "Bonjour {firstName},\n\nVotre message ici." }]
  );
  const [emailEnabled, setEmailEnabled] = useState(
    initialData?.emailBlocks != null || initialData?.blocks != null || !initialData?.mode || initialData.mode === "email"
  );
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  // Auto-open template picker on first entry of step 1 (only for new campaigns without pre-filled blocks)
  const isNewCampaign = initialData?.emailBlocks == null && initialData?.blocks == null;
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const templatePickerAutoShown = useRef(false);
  const [templateLoaded, setTemplateLoaded] = useState(false);

  // Undo bloc supprimé
  const [lastDeleted, setLastDeleted] = useState<{ block: Block; idx: number } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Apple push
  const [applePushEnabled, setApplePushEnabled] = useState(initialData?.applePush != null || initialData?.pushTitle != null);
  const [appleTitle, setAppleTitle] = useState(initialData?.applePush?.title ?? initialData?.pushTitle ?? "");
  const [appleBody, setAppleBody] = useState(initialData?.applePush?.body ?? initialData?.pushBody ?? "");

  // Web push
  const [webPushEnabled, setWebPushEnabled] = useState(initialData?.webPush != null);
  const [webTitle, setWebTitle] = useState(initialData?.webPush?.title ?? "");
  const [webBody, setWebBody] = useState(initialData?.webPush?.body ?? "");

  // Audience
  const [segmentConditions, setSegmentConditions] = useState<SegmentCondition[]>(initialData?.segmentConditions ?? []);
  const [segmentOperators, setSegmentOperators] = useState<("and" | "or")[]>(initialData?.segmentOperators ?? []);
  const [targeting, setTargeting] = useState<"segment" | "specific">(
    (initialData?.specificCustomers?.length ?? 0) > 0 ? "specific" : "segment"
  );
  const [specificCustomers, setSpecificCustomers] = useState<CustomerInfo[]>(initialData?.specificCustomers ?? []);
  const [estimate, setEstimate] = useState<number | null>(null);
  const [estimating, setEstimating] = useState(false);

  // Channel availability (checked at mount via preview API)
  const [channelsAvailable, setChannelsAvailable] = useState<{ apple: boolean; web: boolean }>({ apple: true, web: true });

  // Articles SumUp (chargés au mount)
  const [posProducts, setPosProducts] = useState<string[]>([]);

  // Summary / send
  const [channelPreview, setChannelPreview] = useState<{
    total: number; email: number; apple: number; web: number; none: number;
  } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [sentTotal, setSentTotal] = useState(0);

  // ── Helpers ──────────────────────────────────────────────────────────────

  const effectiveOperator = (ops: ("and" | "or")[]): "and" | "or" => {
    const orCount = ops.filter(o => o === "or").length;
    return orCount > ops.length / 2 ? "or" : "and";
  };

  const fetchEstimate = (conditions: SegmentCondition[], ops: ("and" | "or")[]) => {
    setEstimating(true);
    if (conditions.length === 0) {
      fetch("/api/admin/campaigns/estimate?segment=tous")
        .then(r => r.json())
        .then((d: { count: number }) => { setEstimate(d.count); setEstimating(false); })
        .catch(() => setEstimating(false));
      return;
    }
    fetch("/api/admin/campaigns/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conditions: conditions.map(c => ({ type: c.type, value: c.value })),
        operator: effectiveOperator(ops),
      }),
    })
      .then(r => r.json())
      .then((d: { count: number }) => { setEstimate(d.count); setEstimating(false); })
      .catch(() => setEstimating(false));
  };

  useEffect(() => {
    fetchEstimate([], []);
    // Check channel availability (apple + web) with empty segment
    fetch("/api/admin/campaigns/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ segment_type: "tous", segment_rules: null, has_email: false, has_apple: true, has_web: true }),
    })
      .then(r => r.ok ? r.json() : null)
      .then((d: { apple: number; web: number } | null) => {
        if (d) setChannelsAvailable({ apple: d.apple > 0, web: d.web > 0 });
      })
      .catch(() => null);
    // Charger les articles SumUp pour le picker d'audience
    fetch("/api/admin/pos/products")
      .then(r => r.ok ? r.json() : [])
      .then((d: string[]) => { if (Array.isArray(d)) setPosProducts(d); })
      .catch(() => null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleConditionsChange = (conditions: SegmentCondition[], ops: ("and" | "or")[]) => {
    setSegmentConditions(conditions);
    setSegmentOperators(ops);
    fetchEstimate(conditions, ops);
  };

  const handleOperatorToggle = (gapIndex: number) => {
    const newOps = segmentOperators.map((op, i) => i === gapIndex ? (op === "and" ? "or" : "and") : op);
    setSegmentOperators(newOps);
    fetchEstimate(segmentConditions, newOps);
  };

  const addBlock = (type: BlockType) => {
    const newBlock = { ...BLOCK_DEFAULTS[type], id: genId() } as Block;
    setEmailBlocks(prev => [...prev, newBlock]);
    setSelectedBlockId(newBlock.id);
    setShowAddMenu(false);
  };

  const updateBlock = (updated: Block) => setEmailBlocks(prev => prev.map(b => b.id === updated.id ? updated : b));

  const deleteBlock = (id: string) => {
    setEmailBlocks(prev => {
      const idx = prev.findIndex(b => b.id === id);
      if (idx < 0) return prev;
      const block = prev[idx];
      // Store for undo
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      setLastDeleted({ block, idx });
      undoTimerRef.current = setTimeout(() => setLastDeleted(null), 5000);
      const next = prev.filter(b => b.id !== id);
      if (selectedBlockId === id) setSelectedBlockId(next[0]?.id ?? null);
      return next;
    });
  };

  const undoDelete = () => {
    if (!lastDeleted) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setEmailBlocks(prev => {
      const next = [...prev];
      next.splice(lastDeleted.idx, 0, lastDeleted.block);
      return next;
    });
    setSelectedBlockId(lastDeleted.block.id);
    setLastDeleted(null);
  };

  const moveBlock = (id: string, dir: -1 | 1) => {
    setEmailBlocks(prev => {
      const idx = prev.findIndex(b => b.id === id);
      if (idx < 0) return prev;
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const buildSegmentParams = () => {
    const isSpecific = targeting === "specific";
    if (isSpecific) {
      return { segment_type: "specific", segment_rules: { customer_ids: specificCustomers.map(c => c.id) } };
    }
    const hasCompound = segmentConditions.length > 1 || (segmentConditions.length === 1 && segmentConditions[0].type === "tag");
    const segment_type = segmentConditions.length === 0
      ? "tous"
      : segmentConditions.length === 1 && segmentConditions[0].type === "rfm"
        ? segmentConditions[0].value
        : "custom";
    const segment_rules = hasCompound
      ? {
          conditions: segmentConditions.map(c => ({ type: c.type, value: c.value })),
          operators: segmentOperators,
          operator: effectiveOperator(segmentOperators),
        }
      : null;
    return { segment_type, segment_rules };
  };

  const fetchChannelPreview = async () => {
    setLoadingPreview(true);
    setChannelPreview(null);
    try {
      const { segment_type, segment_rules } = buildSegmentParams();
      const res = await fetch("/api/admin/campaigns/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          segment_type,
          segment_rules,
          has_email: emailEnabled,
          has_apple: applePushEnabled,
          has_web: webPushEnabled,
        }),
      });
      const data = await res.json() as { total: number; email: number; apple: number; web: number; none: number };
      setChannelPreview(data);
    } catch { /* ignore */ }
    setLoadingPreview(false);
  };

  useEffect(() => {
    if (step === 4) { fetchChannelPreview(); }
    // Template-first: auto-open picker when entering email step on a new campaign
    if (step === 1 && isNewCampaign && !templatePickerAutoShown.current) {
      templatePickerAutoShown.current = true;
      setShowTemplatePicker(true);
    }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSend = async () => {
    setSaving(true);
    setSendError(null);

    const offer = {
      ...(emailEnabled && emailBlocks.length > 0 ? { email: { subject: emailSubject.trim() || undefined, blocks: emailBlocks } } : {}),
      ...(applePushEnabled && appleTitle.trim() ? { apple_push: { title: appleTitle.trim(), body: appleBody.trim() } } : {}),
      ...(webPushEnabled && webTitle.trim() ? { web_push: { title: webTitle.trim(), body: webBody.trim() } } : {}),
      // Legacy compat
      mode: emailEnabled ? "email" : "wallet",
      blocks: emailEnabled ? emailBlocks : [],
      pushTitle: applePushEnabled ? appleTitle : webTitle,
      pushBody: applePushEnabled ? appleBody : webBody,
    };

    const channels = [
      ...(emailEnabled && emailBlocks.length > 0 ? ["email"] : []),
      ...(applePushEnabled && appleTitle.trim() ? ["apple_wallet"] : []),
      ...(webPushEnabled && webTitle.trim() ? ["web_push"] : []),
    ];

    const { segment_type, segment_rules } = buildSegmentParams();

    try {
      const res = await fetch("/api/admin/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: campaignName.trim() || "Nouveau message",
          type: "ponctuelle",
          objective: "promouvoir",
          status: "active",
          segment_type,
          segment_rules,
          offer,
          channels,
          timing: { immediate: true },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSendError(data?.error ?? `Erreur ${res.status}`);
        setSaving(false);
        return;
      }
      // Show success overlay then close
      const total = channelPreview?.total ?? estimate ?? 0;
      setSentTotal(total);
      setSentSuccess(true);
      onCreated();
      setTimeout(() => { onClose(); }, 2200);
    } catch {
      setSendError("Erreur réseau — veuillez réessayer.");
      setSaving(false);
    }
  };

  const canSendFinal =
    !saving &&
    (emailEnabled || applePushEnabled || webPushEnabled) &&
    (emailEnabled ? emailBlocks.length > 0 : true) &&
    (applePushEnabled ? appleTitle.trim().length > 0 : true) &&
    (webPushEnabled ? webTitle.trim().length > 0 : true);

  // ── Step navigation — toujours passer par Apple (2) puis Web (3) ──────────
  const nextAfterEmail = 2;
  const nextAfterApple = 3;
  const prevOfSummary  = 3;
  const prevOfWeb      = 2;

  // ── Success overlay ───────────────────────────────────────────────────────
  if (sentSuccess) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.5)" }}>
        <div className="flex flex-col items-center gap-4 rounded-3xl px-10 py-10" style={{ background: "#FFFFFF" }}>
          <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: "#E8F8EE" }}>
            <Check className="h-8 w-8" style={{ color: "#15803D" }} />
          </div>
          <p className="text-xl font-bold text-center" style={{ color: "#1C1C1E" }}>Message envoyé !</p>
          <p className="text-sm text-center" style={{ color: "#8E8E93" }}>
            {sentTotal > 0 ? `${sentTotal} cliente${sentTotal > 1 ? "s" : ""} vont recevoir ce message.` : "Votre campagne est en cours d'envoi."}
          </p>
        </div>
      </div>
    );
  }

  // ── Step 0 — Audience ─────────────────────────────────────────────────────

  if (step === 0) {
    return (
      <FullScreenShell onClose={onClose} campaignName={campaignName}>
        <CenteredBody>
          <h2 className="text-2xl font-bold mb-1" style={{ color: T.text }}>À qui envoyer ?</h2>
          <p className="text-sm mb-6" style={{ color: T.textTer }}>Définissez le nom et l&apos;audience de votre campagne.</p>

          {/* Campaign name */}
          <div className="mb-6">
            <label className="text-xs font-semibold block mb-1.5" style={{ color: T.textTer }}>Nom de la campagne</label>
            <input
              type="text"
              value={campaignName}
              onChange={e => setCampaignName(e.target.value)}
              placeholder="Ex : Promo printemps 2026…"
              autoFocus
              className="w-full rounded-xl px-4 py-3 text-sm outline-none"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
            />
          </div>

          {/* Audience toggle */}
          <div className="rounded-2xl p-5" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setTargeting("segment")}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={targeting === "segment"
                  ? { background: ACCENT, color: "#fff" }
                  : { background: "#F2F2F7", color: T.textTer, border: "1px solid #E5E5EA" }}
              >
                <Users className="h-3 w-3" /> Par segment
              </button>
              <button
                onClick={() => setTargeting("specific")}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={targeting === "specific"
                  ? { background: ACCENT, color: "#fff" }
                  : { background: "#F2F2F7", color: T.textTer, border: "1px solid #E5E5EA" }}
              >
                <Search className="h-3 w-3" /> Clients spécifiques
              </button>
            </div>

            {targeting === "segment" ? (
              <SegmentBuilder
                conditions={segmentConditions}
                operators={segmentOperators}
                visitTags={visitTags}
                customSegments={customSegments}
                posProducts={posProducts}
                onChange={handleConditionsChange}
                onOperatorToggle={handleOperatorToggle}
                estimate={estimate}
                estimating={estimating}
              />
            ) : (
              <>
                <CustomerSelector
                  selected={specificCustomers}
                  onAdd={c => setSpecificCustomers(prev => [...prev, c])}
                  onRemove={id => setSpecificCustomers(prev => prev.filter(c => c.id !== id))}
                />
                <p className="text-xs mt-1" style={{ color: ACCENT, minHeight: 16 }}>
                  {specificCustomers.length > 0
                    ? `${specificCustomers.length} client${specificCustomers.length > 1 ? "s" : ""} sélectionné${specificCustomers.length > 1 ? "s" : ""}`
                    : ""}
                </p>
              </>
            )}
          </div>
        </CenteredBody>
        <BottomBar>
          <div />
          <BtnNext onClick={() => setStep(1)} label="Suivant →" />
        </BottomBar>
      </FullScreenShell>
    );
  }

  // ── Step 1 — Email ────────────────────────────────────────────────────────

  if (step === 1) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "#F5F5F5" }}>
        {/* Top bar */}
        <div className="flex items-center gap-3 px-5 py-3 shrink-0"
          style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E5EA" }}>
          <button onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
            style={{ background: "#F2F2F7" }}>
            <X className="h-4 w-4" style={{ color: T.textTer }} />
          </button>
          <p className="flex-1 text-sm font-semibold truncate" style={{ color: T.text }}>
            {campaignName.trim() || "Nouvelle campagne"}
          </p>
          <StepProgressBar current={1} />
        </div>

        {/* 2-column body */}
        <div className="flex flex-1 min-h-0">
          {/* LEFT: Block builder */}
          <div className="flex flex-col overflow-y-auto shrink-0"
            style={{ width: 360, borderRight: "1px solid #E5E5EA", background: "#FFFFFF" }}>
            <div className="flex-1 p-4 space-y-2.5">
              {/* Email subject */}
              <div className="pb-1">
                <label className="text-xs font-semibold block mb-1" style={{ color: T.textTer }}>Objet de l&apos;email</label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={e => setEmailSubject(e.target.value)}
                  placeholder="Ex : Votre récompense vous attend 🎁"
                  className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              {/* Template picker trigger */}
              <button
                onClick={() => setShowTemplatePicker(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition-colors"
                style={{ background: "#EEF0FF", color: "#5865F2", border: "1.5px solid #C7D2FE" }}>
                ✦ {templateLoaded ? "Changer de modèle" : "Choisir un modèle"}
              </button>

              {emailBlocks.map((block, idx) => (
                <BlockRow
                  key={block.id} block={block}
                  isSelected={selectedBlockId === block.id}
                  isFirst={idx === 0} isLast={idx === emailBlocks.length - 1}
                  onSelect={() => setSelectedBlockId(selectedBlockId === block.id ? null : block.id)}
                  onChange={updateBlock}
                  onDelete={() => deleteBlock(block.id)}
                  onMoveUp={() => moveBlock(block.id, -1)}
                  onMoveDown={() => moveBlock(block.id, 1)}
                />
              ))}

              {/* Undo toast */}
              {lastDeleted && (
                <div className="flex items-center justify-between rounded-xl px-3 py-2.5"
                  style={{ background: "#1C1C1E", color: "#FFFFFF" }}>
                  <span className="text-xs">Bloc supprimé</span>
                  <button onClick={undoDelete}
                    className="text-xs font-bold underline ml-3"
                    style={{ color: "#5865F2" }}>
                    Annuler
                  </button>
                </div>
              )}
              <div className="relative">
                <button onClick={() => setShowAddMenu(v => !v)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold"
                  style={{ border: `2px dashed ${showAddMenu ? ACCENT : "#C7C7CC"}`, color: showAddMenu ? ACCENT : T.textTer }}>
                  <Plus className="h-4 w-4" /> Ajouter un bloc
                </button>
                {showAddMenu && (
                  <div className="absolute left-0 right-0 top-full z-10 mt-1 rounded-xl overflow-hidden"
                    style={{ border: "1px solid #E5E5EA", background: "#FFFFFF", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}>
                    {ADD_BLOCKS.map(({ type, label, icon }) => (
                      <button key={type} onClick={() => addBlock(type)}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors hover:bg-gray-50"
                        style={{ color: T.text }}>
                        <span className="w-5 text-center text-base">{icon}</span>
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Preview */}
          <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
            <EmailPreview blocks={emailBlocks} campaignName={campaignName} />
          </div>
        </div>

        <BottomBar>
          <BtnBack onClick={() => setStep(0)} />
          <div className="flex items-center gap-2">
            <BtnSkip onClick={() => { setEmailEnabled(false); setStep(nextAfterEmail); }} />
            <BtnNext onClick={() => { setEmailEnabled(true); setStep(nextAfterEmail); }} />
          </div>
        </BottomBar>

        {/* Template picker modal */}
        {showTemplatePicker && (
          <TemplatePickerModal
            onSelect={blocks => { setEmailBlocks(blocks as Block[]); setSelectedBlockId(null); setTemplateLoaded(true); }}
            onClose={() => setShowTemplatePicker(false)}
          />
        )}
      </div>
    );
  }

  // ── Step 2 — Apple Wallet Push ────────────────────────────────────────────

  if (step === 2) {
    return (
      <FullScreenShell onClose={onClose} campaignName={campaignName}>
        <CenteredBody>
          <div className="flex items-center gap-2 mb-4">
            <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: "#EEF0FF", color: ACCENT }}>
              Étape 2/3
            </span>
          </div>

          <StepProgressBar current={2} />

          <div className="rounded-xl px-4 py-3 mb-4 text-sm font-medium"
            style={{ background: "#FFF8ED", border: "1px solid #FECF7A", color: "#92400E" }}>
            🍎 Notification sur l&apos;écran de verrouillage des clients iPhone qui ont installé leur carte
          </div>
          {channelsAvailable.apple === false && (
            <div className="rounded-xl px-4 py-2.5 mb-4 text-xs" style={{ background: "#F2F2F7", color: T.textTer }}>
              Aucun client dans votre base n&apos;a Apple Wallet configuré pour l&apos;instant — vous pouvez quand même préparer la notification.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Form */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: T.textTer }}>Titre</label>
                  <span className="text-xs tabular-nums" style={{ color: appleTitle.length > 60 ? "#FF3B30" : T.textTer }}>
                    {appleTitle.length}/60
                  </span>
                </div>
                <input
                  type="text"
                  value={appleTitle}
                  onChange={e => setAppleTitle(e.target.value.slice(0, 60))}
                  placeholder="Votre offre exclusive…"
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: T.textTer }}>Message</label>
                  <span className="text-xs tabular-nums" style={{ color: appleBody.length > 180 ? "#FF3B30" : T.textTer }}>
                    {appleBody.length}/180
                  </span>
                </div>
                <textarea
                  value={appleBody}
                  onChange={e => setAppleBody(e.target.value.slice(0, 180))}
                  placeholder="Bonjour {firstName}, votre récompense vous attend…"
                  rows={4}
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none resize-none"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <p className="text-xs" style={{ color: "#AEAEB2" }}>
                Variables : {"{firstName}"} {"{points}"}
              </p>
            </div>

            {/* Preview */}
            <div className="flex justify-center">
              <WalletPushPreview pushTitle={appleTitle} pushBody={appleBody} />
            </div>
          </div>
        </CenteredBody>
        <BottomBar>
          <BtnBack onClick={() => setStep(1)} />
          <div className="flex items-center gap-2">
            <BtnSkip onClick={() => { setApplePushEnabled(false); setStep(nextAfterApple); }} />
            <BtnNext onClick={() => { setApplePushEnabled(true); setStep(nextAfterApple); }} />
          </div>
        </BottomBar>
      </FullScreenShell>
    );
  }

  // ── Step 3 — Web Push ─────────────────────────────────────────────────────

  if (step === 3) {
    return (
      <FullScreenShell onClose={onClose} campaignName={campaignName}>
        <CenteredBody>
          <div className="flex items-center gap-2 mb-4">
            <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: "#EEF0FF", color: ACCENT }}>
              Étape 3/3
            </span>
          </div>

          <StepProgressBar current={3} />

          <div className="rounded-xl px-4 py-3 mb-4 text-sm font-medium"
            style={{ background: "#F0F9FF", border: "1px solid #BAE6FD", color: "#075985" }}>
            📲 Notification navigateur (Android Chrome, desktop) pour les clients qui ont activé les notifications
          </div>
          {channelsAvailable.web === false && (
            <div className="rounded-xl px-4 py-2.5 mb-4 text-xs" style={{ background: "#F2F2F7", color: T.textTer }}>
              Aucun client n&apos;a activé les notifications web pour l&apos;instant — vous pouvez quand même préparer la notification.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Form */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: T.textTer }}>Titre</label>
                  <span className="text-xs tabular-nums" style={{ color: webTitle.length > 60 ? "#FF3B30" : T.textTer }}>
                    {webTitle.length}/60
                  </span>
                </div>
                <input
                  type="text"
                  value={webTitle}
                  onChange={e => setWebTitle(e.target.value.slice(0, 60))}
                  placeholder="Votre offre exclusive…"
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: T.textTer }}>Message</label>
                  <span className="text-xs tabular-nums" style={{ color: webBody.length > 180 ? "#FF3B30" : T.textTer }}>
                    {webBody.length}/180
                  </span>
                </div>
                <textarea
                  value={webBody}
                  onChange={e => setWebBody(e.target.value.slice(0, 180))}
                  placeholder="Bonjour {firstName}, votre récompense vous attend…"
                  rows={4}
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none resize-none"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <p className="text-xs" style={{ color: "#AEAEB2" }}>
                Variables : {"{firstName}"} {"{points}"}
              </p>
            </div>

            {/* Preview — web push uses bell icon */}
            <div className="flex justify-center">
              <div style={{ width: "100%", maxWidth: 320, background: "#1C1C1E", borderRadius: 40, overflow: "hidden", boxShadow: "0 8px 40px rgba(0,0,0,0.4)", padding: "40px 20px 28px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, padding: "0 4px" }}>
                  <span style={{ color: "#fff", fontSize: 13, fontWeight: 600, fontFamily: "system-ui, sans-serif" }}>9:41</span>
                  <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "system-ui, sans-serif" }}>●●● 100%</span>
                </div>
                <div style={{ textAlign: "center", marginBottom: 24 }}>
                  <p style={{ margin: 0, color: "#fff", fontSize: 60, fontWeight: 200, fontFamily: "system-ui, sans-serif", letterSpacing: -2, lineHeight: 1 }}>9:41</p>
                  <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.55)", fontSize: 14, fontFamily: "system-ui, sans-serif" }}>
                    {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
                  </p>
                </div>
                <div style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(20px)", borderRadius: 16, padding: "12px 14px", border: "1px solid rgba(255,255,255,0.18)" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 9, background: "#34C759", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 18 }}>🔔</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif" }}>Ma Boutique</p>
                        <p style={{ margin: 0, fontSize: 10, color: "rgba(255,255,255,0.45)", fontFamily: "system-ui, sans-serif" }}>À l&apos;instant</p>
                      </div>
                      <p style={{ margin: "3px 0 0", fontSize: 13, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif", lineHeight: 1.3 }}>
                        {injectVars(webTitle) || <span style={{ color: "rgba(255,255,255,0.35)" }}>Titre de la notification</span>}
                      </p>
                      {webBody && <p style={{ margin: "3px 0 0", fontSize: 12, color: "rgba(255,255,255,0.72)", fontFamily: "system-ui, sans-serif", lineHeight: 1.4 }}>{injectVars(webBody)}</p>}
                    </div>
                  </div>
                </div>
                <div style={{ width: 120, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.35)", margin: "24px auto 0" }} />
              </div>
            </div>
          </div>
        </CenteredBody>
        <BottomBar>
          <BtnBack onClick={() => setStep(prevOfWeb)} />
          <div className="flex items-center gap-2">
            <BtnSkip onClick={() => { setWebPushEnabled(false); setStep(4); }} />
            <BtnNext onClick={() => { setWebPushEnabled(true); setStep(4); }} label="Voir le récapitulatif →" />
          </div>
        </BottomBar>
      </FullScreenShell>
    );
  }

  // ── Step 4 — Récapitulatif ────────────────────────────────────────────────

  return (
    <FullScreenShell onClose={onClose} campaignName={campaignName}>
      <CenteredBody>
        <h2 className="text-2xl font-bold mb-1" style={{ color: T.text }}>Récapitulatif</h2>
        <p className="text-sm mb-6" style={{ color: T.textTer }}>Vérifiez avant d&apos;envoyer.</p>

        {/* Campaign name */}
        <div className="rounded-2xl p-5 mb-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="text-xs font-semibold mb-1" style={{ color: T.textTer }}>Campagne</p>
          <p className="text-base font-bold" style={{ color: T.text }}>{campaignName.trim() || "Nouveau message"}</p>
        </div>

        {/* Canaux */}
        <div className="rounded-2xl p-5 mb-4 space-y-3" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="text-xs font-semibold" style={{ color: T.textTer }}>Contenu</p>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              {emailEnabled ? (
                <span className="text-green-500 font-bold">✅</span>
              ) : (
                <span style={{ color: T.textTer }}>⏭️</span>
              )}
              <span style={{ color: emailEnabled ? T.text : T.textTer }}>
                Email {!emailEnabled && "(ignoré)"}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                {applePushEnabled ? (
                  <span className="text-green-500 font-bold">✅</span>
                ) : (
                  <span style={{ color: T.textTer }}>⏭️</span>
                )}
                <span style={{ color: applePushEnabled ? T.text : T.textTer }}>
                  Apple Wallet push {!applePushEnabled && <span style={{ color: T.textTer }}>(ignoré)</span>}
                </span>
              </div>
              <button
                onClick={() => setStep(2)}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg"
                style={{ background: "#EEF0FF", color: ACCENT }}
              >
                {applePushEnabled ? "Modifier" : "Configurer"}
              </button>
            </div>
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                {webPushEnabled ? (
                  <span className="text-green-500 font-bold">✅</span>
                ) : (
                  <span style={{ color: T.textTer }}>⏭️</span>
                )}
                <span style={{ color: webPushEnabled ? T.text : T.textTer }}>
                  Notification web {!webPushEnabled && <span style={{ color: T.textTer }}>(ignorée)</span>}
                </span>
              </div>
              <button
                onClick={() => setStep(3)}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg"
                style={{ background: "#EEF0FF", color: ACCENT }}
              >
                {webPushEnabled ? "Modifier" : "Configurer"}
              </button>
            </div>
          </div>
        </div>

        {/* Channel preview */}
        <div className="rounded-2xl p-5 mb-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>Portée estimée</p>
          {loadingPreview ? (
            <div className="flex items-center gap-2 py-4 justify-center">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-t-transparent"
                style={{ borderColor: "#E5E5EA", borderTopColor: ACCENT }} />
              <span className="text-sm" style={{ color: T.textTer }}>Calcul en cours…</span>
            </div>
          ) : channelPreview ? (
            <div className="space-y-1.5 text-sm">
              {emailEnabled && (
                <div className="flex items-center justify-between py-1.5"
                  style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <span style={{ color: T.text }}>📧 Email</span>
                  <span className="font-semibold tabular-nums" style={{ color: T.text }}>
                    {channelPreview.email} client{channelPreview.email !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
              {applePushEnabled && (
                <div className="flex items-center justify-between py-1.5"
                  style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <span style={{ color: T.text }}>🍎 Apple push</span>
                  <span className="font-semibold tabular-nums" style={{ color: T.text }}>
                    {channelPreview.apple} client{channelPreview.apple !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
              {webPushEnabled && (
                <div className="flex items-center justify-between py-1.5"
                  style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <span style={{ color: T.text }}>📲 Web push</span>
                  <span className="font-semibold tabular-nums" style={{ color: T.text }}>
                    {channelPreview.web} client{channelPreview.web !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
              {channelPreview.none > 0 && (
                <div className="flex items-center justify-between py-1.5"
                  style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <span style={{ color: "#FF9500" }}>⚠️ Injoignables</span>
                  <span className="font-semibold tabular-nums" style={{ color: "#FF9500" }}>
                    {channelPreview.none} client{channelPreview.none !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2">
                <span className="font-bold" style={{ color: T.text }}>Total</span>
                <span className="font-bold tabular-nums" style={{ color: T.text }}>
                  {channelPreview.total} client{channelPreview.total !== 1 ? "s" : ""}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm py-2 text-center" style={{ color: T.textTer }}>
              Impossible de charger l&apos;estimation.
            </p>
          )}
        </div>

        {/* Error banner */}
        {sendError && (
          <div className="flex items-center justify-between gap-3 rounded-xl px-4 py-3 mb-4"
            style={{ background: "#FFE5E5", border: "1px solid #FECACA" }}>
            <p className="text-sm font-medium" style={{ color: "#DC2626" }}>{sendError}</p>
            <button onClick={() => setSendError(null)} style={{ color: "#DC2626" }}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </CenteredBody>
      <BottomBar>
        <BtnBack onClick={() => setStep(prevOfSummary)} />
        <button
          onClick={handleSend}
          disabled={!canSendFinal}
          className="flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white disabled:opacity-40"
          style={{ background: "#34C759" }}
        >
          <Send className="h-4 w-4" />
          {saving ? "Envoi…" : "Envoyer la campagne"}
        </button>
      </BottomBar>
    </FullScreenShell>
  );
}
