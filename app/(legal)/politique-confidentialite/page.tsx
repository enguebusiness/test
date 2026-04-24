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
        Dernière mise à jour : 23 avril 2026
      </p>

      {/* 1. Responsable de traitement */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          1. Responsable de traitement
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Le responsable de traitement des données personnelles collectées via la plateforme{" "}
          <strong>Récurrence</strong> est :<br />
          <strong>Hooklab — OZANO Enguerrand</strong>, entrepreneur individuel<br />
          SIRET : 994 538 932 00017<br />
          35 Rue Moïse Lambert — 59148 Flines-lez-Raches<br />
          <a href="https://hooklab.eu" style={{ color: "#5865F2" }}>hooklab.eu</a>{" "}—{" "}
          <a href="https://recurrence.hooklab.eu" style={{ color: "#5865F2" }}>recurrence.hooklab.eu</a>
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Pour toute question relative à la protection de vos données personnelles :{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: "#5865F2" }}>contact@hooklab.eu</a>
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          <strong>Note sur la responsabilité conjointe :</strong> pour les campagnes de communication
          marketing (emails, SMS, notifications), Hooklab et le commerçant auprès duquel vous êtes
          inscrit agissent en qualité de{" "}
          <strong>responsables conjoints du traitement</strong> au sens de l'article 26 du RGPD.
          Le détail de cet accord est disponible dans notre{" "}
          <a href="/dpa" style={{ color: "#5865F2" }}>accord de traitement des données (DPA)</a>.
        </p>
      </section>

      {/* 2. Données collectées */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          2. Données collectées
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Dans le cadre du programme de fidélité Récurrence, les données personnelles suivantes
          peuvent être collectées et traitées :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-1" style={{ color: "#48484A" }}>
          <li>Adresse email</li>
          <li>Prénom et nom de famille</li>
          <li>Numéro de téléphone (optionnel)</li>
          <li>Date d'anniversaire (mois et jour uniquement, optionnel)</li>
          <li>Historique des visites et des achats en boutique</li>
          <li>Solde de points de fidélité et paliers débloqués</li>
          <li>Consentement aux communications marketing et date d'opt-in</li>
        </ul>

        <h3 className="text-base font-semibold mt-6 mb-2" style={{ color: "#1C1C1E" }}>
          2.1 Données de navigation
        </h3>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Lors de l'utilisation de l'application, des données techniques peuvent être collectées
          automatiquement : adresse IP (pour la limitation de débit et la sécurité), type de
          navigateur. Ces données sont utilisées uniquement à des fins techniques et ne sont pas
          associées à un profil personnel identifiable.
        </p>
      </section>

      {/* 3. Finalités */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          3. Finalités du traitement
        </h2>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-2" style={{ color: "#48484A" }}>
          <li>
            <strong>Gestion du programme de fidélité</strong> : création et gestion de votre compte
            client, calcul et attribution de points, suivi des paliers de récompense, accès à votre
            page de fidélité personnelle.
          </li>
          <li>
            <strong>Communications marketing</strong> : envoi d'emails personnalisés (confirmation
            d'inscription, campagnes de fidélisation, offres spéciales) uniquement avec votre
            consentement préalable exprès.
          </li>
          <li>
            <strong>Statistiques agrégées</strong> : production de statistiques anonymisées afin
            d'aider les commerçants à comprendre leur activité. Ces statistiques ne permettent pas
            d'identifier un individu.
          </li>
          <li>
            <strong>Sécurité et prévention de la fraude</strong> : journaux d'audit, limitation du
            débit des requêtes, protection de l'intégrité du programme.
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
            éclairé et univoque, recueilli à l'inscription avec confirmation par email (double opt-in).
          </li>
          <li>
            <strong>Exécution d'un contrat (art. 6.1.b RGPD)</strong> : le traitement nécessaire
            au fonctionnement du programme de fidélité auquel vous avez adhéré.
          </li>
          <li>
            <strong>Intérêt légitime (art. 6.1.f RGPD)</strong> : sécurité de l'infrastructure,
            prévention de la fraude et tenue des journaux d'audit.
          </li>
        </ul>
      </section>

      {/* 5. Hébergement et sécurité */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          5. Hébergement et sécurité des données
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          L'ensemble des données personnelles est hébergé sur un serveur privé virtuel (VPS){" "}
          <strong>OVH sp. z o.o.</strong> situé en <strong>Pologne (Union européenne)</strong>.
          La Pologne est un État membre de l'UE — le RGPD s'y applique directement et aucun transfert
          hors UE n'est effectué pour l'hébergement.
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Les mesures de sécurité mises en place comprennent notamment :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-2 space-y-1" style={{ color: "#48484A" }}>
          <li>
            <strong>Chiffrement des données au repos</strong> : les données personnelles (nom,
            prénom, email, téléphone) sont chiffrées en base de données avec l'algorithme{" "}
            <strong>AES-256-GCM</strong>. Même en cas d'accès physique au serveur, ces données sont
            illisibles sans la clé de chiffrement.
          </li>
          <li>
            <strong>Chiffrement en transit</strong> : toutes les communications entre votre
            navigateur et le serveur sont chiffrées via HTTPS / TLS.
          </li>
          <li>
            <strong>Isolation par boutique</strong> : chaque boutique dispose de sa propre base de
            données isolée ; un commerçant ne peut pas accéder aux données d'un autre.
          </li>
          <li>
            <strong>Contrôle d'accès</strong> : authentification par session sécurisée, journal
            d'audit des actions sensibles, limitation du nombre de requêtes.
          </li>
        </ul>
        <p className="text-sm leading-relaxed mt-4 font-medium" style={{ color: "#1C1C1E" }}>
          Vos données ne sont jamais vendues, louées ou cédées à des tiers à des fins commerciales.
        </p>
      </section>

      {/* 6. Durée de conservation */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          6. Durée de conservation
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Vos données personnelles sont conservées pendant toute la durée d'activité de votre compte
          client, et pendant une période de <strong>3 ans</strong> à compter de votre dernière
          activité (dernière visite ou dernière interaction).
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          À l'expiration de cette durée, ou sur demande de votre part, vos données sont
          pseudonymisées ou supprimées conformément aux exigences du RGPD.
        </p>
      </section>

      {/* 7. Droits */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          7. Vos droits
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Conformément au RGPD, vous disposez des droits suivants :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-1" style={{ color: "#48484A" }}>
          <li><strong>Droit d'accès (art. 15)</strong> : obtenir une copie de vos données.</li>
          <li><strong>Droit de rectification (art. 16)</strong> : corriger des données inexactes.</li>
          <li><strong>Droit à l'effacement (art. 17)</strong> : demander la pseudonymisation ou la suppression complète de vos données.</li>
          <li><strong>Droit à la portabilité (art. 20)</strong> : recevoir vos données dans un format structuré.</li>
          <li><strong>Droit d'opposition (art. 21)</strong> : vous opposer au traitement à des fins de marketing.</li>
          <li><strong>Droit à la limitation (art. 18)</strong> : demander la suspension temporaire du traitement.</li>
          <li><strong>Retrait du consentement</strong> : à tout moment, via le lien de désabonnement présent dans chaque email.</li>
        </ul>
        <p className="text-sm leading-relaxed mt-4" style={{ color: "#48484A" }}>
          Pour exercer ces droits :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-2 space-y-1" style={{ color: "#48484A" }}>
          <li>
            Par email :{" "}
            <a href="mailto:contact@hooklab.eu" style={{ color: "#5865F2" }}>contact@hooklab.eu</a>
          </li>
          <li>
            Via le lien <strong>« Se désabonner »</strong> présent dans chaque email — vous accédez
            directement à la page de gestion de vos données (pseudonymisation ou suppression complète).
          </li>
        </ul>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Votre demande sera traitée dans un délai maximum d'un mois à compter de sa réception.
        </p>
      </section>

      {/* 8. Sous-traitants */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          8. Sous-traitants
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Hooklab fait appel aux sous-traitants suivants, sélectionnés pour leur conformité au RGPD :
        </p>
        <div className="mt-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>OVH sp. z o.o. — hébergement</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
              Hébergement du serveur applicatif, des bases de données et du stockage de fichiers.
              Serveurs situés en <strong>Pologne (UE)</strong>. Toutes les données sont chiffrées au
              repos (AES-256-GCM) avant stockage.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Resend Inc. — envoi d'emails</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
              Service d'envoi d'emails transactionnels et marketing (confirmation d'inscription,
              campagnes de fidélisation). Seuls le prénom et l'email sont transmis pour l'envoi.
              Resend est localisé aux États-Unis — le transfert est encadré par des{" "}
              <strong>clauses contractuelles types (SCC)</strong> conformément à l'article 46 du RGPD.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Brevo SAS — envoi de SMS</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
              Service d'envoi de SMS transactionnels et marketing, uniquement si vous avez donné votre
              consentement explicite aux communications par SMS. Seul votre numéro de téléphone est
              transmis. Brevo est localisé en <strong>France (UE)</strong>.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Stripe Inc. — paiement</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
              Traitement des paiements d'abonnement du commerçant. Stripe ne traite pas les données
              des clients finaux du programme de fidélité. Stripe est localisé aux États-Unis —
              transfert encadré par SCC.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Intégrations caisse optionnelles (SumUp, Square, Zettle, Hiboutik)</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
              Si la boutique auprès de laquelle vous êtes inscrit utilise une intégration avec un
              système de caisse, des données de transaction peuvent être synchronisées. Ces intégrations
              sont activées à la discrétion du commerçant et soumises à leurs propres politiques de
              confidentialité.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Apple Wallet / Google Wallet (optionnel)</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
              Si vous ajoutez votre carte de fidélité à votre portefeuille numérique, les données
              affichées sur la carte (prénom, solde de points) sont transmises à Apple ou Google selon
              le service choisi. Ces plateformes appliquent leurs propres politiques de confidentialité.
            </p>
          </div>
        </div>
      </section>

      {/* 9. Cookies */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          9. Cookies
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          L'application Récurrence utilise uniquement des <strong>cookies techniques strictement
          nécessaires</strong> au bon fonctionnement du service :
        </p>
        <ul className="list-disc list-inside text-sm leading-relaxed mt-3 space-y-2" style={{ color: "#48484A" }}>
          <li>
            <code className="text-xs bg-gray-100 px-1 rounded">admin_session</code> — cookie de
            session d'authentification du commerçant (<strong>HttpOnly, Secure</strong>), durée 7
            jours. Non accessible au JavaScript.
          </li>
          <li>
            <code className="text-xs bg-gray-100 px-1 rounded">rcc_token</code> — token de fidélité
            client stocké dans le <strong>localStorage</strong> de votre navigateur (et non dans un
            cookie) pour la page de suivi de vos points. Il persiste jusqu'à la déconnexion ou la
            suppression de vos données.
          </li>
        </ul>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          Aucun cookie de tracking, de publicité ou d'analyse tiers n'est utilisé. Aucun bandeau
          de consentement cookies n'est requis pour ces éléments purement techniques.
        </p>
      </section>

      {/* 10. Autorité de contrôle */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          10. Autorité de contrôle
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Si vous estimez que le traitement de vos données constitue une violation du RGPD, vous
          avez le droit d'introduire une réclamation auprès de la CNIL :
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: "#48484A" }}>
          <strong>Commission Nationale de l'Informatique et des Libertés (CNIL)</strong>
          <br />
          3 Place de Fontenoy — TSA 80715 — 75334 Paris Cedex 07
          <br />
          <a href="https://www.cnil.fr" style={{ color: "#5865F2" }}>www.cnil.fr</a>
        </p>
      </section>

      {/* 11. Contact */}
      <section>
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          11. Contact
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Pour toute question ou pour exercer vos droits :{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: "#5865F2" }}>contact@hooklab.eu</a>
        </p>
      </section>

      {/* 12. Modifications */}
      <section className="mb-16">
        <h2 className="text-xl font-semibold mt-8 mb-3" style={{ color: "#1C1C1E" }}>
          12. Modifications
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>
          Hooklab se réserve le droit de modifier la présente politique à tout moment pour se
          conformer à toute évolution légale ou technique. La date de mise à jour figurant en haut
          de page sera actualisée à chaque modification substantielle.
        </p>
      </section>
    </main>
  );
}
