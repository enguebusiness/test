import { Section, Text, Row, Column } from "@react-email/components";
import { TransactionalBase } from "./TransactionalBase";

interface MonthlyReportEmailProps {
  shopName: string;
  month: string;
  newCustomers: number;
  totalVisits: number;
  vouchersIssued: number;
  vouchersRedeemed: number;
}

export function MonthlyReportEmail({
  shopName,
  month,
  newCustomers,
  totalVisits,
  vouchersIssued,
  vouchersRedeemed,
}: MonthlyReportEmailProps) {
  const redemptionRate =
    vouchersIssued > 0
      ? Math.round((vouchersRedeemed / vouchersIssued) * 100)
      : 0;

  return (
    <TransactionalBase
      preview={`Rapport de fidélité ${month} — ${shopName}`}
      shopName={shopName}
    >
      <Section style={content}>
        <Text style={title}>Rapport mensuel</Text>
        <Text style={subtitle}>{month}</Text>

        {/* Métriques */}
        <Row style={metricsRow}>
          <Column style={metricCell}>
            <Text style={metricValue}>{newCustomers}</Text>
            <Text style={metricLabel}>Nouveaux clients</Text>
          </Column>
          <Column style={metricCell}>
            <Text style={metricValue}>{totalVisits}</Text>
            <Text style={metricLabel}>Visites enregistrées</Text>
          </Column>
        </Row>

        <Row style={metricsRow}>
          <Column style={metricCell}>
            <Text style={metricValue}>{vouchersIssued}</Text>
            <Text style={metricLabel}>Bons émis</Text>
          </Column>
          <Column style={metricCell}>
            <Text style={metricValue}>{redemptionRate}%</Text>
            <Text style={metricLabel}>Taux d'utilisation</Text>
          </Column>
        </Row>

        <Text style={note}>
          Ce rapport est généré automatiquement le 1er de chaque mois. Les
          données couvrent la période du mois précédent.
        </Text>
      </Section>
    </TransactionalBase>
  );
}

export default MonthlyReportEmail;

const content = { padding: "32px 40px" };

const title = {
  fontSize: "22px",
  fontWeight: "700",
  color: "#1a1a2e",
  margin: "0 0 4px",
};

const subtitle = {
  fontSize: "14px",
  color: "#999999",
  textTransform: "capitalize" as const,
  margin: "0 0 32px",
};

const metricsRow = {
  marginBottom: "16px",
};

const metricCell = {
  backgroundColor: "#fafaf8",
  border: "1px solid #e5e5e5",
  borderRadius: "4px",
  padding: "20px",
  textAlign: "center" as const,
  width: "48%",
};

const metricValue = {
  fontSize: "36px",
  fontWeight: "800",
  color: "#1a1a2e",
  margin: "0 0 4px",
  lineHeight: "1",
};

const metricLabel = {
  fontSize: "12px",
  color: "#999999",
  textTransform: "uppercase" as const,
  letterSpacing: "0.06em",
  margin: 0,
};

const note = {
  fontSize: "12px",
  color: "#bbbbbb",
  marginTop: "24px",
  lineHeight: "18px",
};
