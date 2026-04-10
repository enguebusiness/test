import { Maily } from "@maily-to/render";
import type { JSONContent } from "@tiptap/core";
import type { MailyVars } from "./maily-variables";

/**
 * Rend un JSON Maily en HTML email avec substitution des variables.
 * Utilisé par les crons et l'API d'envoi.
 */
export async function renderMailyTemplate(
  contentJson: JSONContent,
  vars: MailyVars
): Promise<string> {
  const maily = new Maily(contentJson);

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

  return maily.render();
}
