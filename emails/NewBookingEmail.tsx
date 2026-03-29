import { Section, Text, Row, Column } from "@react-email/components";
import { TransactionalBase } from "./TransactionalBase";

interface NewBookingEmailProps {
  shopName:     string;
  firstName:    string;
  lastName:     string | null;
  petName:      string | null;
  service:      string | null;
  dateLabel:    string;  // "Mardi 3 juin à 14h00"
  durationLabel: string;
  notes:        string | null;
}

const SERVICES: Record<string, string> = {
  toilettage_complet: "Toilettage complet",
  bain_coupe:         "Bain + Coupe",
  bain_seul:          "Bain seul",
  coupe_seule:        "Coupe seule",
  griffes:            "Coupe griffes",
  autre:              "Prestation",
};

export function NewBookingEmail({
  shopName, firstName, lastName, petName, service, dateLabel, durationLabel, notes,
}: NewBookingEmailProps) {
  const clientName    = [firstName, lastName].filter(Boolean).join(" ") || "Un(e) client(e)";
  const serviceLabel  = service ? (SERVICES[service] ?? service) : null;

  return (
    <TransactionalBase preview={`📅 Nouvelle réservation — ${clientName} le ${dateLabel}`} shopName={shopName}>
      <Section style={{ padding: "36px 40px" }}>
        <Text style={{ fontSize: "22px", fontWeight: "800", color: "#1C1C1E", margin: "0 0 6px", letterSpacing: "-0.02em" }}>
          📅 Nouvelle réservation en ligne
        </Text>
        <Text style={{ fontSize: "14px", color: "#8E8E93", margin: "0 0 28px" }}>
          Un(e) client(e) vient de réserver via votre page de prise de rendez-vous.
        </Text>

        <div style={{ background: "#F8F9FA", borderRadius: "16px", padding: "20px 24px", marginBottom: "24px" }}>
          <Text style={{ fontSize: "13px", fontWeight: "700", color: "#AEAEB2", textTransform: "uppercase" as const, letterSpacing: "0.08em", margin: "0 0 12px" }}>
            Détails du rendez-vous
          </Text>
          <Text style={{ fontSize: "20px", fontWeight: "800", color: "#1C1C1E", margin: "0 0 10px", letterSpacing: "-0.02em" }}>
            {dateLabel}
          </Text>

          <Row style={{ marginBottom: "6px" }}>
            <Column><Text style={{ fontSize: "14px", color: "#48484A", margin: 0 }}>👤 {clientName}</Text></Column>
          </Row>
          {petName && (
            <Row style={{ marginBottom: "6px" }}>
              <Column><Text style={{ fontSize: "14px", color: "#48484A", margin: 0 }}>🐾 {petName}</Text></Column>
            </Row>
          )}
          {serviceLabel && (
            <Row style={{ marginBottom: "6px" }}>
              <Column><Text style={{ fontSize: "14px", color: "#48484A", margin: 0 }}>✂️ {serviceLabel} · {durationLabel}</Text></Column>
            </Row>
          )}
          {notes && (
            <Row>
              <Column><Text style={{ fontSize: "14px", color: "#8E8E93", margin: "8px 0 0", fontStyle: "italic" }}>« {notes} »</Text></Column>
            </Row>
          )}
        </div>

        <Text style={{ fontSize: "13px", color: "#AEAEB2", margin: 0, lineHeight: "1.6" }}>
          Retrouvez ce rendez-vous dans votre agenda Récurrence.
        </Text>
      </Section>
    </TransactionalBase>
  );
}
