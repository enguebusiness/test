"use client";

/**
 * ColorSwatch — sélecteur de couleur unifié
 *
 * Compose trois interactions :
 *  1. Carré coloré cliquable → ouvre le color picker natif de l'OS
 *  2. Input texte hex → saisie manuelle de la valeur
 *  3. Bouton pipette → EyeDropper API (Chrome/Edge) pour capturer une couleur à l'écran
 *
 * Utilisé partout dans BlockEmailEditor et TemplateEditor pour remplacer les
 * <input type="color"> nus qui ne permettaient pas la saisie hex ni la pipette.
 */

import { useRef } from "react";
import { Pipette } from "lucide-react";

interface Props {
  value: string;
  onChange: (color: string) => void;
  /** Label optionnel affiché à gauche du swatch */
  label?: string;
  /** Taille du swatch et du bouton pipette */
  size?: "sm" | "md" | "lg";
}

const SIZES = {
  sm: { swatch: 24, btn: 24, icon: 12, hex: 60 },
  md: { swatch: 28, btn: 28, icon: 14, hex: 68 },
  lg: { swatch: 36, btn: 32, icon: 16, hex: 80 },
} as const;

declare global {
  interface Window {
    EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
  }
}

export function ColorSwatch({ value, onChange, label, size = "md" }: Props) {
  const colorRef = useRef<HTMLInputElement>(null);
  const d = SIZES[size];

  // Valeur safe pour input[type=color] : doit être un hex 6 chiffres valide
  const safeHex = /^#[0-9A-Fa-f]{6}$/.test(value) ? value : "#000000";

  const handleText = (raw: string) => {
    // Accepte uniquement les caractères hex (avec ou sans #)
    const cleaned = raw.startsWith("#") ? raw : `#${raw}`;
    if (/^#[0-9A-Fa-f]{0,6}$/.test(cleaned)) onChange(cleaned);
  };

  const pickEyedropper = async () => {
    if (!window.EyeDropper) return;
    try {
      const dropper = new window.EyeDropper();
      const result = await dropper.open();
      onChange(result.sRGBHex);
    } catch {
      // L'utilisateur a annulé ou le navigateur ne supporte pas l'API — pas d'action
    }
  };

  const hasEyeDropper = typeof window !== "undefined" && !!window.EyeDropper;

  return (
    <div className="flex items-center gap-1.5">
      {/* Label */}
      {label && (
        <span className="text-xs shrink-0" style={{ color: "#8E8E93" }}>
          {label}
        </span>
      )}

      {/* Swatch cliquable */}
      <div
        className="relative shrink-0 cursor-pointer rounded-lg"
        style={{
          width: d.swatch,
          height: d.swatch,
          background: value || "#000000",
          border: "1.5px solid #D1D1D6",
        }}
        onClick={() => colorRef.current?.click()}
        title={value}
      >
        <input
          ref={colorRef}
          type="color"
          value={safeHex}
          onChange={e => onChange(e.target.value)}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer p-0 border-0"
          tabIndex={-1}
        />
      </div>

      {/* Input hex */}
      <input
        type="text"
        value={value}
        onChange={e => handleText(e.target.value)}
        className="rounded-lg px-2 py-1 text-xs font-mono outline-none shrink-0"
        style={{
          width: d.hex,
          background: "#F8F9FA",
          border: "1px solid #E5E5EA",
          color: "#1C1C1E",
          height: d.swatch,
        }}
        maxLength={7}
        placeholder="#000000"
        spellCheck={false}
        autoComplete="off"
      />

      {/* Bouton pipette (EyeDropper API) */}
      {hasEyeDropper && (
        <button
          type="button"
          onClick={pickEyedropper}
          title="Pipette — cliquez puis choisissez une couleur à l'écran"
          className="flex items-center justify-center rounded-lg shrink-0 transition-colors hover:opacity-70"
          style={{
            width: d.btn,
            height: d.swatch,
            background: "#F2F2F7",
            border: "1px solid #E5E5EA",
            color: "#8E8E93",
          }}
        >
          <Pipette style={{ width: d.icon, height: d.icon }} />
        </button>
      )}
    </div>
  );
}
