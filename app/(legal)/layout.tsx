export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: "#F2F2F7", minHeight: "100vh" }}>
      <div style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E5EA" }} className="sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="https://hooklab.eu" className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>
            Hooklab
          </a>
          <nav className="flex gap-4 text-sm" style={{ color: "#8E8E93" }}>
            <a href="/politique-confidentialite" style={{ color: "#8E8E93" }}>Confidentialité</a>
            <a href="/cgu" style={{ color: "#8E8E93" }}>CGU</a>
            <a href="/dpa" style={{ color: "#8E8E93" }}>DPA</a>
          </nav>
        </div>
      </div>
      {children}
      <footer className="max-w-3xl mx-auto px-6 py-8 mt-8" style={{ borderTop: "1px solid #E5E5EA" }}>
        <p className="text-sm" style={{ color: "#8E8E93" }}>
          © 2026 Hooklab — OZANO Enguerrand, entrepreneur individuel — SIRET 994 538 932 00017
        </p>
        <p className="text-sm mt-1" style={{ color: "#8E8E93" }}>
          35 Rue Moïse Lambert — 59148 Flines-lez-Raches —{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: "#5865F2" }}>contact@hooklab.eu</a>
          {" "}—{" "}
          <a href="https://hooklab.eu" style={{ color: "#5865F2" }}>hooklab.eu</a>
        </p>
      </footer>
    </div>
  );
}
