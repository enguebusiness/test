import { Section, Text } from "@react-email/components";
import { TransactionalBase } from "./TransactionalBase";

interface DuePet {
  petName:      string;
  breed:        string | null;
  ownerName:    string;
  daysSinceLast: number;
  idealFrequency: number;
}

interface BreedReminderEmailProps {
  shopName: string;
  pets:     DuePet[];
}

export function BreedReminderEmail({ shopName, pets }: BreedReminderEmailProps) {
  return (
    <TransactionalBase
      preview={`🐾 ${pets.length} chien${pets.length > 1 ? "s" : ""} à relancer cette semaine — ${shopName}`}
      shopName={shopName}
    >
      <Section style={{ padding: "36px 40px" }}>
        <Text style={{ fontSize: "22px", fontWeight: "800", color: "#1C1C1E", margin: "0 0 6px", letterSpacing: "-0.02em" }}>
          🐾 {pets.length} chien{pets.length > 1 ? "s" : ""} à relancer
        </Text>
        <Text style={{ fontSize: "14px", color: "#8E8E93", margin: "0 0 28px" }}>
          Basé sur la fréquence idéale de toilettage par race, voici les clients à contacter cette semaine.
        </Text>

        <div style={{ display: "flex", flexDirection: "column" as const, gap: "12px" }}>
          {pets.map((pet, i) => (
            <div key={i} style={{ background: i % 2 === 0 ? "#F8F9FA" : "#FFFFFF", borderRadius: "12px", padding: "16px 20px", border: "1px solid #E5E5EA" }}>
              <Text style={{ fontSize: "16px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 4px" }}>
                {pet.petName}{pet.breed ? ` · ${pet.breed}` : ""}
              </Text>
              <Text style={{ fontSize: "13px", color: "#48484A", margin: "0 0 4px" }}>
                Propriétaire : {pet.ownerName}
              </Text>
              <Text style={{ fontSize: "12px", color: "#FF9500", margin: 0, fontWeight: "600" }}>
                {pet.daysSinceLast}j depuis la dernière séance · fréquence recommandée : {pet.idealFrequency}j
              </Text>
            </div>
          ))}
        </div>

        <Text style={{ fontSize: "13px", color: "#AEAEB2", margin: "28px 0 0", lineHeight: "1.6" }}>
          Prenez une longueur d'avance — contactez-les avant qu'ils aillent voir ailleurs.
        </Text>
      </Section>
    </TransactionalBase>
  );
}
