"use client";

import "./maily.css";
import dynamic from "next/dynamic";
import type { Editor as TiptapEditor } from "@tiptap/core";
import type { JSONContent } from "@tiptap/core";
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

export function MailyEditor({ contentJson, onChange, editable = true }: Props) {
  const handleImageUpload = async (file: Blob): Promise<string> => {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: form });
    if (!res.ok) throw new Error("Upload échoué");
    const data = await res.json();
    return data.url as string;
  };

  return (
    <Editor
      contentJson={contentJson}
      editable={editable}
      config={{
        hasMenuBar: true,
        spellCheck: false,
        wrapClassName: "rounded-2xl border border-[#E5E5EA] bg-white min-h-[400px]",
      }}
      blocks={[
        {
          title: "Variables",
          commands: MAILY_VARIABLES.map((v) => ({
            title: v.label,
            description: `Insère {{${v.name}}}`,
            searchTerms: [v.name, v.label],
            command: ({ editor, range }: { editor: TiptapEditor; range: { from: number; to: number } }) => {
              editor
                .chain()
                .focus()
                .deleteRange(range)
                .insertContent({
                  type: "variable",
                  attrs: { id: v.name, fallback: "", required: false },
                })
                .run();
            },
          })),
        },
      ]}
      extensions={[]}
      onUpdate={(editor: TiptapEditor) => {
        onChange?.(editor.getJSON());
      }}
    />
  );
}
