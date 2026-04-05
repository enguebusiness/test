import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Politique de confidentialité — Récurrence",
};

export default function PolitiqueConfidentialite() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold mb-2" style={{ color: "#1C1C1E" }}>
        Politique de confidentialité
      </h1>
      <p className="text-sm mb-8" style={{ color: "#8E8E93" }}>
        Dernière mise à jour : 5 avril 2026
      </p>

      {/* 1. Responsable de traitement */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          1. Responsable de traitement
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Le responsable de traitement des données personnelles collectées via la plateforme{" "}
          <strong>Récurrence</strong> est la société <strong>Hooklab</strong>, accessible à l'adresse{" "}
          <a href="https://hooklab.eu" style={{ color: "#5865F2" }}>hooklab.eu</a>.
          L'application est exploitée à l'adresse{" "}
          <a href="https://recurrence.hooklab.eu" style={{ color: "#5865F2" }}>recurrence.hooklab.eu</a>.
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Pour toute question relative à la protection de vos données personnelles, vous pouvez contacter
          Hooklab à l'adresse :{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: "#5865F2" }}>contact@hooklab.eu</a>.
        </p>
      </section>

      {/* 2. Données collectées */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          2. Données collectées
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Dans le cadre du programme de fidélité Récurrence, les données personnelles suivantes sont
          susceptibles d'être collectées et traitées :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-1" style={{ color: "#48484A" }}>
          <li>Adresse email</li>
          <li>Prénom et nom de famille</li>
          <li>Numéro de téléphone</li>
          <li>Date d'anniversaire (mois et jour uniquement)</li>
          <li>Historique des achats et des visites en boutique</li>
          <li>Solde de points de fidélité</li>
          <li>Tokens de notification (Apple Wallet, Google Wallet, notifications push Web)</li>
        </ul>

        <h3 className="text-base font-semibold mt-6 mb-2" style={{ color: "#1C1C1E" }}>
          2.1 Données de navigation
        </h3>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Lors de l'utilisation de l'application, des données techniques peuvent être collectées
          automatiquement : adresse IP, type de navigateur, pages consultées. Ces données sont
          utilisées uniquement à des fins techniques (sécurité, maintenance) et ne sont pas associées
          à un profil personnel identifiable.
        </p>
      </section>

      {/* 3. Finalités */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          3. Finalités du traitement
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Vos données personnelles sont traitées pour les finalités suivantes :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-1" style={{ color: "#48484A" }}>
          <li>
            <strong>Gestion du programme de fidélité</strong> : création et gestion de votre compte
            client, calcul et attribution de points, accès à votre carte de fidélité (Apple Wallet,
            Google Wallet).
          </li>
          <li>
            <strong>Communications marketing</strong> : envoi de messages personnalisés (email, SMS,
            notifications push) concernant les offres, promotions et actualités de la boutique,
            uniquement avec votre consentement préalable.
          </li>
          <li>
            <strong>Analyse comportementale anonymisée</strong> : production de statistiques agrégées
            et anonymisées afin d'améliorer les services proposés aux commerçants partenaires.
          </li>
          <li>
            <strong>Sécurité et prévention de la fraude</strong> : protection de l'intégrité du
            programme et des comptes utilisateurs.
          </li>
        </ul>
      </section>

      {/* 4. Base légale */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          4. Base légale des traitements
        </h2>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-2" style={{ color: "#48484A" }}>
          <li>
            <strong>Consentement explicite (art. 6.1.a RGPD)</strong> : la collecte de vos données
            et l'envoi de communications marketing reposent sur votre consentement libre, spécifique,
            éclairé et univoque, recueilli via un processus d'opt-in avec double confirmation par
            email.
          </li>
          <li>
            <strong>Intérêt légitime (art. 6.1.f RGPD)</strong> : le traitement à des fins de
            sécurité et de prévention de la fraude repose sur l'intérêt légitime de Hooklab à
            protéger son infrastructure et ses utilisateurs.
          </li>
          <li>
            <strong>Exécution d'un contrat (art. 6.1.b RGPD)</strong> : le traitement nécessaire
            au fonctionnement du programme de fidélité auquel vous avez adhéré.
          </li>
        </ul>
      </section>

      {/* 5. Durée de conservation */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          5. Durée de conservation
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Vos données personnelles sont conservées pendant toute la durée d'activité de votre compte
          client, et pendant une période de <strong>3 ans</strong> à compter de votre dernière
          activité (dernier achat, dernière connexion ou dernière interaction).
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          À l'expiration de cette durée, ou sur demande de votre part, vos données sont supprimées
          ou pseudonymisées, conformément aux exigences du RGPD.
        </p>
      </section>

      {/* 6. Droits */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          6. Vos droits
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Conformément au Règlement Général sur la Protection des Données (RGPD), vous disposez des
          droits suivants :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-1" style={{ color: "#48484A" }}>
          <li><strong>Droit d'accès (art. 15)</strong> : obtenir une copie de vos données personnelles.</li>
          <li><strong>Droit de rectification (art. 16)</strong> : corriger des données inexactes ou incomplètes.</li>
          <li><strong>Droit à l'effacement (art. 17)</strong> : demander la suppression de vos données ("droit à l'oubli").</li>
          <li><strong>Droit à la portabilité (art. 20)</strong> : recevoir vos données dans un format structuré et lisible par machine.</li>
          <li><strong>Droit d'opposition (art. 21)</strong> : vous opposer au traitement de vos données à des fins de marketing direct.</li>
          <li><strong>Droit à la limitation (art. 18)</strong> : demander la suspension temporaire du traitement de vos données.</li>
          <li><strong>Droit de retrait du consentement</strong> : retirer votre consentement à tout moment, sans affecter la licéité du traitement antérieur.</li>
        </ul>
        <p className="text-sm leading-relaxed mt-4" style={{ color: "#48484A" }}>
          Pour exercer ces droits, vous pouvez :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-2 space-y-1" style={{ color: "#48484A" }}>
          <li>
            Envoyer un email à{" "}
            <a href="mailto:contact@hooklab.eu" style={{ color: "#5865F2" }}>contact@hooklab.eu</a>
          </li>
          <li>
            Utiliser le bouton <strong>« Supprimer mes données »</strong> disponible directement sur
            votre fiche client dans l'application.
          </li>
        </ul>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Votre demande sera traitée dans un délai maximum d'un mois à compter de sa réception.
        </p>
      </section>

      {/* 7. Sous-traitants */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          7. Sous-traitants et transferts de données
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Hooklab fait appel aux sous-traitants suivants, avec lesquels des contrats de traitement
          de données conformes au RGPD ont été conclus :
        </p>
        <div className="mt-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Supabase</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
              Hébergement de la base de données et des fichiers. Les données sont hébergées sur des
              serveurs situés dans l'Union européenne.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Resend</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
              Service d'envoi d'emails transactionnels (confirmation d'inscription, notifications de
              fidélité).
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>SumUp</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
              Traitement des paiements en caisse. SumUp agit en tant que responsable de traitement
              indépendant pour les données relatives aux transactions de paiement.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Google Wallet / Apple Wallet</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
              Affichage des cartes de fidélité dématérialisées sur les appareils mobiles. Ces
              services sont soumis aux politiques de confidentialité respectives de Google et Apple.
            </p>
          </div>
        </div>
      </section>

      {/* 8. Cookies */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          8. Cookies
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          L'application Récurrence utilise uniquement des <strong>cookies techniques strictement
          nécessaires</strong> au bon fonctionnement du service :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-1" style={{ color: "#48484A" }}>
          <li>Cookie de session d'authentification</li>
          <li>Cookie de sélection de boutique (mémorisation du contexte de navigation)</li>
        </ul>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Aucun cookie de tracking, de publicité comportementale ou d'analyse de tiers n'est
          utilisé sur cette application. Aucun bandeau de consentement aux cookies n'est donc
          requis pour ces cookies techniques.
        </p>
      </section>

      {/* 9. Sécurité */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          9. Sécurité des données
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Hooklab met en œuvre des mesures techniques et organisationnelles appropriées pour
          protéger vos données personnelles contre tout accès non autorisé, modification,
          divulgation ou destruction : chiffrement des données en transit (HTTPS/TLS), politiques
          de contrôle d'accès basées sur les rôles (Row-Level Security), et hébergement sécurisé
          au sein de l'Union européenne.
        </p>
      </section>

      {/* 10. Autorité de contrôle */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          10. Autorité de contrôle
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Si vous estimez que le traitement de vos données personnelles constitue une violation du
          RGPD, vous avez le droit d'introduire une réclamation auprès de l'autorité de contrôle
          compétente en France :
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          <strong>Commission Nationale de l'Informatique et des Libertés (CNIL)</strong>
          <br />
          3 Place de Fontenoy — TSA 80715 — 75334 Paris Cedex 07
          <br />
          <a href="https://www.cnil.fr" style={{ color: "#5865F2" }}>www.cnil.fr</a>
        </p>
      </section>

      {/* 11. Contact DPO */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          11. Contact — Délégué à la Protection des Données
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Pour toute question relative à la protection de vos données personnelles ou pour exercer
          vos droits, contactez-nous à l'adresse :{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: "#5865F2" }}>contact@hooklab.eu</a>
        </p>
      </section>

      {/* 12. Modifications */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          12. Modifications de la présente politique
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Hooklab se réserve le droit de modifier la présente politique de confidentialité à tout
          moment, notamment pour se conformer à toute évolution légale, réglementaire ou
          jurisprudentielle. La date de dernière mise à jour figurant en haut de page sera
          actualisée à chaque modification. En cas de modification substantielle, les utilisateurs
          en seront informés par email.
        </p>
      </section>
    </main>
  );
}
