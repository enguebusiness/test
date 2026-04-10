"use client";

import "./maily.css";
import "./maily-overrides.css";
import dynamic from "next/dynamic";
import { useEffect } from "react";
import type { Editor as TiptapEditor } from "@tiptap/core";
import type { JSONContent } from "@tiptap/core";
import { VariableExtension, getVariableSuggestions, ImageUploadExtension } from "@maily-to/core/extensions";
import {
  text, heading1, heading2, heading3,
  bulletList, orderedList,
  image, logo, inlineImage,
  columns, section, divider, spacer,
  button, linkCard, hardBreak, blockquote, footer, clearLine,
} from "@maily-to/core/blocks";
import { MAILY_VARIABLES } from "@/lib/campaigns/maily-variables";

declare global {
  interface Window {
    EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
  }
}

// ─── Traduction du menu slash ──────────────────────────────────────────────────

const FR_BLOCKS = [
  {
    title: "Blocs",
    commands: [
      { ...text,        title: "Texte",           description: "Commencer à taper du texte." },
      { ...heading1,    title: "Titre 1",          description: "Grand titre." },
      { ...heading2,    title: "Titre 2",          description: "Titre moyen." },
      { ...heading3,    title: "Titre 3",          description: "Petit titre." },
      { ...bulletList,  title: "Liste à puces",    description: "Créer une liste à puces." },
      { ...orderedList, title: "Liste numérotée",  description: "Créer une liste numérotée." },
      { ...image,       title: "Image",            description: "Image pleine largeur." },
      { ...logo,        title: "Logo",             description: "Ajouter le logo de votre marque." },
      { ...inlineImage, title: "Image inline",     description: "Image en ligne dans le texte." },
      { ...columns,     title: "Colonnes",         description: "Ajouter des colonnes." },
      { ...section,     title: "Section",          description: "Ajouter une section." },
      { ...divider,     title: "Séparateur",       description: "Ajouter un séparateur horizontal." },
      { ...spacer,      title: "Espace",           description: "Ajouter un espace entre les blocs." },
      { ...button,      title: "Bouton",           description: "Bouton d'appel à l'action." },
      { ...linkCard,    title: "Carte lien",       description: "Aperçu d'un lien." },
      { ...hardBreak,   title: "Saut de ligne",    description: "Insérer un saut de ligne." },
      { ...blockquote,  title: "Citation",         description: "Ajouter une citation." },
      { ...footer,      title: "Pied de page",     description: "Ajouter un texte de pied de page." },
      { ...clearLine,   title: "Effacer la ligne", description: "Effacer la ligne courante." },
    ],
  },
];

// ─── EyeDropper + traduction footer Tippy ────────────────────────────────────

function useMailyDomExtras() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const PIPETTE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8-2.2 2.2"/></svg>`;

    /** Injecte la pipette dans le color picker Maily (react-colorful). */
    const injectEyeDropper = (root: HTMLElement) => {
      if (!window.EyeDropper) return;
      const colorful = root.querySelector(".react-colorful");
      if (!colorful) return;
      const container = colorful.parentElement;
      if (!container) return;
      const hexInput = container.querySelector("input") as HTMLInputElement | null;
      if (!hexInput || hexInput.dataset.eyedropperDone) return;
      hexInput.dataset.eyedropperDone = "1";

      const wrapper = document.createElement("div");
      wrapper.style.cssText = "display:flex;gap:6px;align-items:center;margin-top:16px;";
      hexInput.style.marginTop = "0";
      hexInput.style.flex = "1";
      hexInput.parentNode!.insertBefore(wrapper, hexInput);
      wrapper.appendChild(hexInput);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.title = "Pipette";
      btn.style.cssText =
        "display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;" +
        "flex-shrink:0;border-radius:6px;border:1px solid #e5e7eb;background:#fff;cursor:pointer;color:#374151;";
      btn.innerHTML = PIPETTE_SVG;
      btn.onmouseenter = () => { btn.style.background = "#f9fafb"; };
      btn.onmouseleave = () => { btn.style.background = "#fff"; };
      btn.onclick = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          const { sRGBHex } = await new window.EyeDropper!().open();
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
          setter?.call(hexInput, sRGBHex.replace("#", ""));
          hexInput.dispatchEvent(new Event("input", { bubbles: true }));
        } catch { /* user cancelled */ }
      };
      wrapper.appendChild(btn);
    };

    /** Traduit les text nodes du footer du menu slash Tippy. */
    const translateSlashFooter = (root: HTMLElement) => {
      // The footer renders two <p> tags containing text nodes "to navigate" and "to select"
      const paras = root.querySelectorAll("p");
      paras.forEach(p => {
        for (const node of p.childNodes) {
          if (node.nodeType === Node.TEXT_NODE) {
            if (node.textContent?.includes("to navigate")) {
              node.textContent = node.textContent.replace("to navigate", "pour naviguer");
            }
            if (node.textContent?.includes("to select")) {
              node.textContent = node.textContent.replace("to select", "pour sélectionner");
            }
          }
        }
      });
    };

    const observer = new MutationObserver(mutations => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node instanceof HTMLElement) {
            injectEyeDropper(node);
            translateSlashFooter(node);
          }
        }
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);
}

// Dynamic import — pas de SSR pour l'éditeur (DOM requis)
const Editor = dynamic(
  () => import("@maily-to/core").then((m) => ({ default: m.Editor })),
  { ssr: false, loading: () => (
    <div className="flex items-center justify-center h-48 text-sm text-[#8E8E93]">
      Chargement de l&apos;éditeur…
    </div>
  )}
);

interface Props {
  contentJson?: JSONContent;
  onChange?: (json: JSONContent) => void;
  editable?: boolean;
}

async function uploadImage(file: Blob): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body: form });
  if (!res.ok) throw new Error("Upload échoué");
  const data = await res.json();
  return data.url as string;
}

export function MailyEditor({ contentJson, onChange, editable = true }: Props) {
  useMailyDomExtras();
  return (
    <Editor
      contentJson={contentJson}
      editable={editable}
      blocks={FR_BLOCKS}
      config={{
        hasMenuBar: true,
        spellCheck: false,
        wrapClassName: "rounded-2xl border border-[#E5E5EA] bg-white min-h-[400px]",
      }}
      extensions={[
        VariableExtension.configure({
          variables: MAILY_VARIABLES.map((v) => ({ name: v.name, label: v.label })),
          suggestion: getVariableSuggestions(),
        }),
        ImageUploadExtension.configure({
          onImageUpload: uploadImage,
          allowedMimeTypes: ["image/jpeg", "image/png", "image/gif", "image/webp"],
        }),
      ]}
      onUpdate={(editor: TiptapEditor) => {
        onChange?.(editor.getJSON());
      }}
    />
  );
}
