import { Maily } from "@maily-to/render";
import type { JSONContent } from "@tiptap/core";
import type { MailyVars } from "./maily-variables";

/**
 * Transforme tous les src d'image relatifs en URLs absolues.
 * Les clients email ne peuvent pas résoudre les chemins relatifs.
 */
function makeUrlsAbsolute(node: JSONContent, base: string): JSONContent {
  const out: JSONContent = { ...node };
  if ((out.type === "image" || out.type === "logo") && out.attrs?.src) {
    const src = out.attrs.src as string;
    if (src && !src.startsWith("http://") && !src.startsWith("https://")) {
      out.attrs = { ...out.attrs, src: `${base}${src.startsWith("/") ? "" : "/"}${src}` };
    }
  }
  if (out.content) out.content = out.content.map(n => makeUrlsAbsolute(n, base));
  return out;
}

/**
 * Corrige les liens de désabonnement dans le JSON Maily.
 * Les anciens templates ont href: null sur le lien "Se désabonner" —
 * on le remplace par "{unsubscribeUrl}" avant rendu.
 */
function fixUnsubscribeHref(node: JSONContent): JSONContent {
  const out: JSONContent = { ...node };
  if (out.marks) {
    out.marks = out.marks.map(mark => {
      if (
        mark.type === "link" &&
        (mark.attrs?.href == null || mark.attrs.href === "") &&
        typeof out.text === "string" &&
        /d[ée]sabonner|unsubscribe/i.test(out.text)
      ) {
        return { ...mark, attrs: { ...mark.attrs, href: "{unsubscribeUrl}" } };
      }
      return mark;
    });
  }
  if (out.content) out.content = out.content.map(fixUnsubscribeHref);
  return out;
}

/**
 * Rend un JSON Maily en HTML email avec substitution des variables.
 * Utilisé par les crons et l'API d'envoi.
 */
export async function renderMailyTemplate(
  contentJson: JSONContent,
  vars: MailyVars,
  appUrl?: string
): Promise<string> {
  const patched = fixUnsubscribeHref(contentJson);
  const json = appUrl ? makeUrlsAbsolute(patched, appUrl.replace(/\/$/, "")) : patched;
  const maily = new Maily(json);

  maily.setVariableValues({
    firstName:      vars.firstName      ?? "",
    shopName:       vars.shopName       ?? "",
    points:         vars.points         ?? "0",
    visitCount:     vars.visitCount     ?? "0",
    reward:         vars.reward         ?? "",
    storeAddress:   vars.storeAddress   ?? "",
    storePhone:     vars.storePhone     ?? "",
    storeHours:     vars.storeHours     ?? "",
    unsubscribeUrl: vars.unsubscribeUrl ?? "",
  });

  const html = await maily.render();
  // Maily doesn't substitute variables in link href attributes — handle it here
  return html.replace(/\{unsubscribeUrl\}/g, vars.unsubscribeUrl ?? "");
}
