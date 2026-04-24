"use client";

import "./maily.css";
import "./maily-overrides.css";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type RefObject } from "react";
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
import {
  CUSTOM_EXTENSIONS,
  bigTypographyBlock, eventBannerBlock, imageOverlayBlock,
  loyaltyCardBlock, ownerNoteBlock, rewardUnlockedBlock,
  exclusiveInviteBlock, editorialHeroBlock, milestoneTrailBlock,
} from "@/lib/campaigns/maily-extensions";
import { Plus } from "lucide-react";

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
  {
    title: "Blocs Premium",
    commands: [
      { ...editorialHeroBlock,  title: "Hero éditorial",         description: editorialHeroBlock.description  },
      { ...bigTypographyBlock,  title: "Typographie éditoriale",  description: bigTypographyBlock.description  },
      { ...eventBannerBlock,    title: "Bannière événement",      description: eventBannerBlock.description    },
      { ...imageOverlayBlock,   title: "Image avec texte",        description: imageOverlayBlock.description   },
      { ...loyaltyCardBlock,    title: "Carte de membre",         description: loyaltyCardBlock.description    },
      { ...milestoneTrailBlock, title: "Parcours fidélité",       description: milestoneTrailBlock.description },
      { ...rewardUnlockedBlock, title: "Récompense débloquée",    description: rewardUnlockedBlock.description },
      { ...ownerNoteBlock,      title: "Mot de la gérante",       description: ownerNoteBlock.description      },
      { ...exclusiveInviteBlock,title: "Invitation privée",       description: exclusiveInviteBlock.description},
    ],
  },
];

// ─── Détection touch ──────────────────────────────────────────────────────────

function isTouchDevice() {
  return typeof navigator !== "undefined" && navigator.maxTouchPoints > 0;
}

// ─── Touch: forward resize handle events ─────────────────────────────────────

function attachTouchResize(el: HTMLElement) {
  if (!el.dataset.direction) return;
  el.addEventListener("touchstart", (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    el.dispatchEvent(new MouseEvent("mousedown", {
      bubbles: true, cancelable: true,
      clientX: touch.clientX, clientY: touch.clientY,
    }));
    const onMove = (ev: TouchEvent) => {
      const t = ev.touches[0];
      window.dispatchEvent(new MouseEvent("mousemove", {
        bubbles: true, clientX: t.clientX, clientY: t.clientY,
      }));
    };
    const onEnd = () => {
      window.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd, { once: true });
  }, { passive: false });
}

// ─── EyeDropper + traduction footer Tippy ────────────────────────────────────

function useMailyDomExtras(editorRef: RefObject<TiptapEditor | null>) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const isTouch = isTouchDevice();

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

    /**
     * Réécrit le comportement du bouton "+" (Add new node) pour insérer
     * AVANT le bloc hovered plutôt qu'après.
     * Le drag handle se place en haut du bloc (left-start) → le nouveau nœud
     * doit apparaître là où est le "+", pas en bas du bloc.
     */
    const hookAddNewNode = (root: HTMLElement) => {
      // Les deux boutons du drag handle ont tous les deux mly:cursor-grab.
      // Le premier est toujours "Add new node" (+), le second est le grip (::).
      const btns = root.querySelectorAll<HTMLButtonElement>('button[class*="cursor-grab"]');
      const plusBtn = btns[0];
      if (!plusBtn || (plusBtn as any).__addNodeHooked) return;
      (plusBtn as any).__addNodeHooked = true;

      plusBtn.addEventListener('click', (e) => {
        const ed = editorRef.current;
        if (!ed) return;
        e.stopImmediatePropagation();

        // Y du bouton = haut du bloc hovered
        const btnRect = plusBtn.getBoundingClientRect();
        const edRect = ed.view.dom.getBoundingClientRect();

        const hit = ed.view.posAtCoords({
          left: edRect.left + 30,
          top: btnRect.top + 4,
        });
        if (!hit) return;

        const $pos = ed.state.doc.resolve(hit.pos);
        // Position avant le bloc de profondeur 1 (top-level)
        const blockPos = $pos.depth > 0 ? $pos.before(1) : hit.pos;

        ed.chain()
          .command(({ dispatch, tr, state }) => {
            if (dispatch) {
              tr.insert(
                blockPos,
                state.schema.nodes.paragraph.create(null, [state.schema.text('/')])
              );
              return dispatch(tr);
            }
            return true;
          })
          .focus(blockPos + 2)
          .run();
      }, true); // capture → avant le onClick React de Maily
    };

    /** Traduit les libellés anglais du menu contextuel du drag handle. */
    const translateDragHandle = (root: HTMLElement) => {
      const TRANSLATIONS: Record<string, string> = {
        "Add new node": "Ajouter un bloc",
        "Duplicate": "Dupliquer",
        "Delete": "Supprimer",
        "Ask AI": "Demander à l'IA",
        "Turn into": "Transformer en",
      };
      const walk = (el: HTMLElement) => {
        for (const node of el.childNodes) {
          if (node.nodeType === Node.TEXT_NODE) {
            const t = node.textContent?.trim() ?? "";
            if (TRANSLATIONS[t]) node.textContent = TRANSLATIONS[t];
          } else if (node instanceof HTMLElement && node.tagName !== "INPUT" && node.tagName !== "TEXTAREA") {
            walk(node);
          }
        }
      };
      walk(root);
    };

    /**
     * Sur touch : pin les bubble menus (gras/italique/image…) en bas de l'écran.
     * Les Tippy des bubble menus sont attachés à #mly-editor (via appendTo).
     * Le menu slash est attaché au body — on ne le touche pas.
     */
    const pinBubbleMenuToBottom = (root: HTMLElement) => {
      if (!isTouch) return;
      const editorEl = document.getElementById("mly-editor");
      if (!editorEl) return;
      // Bubble menus sont des enfants directs de #mly-editor
      if (root.parentElement !== editorEl && !editorEl.contains(root)) return;
      // Exclure le menu slash (ses items ont mly:w-full)
      if (root.querySelector('[class*="mly:w-full"]')) return;
      root.classList.add("mly-touch-bubble");
    };

    const observer = new MutationObserver(mutations => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          injectEyeDropper(node);
          translateSlashFooter(node);
          translateDragHandle(node);
          hookAddNewNode(node);

          // Bubble menu pin
          if (node.hasAttribute("data-tippy-root")) {
            // Defer one frame so Tippy has set appendTo correctly
            requestAnimationFrame(() => pinBubbleMenuToBottom(node));
          }

          // Touch resize handles
          if (isTouch) {
            if (node.dataset?.direction) attachTouchResize(node);
            node.querySelectorAll<HTMLElement>("[data-direction]").forEach(attachTouchResize);
          }
        }
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    // ── Auto-scroll pendant le drag-and-drop ────────────────────────────────
    // Quand on glisse un bloc vers le haut/bas de l'écran, scrolle la page
    // automatiquement pour permettre de repositionner partout dans le mail.
    const SCROLL_ZONE = 100; // px depuis le bord de la fenêtre
    const MAX_SPEED   = 14;  // px par frame
    let dragging = false;
    let lastY = 0;
    let rafId: number | null = null;

    const scrollLoop = () => {
      if (!dragging) { rafId = null; return; }
      const h = window.innerHeight;
      if (lastY < SCROLL_ZONE) {
        window.scrollBy(0, -MAX_SPEED * (1 - lastY / SCROLL_ZONE));
      } else if (lastY > h - SCROLL_ZONE) {
        window.scrollBy(0,  MAX_SPEED * ((lastY - (h - SCROLL_ZONE)) / SCROLL_ZONE));
      }
      rafId = requestAnimationFrame(scrollLoop);
    };

    const onDragStart = () => { dragging = true;  if (!rafId) rafId = requestAnimationFrame(scrollLoop); };
    const onDragEnd   = () => { dragging = false; };
    const onDragOver  = (e: DragEvent) => { lastY = e.clientY; };

    document.addEventListener('dragstart', onDragStart);
    document.addEventListener('dragend',   onDragEnd);
    document.addEventListener('drop',      onDragEnd);
    document.addEventListener('dragover',  onDragOver);

    return () => {
      observer.disconnect();
      document.removeEventListener('dragstart', onDragStart);
      document.removeEventListener('dragend',   onDragEnd);
      document.removeEventListener('drop',      onDragEnd);
      document.removeEventListener('dragover',  onDragOver);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [editorRef]);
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
  const editorRef = useRef<TiptapEditor | null>(null);
  const [isTouch, setIsTouch] = useState(false);
  useEffect(() => { setIsTouch(isTouchDevice()); }, []);
  useMailyDomExtras(editorRef);

  /** Insère un "/" à la position courante pour déclencher le menu slash */
  const openSlashMenu = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.chain().focus().run();
    // Insère "/" qui déclenche la suggestion slash de Maily
    editor.commands.insertContent("/");
  };

  return (
    <div className="relative">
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
          ...CUSTOM_EXTENSIONS,
        ]}
        onCreate={(editor: TiptapEditor) => {
          editorRef.current = editor;
        }}
        onUpdate={(editor: TiptapEditor) => {
          editorRef.current = editor;
          onChange?.(editor.getJSON());
        }}
      />

      {/* Bouton "+" fixe pour ajouter un bloc sur tablette */}
      {isTouch && editable && (
        <button
          onPointerDown={(e) => {
            e.preventDefault(); // évite de perdre le focus éditeur
            openSlashMenu();
          }}
          className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full shadow-lg transition-transform active:scale-95"
          style={{ background: "#5865F2", color: "#FFFFFF", zIndex: 10 }}
          title="Ajouter un bloc"
        >
          <Plus className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
