import { getSupabaseAdminClient } from "@/lib/supabase/admin";

interface SendSmsParams {
  shopId: string;
  customerId?: string | null;
  to: string;          // E.164
  message: string;
  messageType: string; // 'appointment_reminder' | 'marketing' | ...
  senderName?: string; // max 11 chars alphanum, default "Recurrence"
}

/**
 * Envoie un SMS transactionnel via l'API Brevo et logue l'envoi dans sms_logs.
 * La clé API est lue depuis BREVO_API_KEY.
 */
export async function sendSms(params: SendSmsParams): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) throw new Error("BREVO_API_KEY non défini");

  const sender = (params.senderName ?? "Recurrence").slice(0, 11);

  const res = await fetch("https://api.brevo.com/v3/transactionalSMS/sms", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender,
      recipient: params.to,
      content: params.message,
      type: "transactional",
    }),
  });

  const status = res.ok ? "sent" : "failed";

  // Log dans sms_logs (non-bloquant en cas d'échec du log)
  const admin = getSupabaseAdminClient();
  await (admin as any).from("sms_logs").insert({
    shop_id:      params.shopId,
    customer_id:  params.customerId ?? null,
    message_type: params.messageType,
    to_phone:     params.to,
    status,
  }).then(() => {}).catch(console.error);

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Brevo SMS error ${res.status}: ${body}`);
  }
}
