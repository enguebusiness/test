"use client";

import "./maily.css";
import "./maily-overrides.css";
import dynamic from "next/dynamic";
import type { Editor as TiptapEditor } from "@tiptap/core";
import type { JSONContent } from "@tiptap/core";
import { VariableExtension, getVariableSuggestions, ImageUploadExtension } from "@maily-to/core/extensions";
import { MAILY_VARIABLES } from "@/lib/campaigns/maily-variables";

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
  return (
    <Editor
      contentJson={contentJson}
      editable={editable}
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
        // Active le drag & drop et le clic pour uploader des images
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
