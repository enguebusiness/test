/**
 * Injecte les protections anti-mode-sombre dans un HTML d'email.
 *
 * Stratégie multi-couches :
 * 1. `color-scheme: light only` sur <html> + meta + :root  → Apple Mail iOS 13+, Outlook Mobile
 * 2. Bloc @media (prefers-color-scheme: dark) qui force les
 *    backgrounds/couleurs de texte en mode sombre sur les clients
 *    qui ignorent color-scheme (Gmail Android, Samsung Mail, etc.)
 */
export function forceEmailLightMode(html: string): string {
  const darkOverride = `
  @media (prefers-color-scheme: dark) {
    :root, html, body {
      color-scheme: light only !important;
      background-color: #F2F2F7 !important;
      color: #1C1C1E !important;
    }
    table, td, tr, th, div, p, span, a, h1, h2, h3, h4, h5, h6, li, ul, ol {
      color: inherit !important;
      background-color: transparent !important;
      border-color: inherit !important;
    }
    /* Restaure les conteneurs blancs */
    .email-container, [class="email-container"] {
      background-color: #ffffff !important;
    }
    /* Restaure le fond de page */
    .email-wrapper, [class="email-wrapper"] {
      background-color: #F2F2F7 !important;
    }
    /* Empêche l'inversion du texte de pied de page */
    .email-footer, [class="email-footer"] {
      color: #AEAEB2 !important;
    }
    /* Empêche l'inversion des images (iOS Mail peut les ré-inverser) */
    img { filter: none !important; }
  }`;

  // 1. Ajoute style="color-scheme: light only;" sur <html>
  html = html.replace(
    /<html([^>]*)>/i,
    (_, attrs) => {
      // Retire un éventuel style existant contenant color-scheme, puis le réécrit
      const cleaned = attrs.replace(/\s*style="[^"]*color-scheme[^"]*"/i, "");
      return `<html${cleaned} style="color-scheme: light only;">`;
    }
  );

  // 2. Met à jour / ajoute les meta color-scheme
  if (/<meta[^>]*name="color-scheme"/i.test(html)) {
    html = html.replace(
      /<meta([^>]*)name="color-scheme"([^>]*)>/i,
      '<meta name="color-scheme" content="light only" />'
    );
  } else {
    html = html.replace(/<head>/i, '<head>\n<meta name="color-scheme" content="light only" />');
  }

  if (/<meta[^>]*name="supported-color-schemes"/i.test(html)) {
    html = html.replace(
      /<meta([^>]*)name="supported-color-schemes"([^>]*)>/i,
      '<meta name="supported-color-schemes" content="light" />'
    );
  } else {
    html = html.replace(
      /<meta[^>]*name="color-scheme"[^>]*>/i,
      (m) => `${m}\n<meta name="supported-color-schemes" content="light" />`
    );
  }

  // 3. Met à jour / ajoute :root { color-scheme: light only } dans le CSS existant
  if (/:root\s*\{[^}]*color-scheme/i.test(html)) {
    html = html.replace(
      /(:root\s*\{[^}]*)color-scheme\s*:[^;]+;/i,
      "$1color-scheme: light only;"
    );
  } else {
    // Injecte avant le premier </style>
    html = html.replace(/<\/style>/i, "  :root { color-scheme: light only; }\n</style>");
  }

  // 4. Injecte le bloc @media dark avant </style> (seulement si pas déjà présent)
  if (!html.includes("prefers-color-scheme: dark")) {
    html = html.replace(/<\/style>/i, `${darkOverride}\n</style>`);
  }

  return html;
}
