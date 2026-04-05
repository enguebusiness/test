import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Conditions générales d'utilisation — Récurrence",
};

export default function CGU() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold mb-2" style={{ color: "#1C1C1E" }}>
        Conditions générales d'utilisation
      </h1>
      <p className="text-sm mb-8" style={{ color: "#8E8E93" }}>
        Dernière mise à jour : 5 avril 2026
      </p>

      {/* 1. Objet */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          1. Objet
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          <strong>Récurrence</strong> est une plateforme SaaS (Software as a Service) de
          fidélisation client éditée par la société <strong>Hooklab</strong> (
          <a href="https://hooklab.eu" style={{ color: "#5865F2" }}>hooklab.eu</a>), accessible à
          l'adresse{" "}
          <a href="https://recurrence.hooklab.eu" style={{ color: "#5865F2" }}>
            recurrence.hooklab.eu
          </a>
          .
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Les présentes Conditions Générales d'Utilisation (CGU) régissent l'accès et l'utilisation
          de la plateforme Récurrence par tout professionnel souscrivant au service. Elles
          constituent un contrat entre Hooklab et l'utilisateur professionnel (ci-après « le
          Commerçant »).
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          En accédant à la plateforme et en utilisant les services Récurrence, le Commerçant accepte
          sans réserve les présentes CGU.
        </p>
      </section>

      {/* 2. Accès */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          2. Accès à la plateforme
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          L'accès à Récurrence est <strong>réservé aux professionnels</strong> (commerçants,
          exploitants de points de vente, prestataires de services). L'inscription implique la
          création d'un compte professionnel et la fourniture d'informations exactes et à jour.
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Hooklab se réserve le droit de refuser ou de suspendre tout accès en cas de non-respect
          des présentes CGU, d'utilisation frauduleuse ou abusive de la plateforme, ou d'informations
          fournies inexactes.
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Chaque Commerçant est responsable de la confidentialité de ses identifiants de connexion
          et de toute activité réalisée depuis son compte.
        </p>
      </section>

      {/* 3. Utilisation */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          3. Obligations du Commerçant
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          En utilisant la plateforme Récurrence, le Commerçant s'engage à :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-2" style={{ color: "#48484A" }}>
          <li>
            <strong>Obtenir le consentement préalable</strong> de ses clients avant de les inscrire
            au programme de fidélité, conformément aux dispositions du RGPD et de la loi Informatique
            et Libertés. Ce consentement doit être libre, spécifique, éclairé et univoque.
          </li>
          <li>
            <strong>Ne pas envoyer de communications non sollicitées</strong> : le Commerçant
            s'interdit tout envoi de messages (email, SMS, notifications push) à des destinataires
            n'ayant pas explicitement consenti à recevoir des communications de sa part.
          </li>
          <li>
            <strong>Respecter la réglementation applicable</strong> à la protection des données
            personnelles de ses propres clients, notamment le RGPD (Règlement UE 2016/679), la
            directive ePrivacy et toute législation nationale applicable.
          </li>
          <li>
            N'utiliser la plateforme qu'à des fins <strong>légales et conformes</strong> à son
            activité professionnelle déclarée.
          </li>
          <li>
            Ne pas tenter de compromettre la sécurité, l'intégrité ou la disponibilité de la
            plateforme.
          </li>
        </ul>
      </section>

      {/* 4. Données */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          4. Traitement des données personnelles — Sous-traitance
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Dans le cadre de l'utilisation de Récurrence, le Commerçant collecte et gère des données
          personnelles relatives à ses clients (consommateurs finaux). À ce titre :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-2" style={{ color: "#48484A" }}>
          <li>
            Le <strong>Commerçant est responsable de traitement</strong> au sens du RGPD,
            vis-à-vis de ses propres clients.
          </li>
          <li>
            <strong>Hooklab agit en tant que sous-traitant</strong> pour le compte du Commerçant,
            conformément à l'article 28 du RGPD. Hooklab traite les données des clients du
            Commerçant uniquement selon ses instructions et pour les finalités définies dans les
            présentes CGU.
          </li>
          <li>
            Le Commerçant garantit disposer de tous les droits et consentements nécessaires pour
            confier le traitement des données de ses clients à Hooklab.
          </li>
        </ul>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Un accord de traitement des données (DPA — Data Processing Agreement) peut être fourni
          sur demande à l'adresse{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: "#5865F2" }}>contact@hooklab.eu</a>.
        </p>
      </section>

      {/* 5. Responsabilité */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          5. Responsabilité
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Hooklab met à disposition une plateforme technique et ne peut en aucun cas être tenu
          responsable de l'usage fait par les Commerçants, notamment :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-1" style={{ color: "#48484A" }}>
          <li>Des communications envoyées par les Commerçants à leurs clients.</li>
          <li>Du non-respect par les Commerçants de leurs obligations légales en matière de RGPD.</li>
          <li>Des informations erronées ou inexactes renseignées par les Commerçants ou leurs clients.</li>
          <li>Des dommages indirects résultant de l'utilisation ou de l'impossibilité d'utiliser la plateforme.</li>
        </ul>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          La responsabilité de Hooklab, si elle venait à être engagée, est expressément limitée aux
          dommages directs et au montant des sommes versées par le Commerçant au cours des douze
          derniers mois précédant le fait générateur.
        </p>
      </section>

      {/* 6. Disponibilité */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          6. Disponibilité du service
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Hooklab s'engage à maintenir la plateforme Récurrence disponible dans des conditions
          raisonnables, et à mettre en œuvre les mesures techniques nécessaires pour assurer la
          continuité du service.
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Toutefois, Hooklab ne garantit pas une disponibilité de 100% et ne saurait être tenu
          responsable des interruptions résultant de :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-1" style={{ color: "#48484A" }}>
          <li>Opérations de maintenance planifiées ou d'urgence.</li>
          <li>Défaillances de services tiers (hébergement, fournisseurs d'infrastructure).</li>
          <li>Événements de force majeure.</li>
          <li>Actes malveillants extérieurs (cyberattaques).</li>
        </ul>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Les interruptions planifiées feront l'objet d'une communication préalable dans la mesure
          du possible.
        </p>
      </section>

      {/* 7. Propriété intellectuelle */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          7. Propriété intellectuelle
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          L'ensemble des éléments constitutifs de la plateforme Récurrence (code source, design,
          interface, marques, logos, bases de données) est la propriété exclusive de Hooklab ou de
          ses partenaires et est protégé par les lois relatives à la propriété intellectuelle.
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Toute reproduction, modification, distribution ou exploitation non autorisée est
          strictement interdite.
        </p>
      </section>

      {/* 8. Résiliation */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          8. Résiliation
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Le Commerçant peut supprimer son compte et mettre fin à son abonnement à tout moment,
          sans préavis ni frais de résiliation, depuis les paramètres de son compte ou en contactant
          Hooklab à l'adresse{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: "#5865F2" }}>contact@hooklab.eu</a>.
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          En cas de résiliation, les données du Commerçant et de ses clients seront supprimées
          conformément à la politique de confidentialité de Récurrence, dans un délai de 90 jours
          à compter de la clôture du compte, sauf obligation légale de conservation.
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Hooklab se réserve le droit de suspendre ou résilier unilatéralement l'accès d'un
          Commerçant en cas de violation grave des présentes CGU, avec notification préalable sauf
          urgence.
        </p>
      </section>

      {/* 9. Modifications des CGU */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          9. Modifications des CGU
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Hooklab se réserve le droit de modifier les présentes CGU à tout moment. Les Commerçants
          seront informés de toute modification substantielle par email avec un préavis raisonnable.
          La poursuite de l'utilisation de la plateforme après notification vaut acceptation des
          nouvelles CGU.
        </p>
      </section>

      {/* 10. Droit applicable */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          10. Droit applicable et juridiction compétente
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Les présentes CGU sont régies par le <strong>droit français</strong>. En cas de litige
          relatif à l'interprétation ou à l'exécution des présentes, et à défaut de résolution
          amiable dans un délai de 30 jours à compter de la notification du différend, les
          tribunaux compétents de <strong>Paris</strong> seront seuls compétents.
        </p>
      </section>

      {/* 11. Contact */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          11. Contact
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Pour toute question relative aux présentes CGU ou à l'utilisation de la plateforme
          Récurrence, contactez Hooklab à :{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: "#5865F2" }}>contact@hooklab.eu</a>
        </p>
        <p className="text-sm leading-relaxed mt-2" style={{ color: "#48484A" }}>
          Site principal :{" "}
          <a href="https://hooklab.eu" style={{ color: "#5865F2" }}>hooklab.eu</a>
        </p>
      </section>
    </main>
  );
}
