import { Section, Text, Button } from "@react-email/components";
import { TransactionalBase } from "./TransactionalBase";

interface ShopInvitationEmailProps {
  shopName: string;
  registrationUrl: string;
}

export function ShopInvitationEmail({ shopName, registrationUrl }: ShopInvitationEmailProps) {
  return (
    <TransactionalBase
      preview={`Votre espace ${shopName} est prêt — Créez votre accès`}
      shopName="Récurrence par Hooklab"
    >
      <Section style={{ padding: "32px 40px" }}>
        <Text style={heading}>Bonjour,</Text>
        <Text style={paragraph}>
          Votre espace <strong>{shopName}</strong> a été créé sur{" "}
          <strong>Récurrence</strong>. Il ne vous reste plus qu'à créer votre
          compte pour commencer à fidéliser vos client(e)s.
        </Text>

        <Section style={infoBox}>
          <Text style={infoTitle}>Ce que vous allez pouvoir faire</Text>
          <Text style={infoText}>
            • Enregistrer vos client(e)s et suivre leurs visites{"\n"}
            • Envoyer des remises et des messages personnalisés{"\n"}
            • Consulter vos statistiques en temps réel
          </Text>
        </Section>

        <Section style={{ textAlign: "center", margin: "32px 0 16px" }}>
          <Button href={registrationUrl} style={primaryButton}>
            Créer mon accès
          </Button>
        </Section>

        <Text style={note}>
          Ce lien est à usage unique et expire dans 7 jours. Si vous n'êtes
          pas à l'origine de cette invitation, ignorez cet email.
        </Text>
      </Section>
    </TransactionalBase>
  );
}

export default ShopInvitationEmail;

const heading = {
  fontSize: "18px",
  fontWeight: "600" as const,
  color: "#1a1a2e",
  margin: "0 0 16px",
};

const paragraph = {
  fontSize: "15px",
  lineHeight: "24px",
  color: "#444444",
  margin: "0 0 24px",
};

const infoBox = {
  backgroundColor: "#f5f3ee",
  borderLeft: "3px solid #5865F2",
  borderRadius: "2px",
  padding: "16px 20px",
  margin: "0 0 32px",
};

const infoTitle = {
  fontSize: "11px",
  fontWeight: "700" as const,
  color: "#999999",
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
  margin: "0 0 8px",
};

const infoText = {
  fontSize: "14px",
  lineHeight: "22px",
  color: "#1a1a2e",
  margin: 0,
  whiteSpace: "pre-line" as const,
};

const primaryButton = {
  backgroundColor: "#1a1a2e",
  borderRadius: "3px",
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: "600" as const,
  padding: "14px 32px",
  textDecoration: "none",
  display: "inline-block" as const,
};

const note = {
  fontSize: "12px",
  color: "#999999",
  textAlign: "center" as const,
  margin: "8px 0 0",
};
