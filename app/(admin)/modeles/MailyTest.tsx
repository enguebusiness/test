"use client";

import "./maily.css";
import dynamic from "next/dynamic";
import { useState } from "react";

const MailyEditor = dynamic(
  () => import("@maily-to/core").then((m) => ({ default: m.Editor })),
  { ssr: false }
);

export function MailyTest() {
  const [json, setJson] = useState<string | null>(null);

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-lg font-semibold">Test Maily Editor</h2>
      <div className="border rounded-2xl overflow-hidden bg-white">
        <MailyEditor
          config={{ hasMenuBar: true }}
          onUpdate={(editor) => setJson(JSON.stringify(editor.getJSON(), null, 2))}
        />
      </div>
      {json && (
        <pre className="text-xs bg-gray-100 p-4 rounded-xl overflow-auto max-h-48">
          {json}
        </pre>
      )}
    </div>
  );
}
