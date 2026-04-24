import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Conditions générales d'utilisation — Récurrence",
};

const ACCENT = "#5865F2";
const DARK = "#1C1C1E";
const MID = "#48484A";
const LIGHT = "#8E8E93";
const SECTION = "text-xl font-semibold mt-10 mb-3";
const H3 = "text-base font-semibold mt-6 mb-2";
const P = "text-sm leading-relaxed";
const UL = "list-disc list-inside text-sm leading-relaxed mt-3 space-y-2";

export default function CGU() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold mb-2" style={{ color: DARK }}>
        Conditions générales d'utilisation
      </h1>
      <p className="text-sm mb-2" style={{ color: LIGHT }}>
        Dernière mise à jour : 23 avril 2026
      </p>
      <p className="text-sm mb-8" style={{ color: LIGHT }}>
        Les présentes CGU intègrent l'accord de sous-traitance (Art. 28 RGPD) et l'accord de
        responsabilité conjointe (Art. 26 RGPD). Elles constituent le contrat complet entre Hooklab
        et le Commerçant. Le DPA détaillé est disponible à la page{" "}
        <a href="/dpa" style={{ color: ACCENT }}>
          /dpa
        </a>
        .
      </p>

      {/* ── 1. PARTIES ─────────────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          1. Parties et objet
        </h2>
        <p className={P} style={{ color: MID }}>
          <strong>Récurrence</strong> est une plateforme SaaS de fidélisation client éditée par{" "}
          <strong>Hooklab</strong>, société de droit français (ci-après « Hooklab »), accessible à
          l'adresse{" "}
          <a href="https://recurrence.hooklab.eu" style={{ color: ACCENT }}>
            recurrence.hooklab.eu
          </a>
          .
        </p>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Les présentes Conditions Générales d'Utilisation (ci-après « CGU ») régissent l'accès et
          l'utilisation de Récurrence par tout professionnel souscrivant au service (ci-après « le
          Commerçant »). Elles constituent un contrat opposable entre Hooklab et le Commerçant dès
          l'activation du compte.
        </p>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Les CGU intègrent les dispositions relatives à la protection des données personnelles
          conformément au Règlement (UE) 2016/679 du 27 avril 2016 (RGPD), à la loi Informatique
          et Libertés et à la directive ePrivacy. Elles valent à la fois contrat de sous-traitance
          au sens de l'article 28 RGPD et accord de responsabilité conjointe au sens de l'article
          26 RGPD pour les traitements décrits à la section 6.
        </p>
      </section>

      {/* ── 2. ACCÈS ────────────────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          2. Accès et inscription
        </h2>
        <p className={P} style={{ color: MID }}>
          L'accès à Récurrence est réservé aux professionnels (commerçants, exploitants de points
          de vente, prestataires de services). L'inscription implique la création d'un compte
          professionnel et la fourniture d'informations exactes, complètes et à jour.
        </p>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Chaque Commerçant est seul responsable de la confidentialité de ses identifiants et de
          toute activité réalisée depuis son compte. Il doit notifier Hooklab sans délai en cas de
          compromission suspectée.
        </p>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Hooklab se réserve le droit de refuser ou de suspendre tout accès en cas de violation des
          présentes CGU, d'usage frauduleux ou abusif, ou d'informations inexactes.
        </p>
      </section>

      {/* ── 3. SERVICE ──────────────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          3. Description du service
        </h2>
        <p className={P} style={{ color: MID }}>
          Récurrence met à disposition du Commerçant les fonctionnalités suivantes :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>Gestion d'un programme de fidélité client (points, paliers, récompenses)</li>
          <li>Collecte et gestion des données clients (email, téléphone, prénom, nom, animal)</li>
          <li>
            Envoi de campagnes de communication (email, SMS, notifications push) à destination des
            clients du Commerçant ayant consenti à les recevoir
          </li>
          <li>Automatisations marketing (anniversaire, réengagement, rappels, etc.)</li>
          <li>Intégrations avec des systèmes de caisse (SumUp, Square, Zettle, Hiboutik)</li>
          <li>Génération de cartes de fidélité numériques (Apple Wallet, Google Wallet)</li>
          <li>Tableau de bord analytique et rapports d'activité</li>
          <li>Système de parrainage client</li>
        </ul>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Hooklab se réserve le droit de faire évoluer les fonctionnalités du service, d'en ajouter
          ou d'en retirer, sous réserve d'information préalable du Commerçant en cas de modification
          substantielle.
        </p>
      </section>

      {/* ── 4. OBLIGATIONS DU COMMERÇANT ────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          4. Obligations du Commerçant
        </h2>

        <h3 className={H3} style={{ color: DARK }}>
          4.1 Conformité RGPD
        </h3>
        <p className={P} style={{ color: MID }}>
          Le Commerçant est responsable de traitement au sens du RGPD pour les données personnelles
          de ses clients. À ce titre, il s'engage à :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            <strong>Recueillir un consentement valide</strong> de chaque client avant de l'inscrire
            au programme de fidélité et avant tout envoi de communication marketing. Ce consentement
            doit être libre, spécifique, éclairé et univoque au sens de l'article 7 du RGPD.
          </li>
          <li>
            <strong>Informer ses clients</strong> de l'existence de Récurrence / Hooklab en tant
            que sous-traitant et, pour les campagnes marketing, en tant que responsable conjoint du
            traitement, en mentionnant ces qualités dans sa propre politique de confidentialité.
          </li>
          <li>
            Disposer d'une <strong>base légale identifiée</strong> pour chaque traitement opéré via
            la plateforme (consentement, intérêt légitime, exécution du contrat, etc.).
          </li>
          <li>
            Ne pas inscrire ni contacter des personnes <strong>n'ayant pas consenti</strong> à
            recevoir des communications commerciales.
          </li>
          <li>
            Respecter le droit d'opposition et les demandes de désinscription de ses clients et
            répercuter ces demandes dans la plateforme.
          </li>
          <li>
            Tenir à jour les informations relatives à ses clients et signaler toute inexactitude
            dont il aurait connaissance.
          </li>
        </ul>

        <h3 className={H3} style={{ color: DARK }}>
          4.2 Usage loyal de la plateforme
        </h3>
        <ul className={UL} style={{ color: MID }}>
          <li>N'utiliser Récurrence qu'à des fins légales et conformes à son activité déclarée.</li>
          <li>
            Ne pas tenter de compromettre la sécurité, l'intégrité ou la disponibilité de la
            plateforme ou des données d'autres Commerçants.
          </li>
          <li>
            Ne pas importer de données clients obtenues sans consentement valide ou issues de
            sources illicites.
          </li>
          <li>
            Signaler à Hooklab sans délai tout incident de sécurité ou toute violation de données
            dont il aurait connaissance.
          </li>
        </ul>
      </section>

      {/* ── 5. CADRE GÉNÉRAL DONNÉES ────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          5. Protection des données — cadre général
        </h2>
        <p className={P} style={{ color: MID }}>
          Dans le cadre de l'utilisation de Récurrence, Hooklab peut agir en deux qualités
          distinctes selon la nature du traitement :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            <strong>Sous-traitant (Art. 28 RGPD)</strong> pour le stockage, la gestion technique et
            la sécurité des données clients du Commerçant — voir section 6.
          </li>
          <li>
            <strong>Responsable conjoint (Art. 26 RGPD)</strong> conjointement avec le Commerçant
            pour la conception, le paramétrage et l'envoi des campagnes marketing — voir section 7.
          </li>
        </ul>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Le document détaillé régissant ces deux régimes (DPA — Data Processing Agreement) est
          accessible à l'adresse{" "}
          <a href="/dpa" style={{ color: ACCENT }}>
            recurrence.hooklab.eu/dpa
          </a>
          . En acceptant les présentes CGU, le Commerçant accepte également les dispositions du
          DPA.
        </p>
      </section>

      {/* ── 6. SOUS-TRAITANCE ART. 28 ───────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          6. Hooklab en qualité de sous-traitant (Art. 28 RGPD)
        </h2>
        <p className={P} style={{ color: MID }}>
          Pour les traitements suivants, Hooklab agit en qualité de{" "}
          <strong>sous-traitant</strong> et traite les données des clients du Commerçant
          exclusivement sur instruction de celui-ci :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>Stockage chiffré des données clients (nom, email, téléphone, animal)</li>
          <li>Gestion du programme de fidélité (points, paliers, récompenses, historique)</li>
          <li>Traitement des demandes d'exercice des droits (accès, suppression, portabilité)</li>
          <li>Export des données à la demande du Commerçant</li>
          <li>Exécution des suppressions et pseudonymisations demandées</li>
        </ul>

        <h3 className={H3} style={{ color: DARK }}>
          6.1 Engagements de Hooklab en tant que sous-traitant
        </h3>
        <ul className={UL} style={{ color: MID }}>
          <li>
            Traiter les données <strong>uniquement sur instruction documentée</strong> du Commerçant
            et ne pas les utiliser à des fins propres à Hooklab.
          </li>
          <li>
            Garantir que les personnes habilitées à traiter les données sont soumises à une
            obligation de confidentialité.
          </li>
          <li>
            Mettre en œuvre les <strong>mesures techniques et organisationnelles appropriées</strong>{" "}
            visées à l'article 32 du RGPD (chiffrement AES-256-GCM, accès restreint, journalisation,
            authentification forte).
          </li>
          <li>
            Ne pas recruter de sous-traitant ultérieur sans en informer le Commerçant, en lui
            donnant la possibilité de s'y opposer dans un délai raisonnable (30 jours).
          </li>
          <li>
            Assister le Commerçant pour répondre aux demandes d'exercice des droits dans les délais
            légaux (30 jours).
          </li>
          <li>
            Notifier le Commerçant de toute violation de données dans les{" "}
            <strong>48 heures</strong> suivant sa découverte.
          </li>
          <li>
            Restituer ou supprimer toutes les données personnelles à l'issue du contrat, au choix
            du Commerçant, dans un délai de 90 jours.
          </li>
          <li>
            Mettre à disposition du Commerçant toutes les informations nécessaires pour démontrer
            le respect des obligations et permettre des audits dans les conditions du DPA.
          </li>
        </ul>
      </section>

      {/* ── 7. RESPONSABILITÉ CONJOINTE ART. 26 ─────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          7. Responsabilité conjointe pour les campagnes marketing (Art. 26 RGPD)
        </h2>
        <p className={P} style={{ color: MID }}>
          Les campagnes de communication (emails marketing, SMS promotionnels, notifications push,
          automatisations de fidélisation) impliquent que{" "}
          <strong>Hooklab et le Commerçant déterminent conjointement les finalités et les moyens</strong>{" "}
          du traitement : Hooklab conçoit les règles d'automatisation, les modèles de segmentation
          et les canaux d'envoi ; le Commerçant active les campagnes, définit les contenus et
          sélectionne les audiences. À ce titre, ils sont{" "}
          <strong>responsables conjoints du traitement</strong> au sens de l'article 26 du RGPD.
        </p>

        <h3 className={H3} style={{ color: DARK }}>
          7.1 Répartition des responsabilités
        </h3>
        <div className="overflow-x-auto mt-3">
          <table className="text-sm w-full border-collapse">
            <thead>
              <tr style={{ background: "#F2F2F7" }}>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Obligation
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Hooklab
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Commerçant
                </th>
              </tr>
            </thead>
            <tbody style={{ color: MID }}>
              {[
                ["Recueillir le consentement marketing des clients", "✗", "✓"],
                ["Conserver la preuve du consentement", "✗", "✓"],
                ["Informer les clients de la responsabilité conjointe", "✗", "✓ (politique de confidentialité)"],
                ["Sécurité technique des données et des envois", "✓", "✗"],
                ["Fournir un mécanisme de désinscription fonctionnel", "✓", "✗"],
                ["Traiter techniquement les demandes de suppression", "✓", "✗"],
                ["Accuser réception des demandes clients", "✗", "✓"],
                ["Notifier la CNIL en cas de violation (Art. 33)", "Notifie le Commerçant sous 48h", "✓ sous 72h"],
                ["Tenir le registre des traitements (Art. 30)", "✓ son registre", "✓ son registre"],
              ].map(([obligation, hooklab, commercant], i) => (
                <tr
                  key={i}
                  style={{ borderTop: "1px solid #E5E5EA" }}
                >
                  <td className="px-3 py-2">{obligation}</td>
                  <td className="px-3 py-2">{hooklab}</td>
                  <td className="px-3 py-2">{commercant}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className={H3} style={{ color: DARK }}>
          7.2 Point de contact pour les personnes concernées
        </h3>
        <p className={P} style={{ color: MID }}>
          Les clients finaux (personnes concernées) peuvent exercer leurs droits RGPD auprès du
          Commerçant (premier point de contact) ou directement auprès de Hooklab à l'adresse{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: ACCENT }}>
            contact@hooklab.eu
          </a>
          . Quelle que soit la voie choisie par la personne concernée, les deux responsables
          conjoints se coordonneront pour y répondre dans le délai légal de 30 jours.
        </p>

        <h3 className={H3} style={{ color: DARK }}>
          7.3 Obligation d'information du Commerçant envers ses clients
        </h3>
        <p className={P} style={{ color: MID }}>
          Le Commerçant s'engage à mentionner dans sa propre politique de confidentialité (ou dans
          toute mention d'information remise à ses clients lors de l'inscription) :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            Que les données collectées sont hébergées et traitées par Hooklab en qualité de
            sous-traitant pour la gestion du programme de fidélité.
          </li>
          <li>
            Que les campagnes marketing sont conçues et envoyées conjointement par le Commerçant et
            Hooklab, qui agissent en qualité de responsables conjoints pour ce traitement.
          </li>
          <li>
            Les coordonnées de contact RGPD de Hooklab :{" "}
            <a href="mailto:contact@hooklab.eu" style={{ color: ACCENT }}>
              contact@hooklab.eu
            </a>
          </li>
        </ul>
      </section>

      {/* ── 8. SOUS-TRAITANTS ULTÉRIEURS ────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          8. Sous-traitants ultérieurs de Hooklab
        </h2>
        <p className={P} style={{ color: MID }}>
          Hooklab fait appel aux sous-traitants ultérieurs suivants, auxquels les données peuvent
          être transmises dans les limites strictement nécessaires à l'exécution du service :
        </p>
        <div className="overflow-x-auto mt-3">
          <table className="text-sm w-full border-collapse">
            <thead>
              <tr style={{ background: "#F2F2F7" }}>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Prestataire
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Rôle
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Données transmises
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Localisation
                </th>
              </tr>
            </thead>
            <tbody style={{ color: MID }}>
              {[
                ["OVH sp. z o.o.", "Hébergement serveur et stockage", "Toutes (chiffrées au repos)", "Pologne (UE)"],
                ["Resend Inc.", "Envoi d'emails transactionnels et marketing", "Prénom, email", "États-Unis (SCC)"],
                ["Brevo SAS", "Envoi de SMS transactionnels et marketing", "Numéro de téléphone (E.164)", "France (UE)"],
                ["Stripe Inc.", "Traitement des paiements d'abonnement", "Données de paiement Hooklab", "États-Unis (SCC)"],
              ].map(([name, role, data, location], i) => (
                <tr key={i} style={{ borderTop: "1px solid #E5E5EA" }}>
                  <td className="px-3 py-2 font-medium">{name}</td>
                  <td className="px-3 py-2">{role}</td>
                  <td className="px-3 py-2">{data}</td>
                  <td className="px-3 py-2">{location}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          <strong>Intégrations tierces optionnelles :</strong> Si le Commerçant active une
          intégration de caisse (SumUp, Square, Zettle, Hiboutik) ou une intégration de
          porte-monnaie numérique (Apple Wallet, Google Wallet), des données de transaction ou
          d'identification peuvent transiter vers ces plateformes. Ces intégrations sont activées
          sur instruction exclusive du Commerçant et relèvent de sa propre relation contractuelle
          avec ces tiers.
        </p>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Hooklab informera le Commerçant de tout changement affectant la liste des sous-traitants
          ultérieurs avec un préavis de 30 jours, délai pendant lequel le Commerçant peut s'opposer
          à ce changement. En cas d'opposition non résolue, le Commerçant peut résilier le contrat
          sans pénalité.
        </p>
      </section>

      {/* ── 9. TRANSFERTS HORS UE ───────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          9. Transferts hors Union européenne
        </h2>
        <p className={P} style={{ color: MID }}>
          Hooklab héberge l'ensemble de ses données sur des serveurs situés dans l'Union européenne
          (OVH, Pologne). Deux prestataires sont localisés aux États-Unis (Resend et Stripe) ;
          leurs transferts de données sont encadrés par des{" "}
          <strong>clauses contractuelles types (SCC)</strong> adoptées par la Commission européenne,
          conformément à l'article 46 §2 c) du RGPD. Les DPA respectifs de ces prestataires sont
          consultables sur leurs sites officiels.
        </p>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Hooklab ne procède à aucun autre transfert de données personnelles en dehors de l'Espace
          économique européen sans garantie appropriée.
        </p>
      </section>

      {/* ── 10. SÉCURITÉ ────────────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          10. Sécurité des données
        </h2>
        <p className={P} style={{ color: MID }}>
          Hooklab met en œuvre les mesures techniques et organisationnelles suivantes pour assurer
          la sécurité des données personnelles traitées via Récurrence :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            <strong>Chiffrement au repos</strong> : toutes les données personnelles identifiantes
            (nom, email, téléphone) sont chiffrées avec AES-256-GCM, clé dérivée par boutique.
          </li>
          <li>
            <strong>Chiffrement en transit</strong> : toutes les communications sont protégées par
            TLS 1.2 minimum.
          </li>
          <li>
            <strong>Isolation multi-tenant</strong> : chaque boutique dispose d'une base de données
            isolée, sans accès croisé possible.
          </li>
          <li>
            <strong>Authentification forte</strong> : double facteur (TOTP) obligatoire pour les
            accès superadmin, disponible pour les admins boutique.
          </li>
          <li>
            <strong>Gestion des mots de passe</strong> : hachage PBKDF2-SHA256 avec sel aléatoire
            (310 000 itérations).
          </li>
          <li>
            <strong>Sessions révocables</strong> : toutes les sessions administrateur sont
            révocables côté serveur.
          </li>
          <li>
            <strong>Journalisation des actions sensibles</strong> avec purge automatique après 12
            mois.
          </li>
          <li>
            <strong>En-têtes de sécurité HTTP</strong> : CSP, X-Frame-Options, HSTS, etc.
          </li>
        </ul>
      </section>

      {/* ── 11. DROITS DES PERSONNES ────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          11. Droits des personnes concernées
        </h2>
        <p className={P} style={{ color: MID }}>
          Les clients finaux du Commerçant (personnes concernées) bénéficient des droits suivants,
          accessibles sans frais :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            <strong>Droit d'accès et de portabilité</strong> : les données peuvent être exportées
            au format JSON via le tableau de bord du Commerçant ou sur demande directe à Hooklab.
          </li>
          <li>
            <strong>Droit de rectification</strong> : le Commerçant peut modifier les données via
            son interface.
          </li>
          <li>
            <strong>Droit à l'effacement</strong> : suppression définitive ou pseudonymisation
            disponibles via le tableau de bord ou via le lien de désinscription présent dans chaque
            email.
          </li>
          <li>
            <strong>Droit d'opposition et de désinscription</strong> : chaque email contient un
            lien de désinscription fonctionnel. La désinscription SMS est traitée sur demande.
          </li>
          <li>
            <strong>Droit de limitation du traitement</strong> : sur demande auprès du Commerçant
            ou de Hooklab.
          </li>
        </ul>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Les demandes peuvent être adressées au Commerçant (premier point de contact) ou
          directement à Hooklab à{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: ACCENT }}>
            contact@hooklab.eu
          </a>
          . Hooklab s'engage à traiter les demandes dans un délai de 30 jours à compter de leur
          réception, conformément à l'article 12 du RGPD.
        </p>
      </section>

      {/* ── 12. CONSERVATION ────────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          12. Conservation et suppression des données
        </h2>
        <p className={P} style={{ color: MID }}>
          Les durées de conservation appliquées par Hooklab sont les suivantes :
        </p>
        <div className="overflow-x-auto mt-3">
          <table className="text-sm w-full border-collapse">
            <thead>
              <tr style={{ background: "#F2F2F7" }}>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Catégorie de données
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Durée de conservation
                </th>
              </tr>
            </thead>
            <tbody style={{ color: MID }}>
              {[
                ["Données clients actifs", "Durée du contrat avec le Commerçant + 90 jours après résiliation"],
                ["Logs SMS", "90 jours"],
                ["Logs d'audit des actions sensibles", "12 mois"],
                ["Historiques d'envoi de campagnes", "24 mois"],
                ["Photos de session (grooming)", "2 ans après la prestation"],
                ["Demandes de suppression traitées", "3 ans (obligation légale de traçabilité)"],
                ["Données après demande d'effacement", "Suppression définitive ou pseudonymisation sous 30 jours"],
              ].map(([category, duration], i) => (
                <tr key={i} style={{ borderTop: "1px solid #E5E5EA" }}>
                  <td className="px-3 py-2">{category}</td>
                  <td className="px-3 py-2">{duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── 13. VIOLATIONS ──────────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          13. Violations de données personnelles
        </h2>
        <p className={P} style={{ color: MID }}>
          En cas de violation de données personnelles (accès non autorisé, perte, destruction,
          divulgation), Hooklab s'engage à :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            Notifier le Commerçant concerné dans les <strong>48 heures</strong> suivant la
            découverte de la violation, avec les informations disponibles à ce stade.
          </li>
          <li>
            Fournir les informations complémentaires au fur et à mesure de l'investigation.
          </li>
          <li>
            Assister le Commerçant pour la notification à la CNIL (délai légal : 72 heures à
            compter de la prise de connaissance par le responsable de traitement).
          </li>
        </ul>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Le Commerçant est seul responsable de la notification à la CNIL en sa qualité de
          responsable de traitement, ainsi que de l'information des personnes concernées si la
          violation est susceptible d'engendrer un risque élevé pour leurs droits et libertés.
        </p>
      </section>

      {/* ── 14. TARIFS ──────────────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          14. Abonnement et tarifs
        </h2>
        <p className={P} style={{ color: MID }}>
          Les conditions tarifaires applicables sont celles communiquées au Commerçant lors de son
          inscription et disponibles sur demande à{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: ACCENT }}>
            contact@hooklab.eu
          </a>
          . Hooklab se réserve le droit de faire évoluer ses tarifs sous réserve d'un préavis de
          30 jours communiqué par email. Le Commerçant qui refuserait les nouveaux tarifs peut
          résilier son contrat sans pénalité avant leur entrée en vigueur.
        </p>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Les paiements sont traités par Stripe Inc. Hooklab ne stocke aucune donnée de carte
          bancaire sur ses propres serveurs.
        </p>
      </section>

      {/* ── 15. PROPRIÉTÉ INTELLECTUELLE ────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          15. Propriété intellectuelle
        </h2>
        <p className={P} style={{ color: MID }}>
          L'ensemble des éléments constitutifs de la plateforme Récurrence (code source, design,
          interface, marques, logos, bases de données structurelles) est la propriété exclusive de
          Hooklab et protégé par les lois relatives à la propriété intellectuelle. Toute
          reproduction, adaptation ou exploitation non autorisée est strictement interdite.
        </p>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Les données clients appartiennent au Commerçant. Hooklab ne revendique aucun droit sur
          ces données au-delà de ce qui est strictement nécessaire à l'exécution du service.
        </p>
      </section>

      {/* ── 16. DISPONIBILITÉ ───────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          16. Disponibilité du service
        </h2>
        <p className={P} style={{ color: MID }}>
          Hooklab s'engage à maintenir Récurrence disponible et à mettre en œuvre les mesures
          techniques nécessaires à la continuité du service. Hooklab ne garantit pas une
          disponibilité de 100 % et ne saurait être tenu responsable des interruptions résultant
          de maintenances planifiées, de défaillances d'infrastructure tierce ou d'événements de
          force majeure. Les maintenances planifiées feront l'objet d'une information préalable.
        </p>
      </section>

      {/* ── 17. RESPONSABILITÉ ──────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          17. Limitation de responsabilité
        </h2>
        <p className={P} style={{ color: MID }}>
          Hooklab est responsable de la bonne exécution de ses obligations techniques. En revanche,
          Hooklab ne peut être tenu responsable :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            Du non-respect par le Commerçant de ses propres obligations RGPD, notamment du défaut
            de recueil du consentement de ses clients.
          </li>
          <li>
            Des communications envoyées par le Commerçant à des destinataires n'ayant pas consenti.
          </li>
          <li>Des informations erronées ou inexactes renseignées par le Commerçant.</li>
          <li>Des dommages indirects, pertes de chiffre d'affaires ou d'opportunités.</li>
          <li>
            Des défaillances imputables aux intégrations tierces optionnelles activées par le
            Commerçant (SumUp, Square, Zettle, Hiboutik, Apple Wallet, Google Wallet).
          </li>
        </ul>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          La responsabilité de Hooklab, si elle venait à être engagée, est expressément limitée aux
          dommages directs et au montant des sommes effectivement versées par le Commerçant à
          Hooklab au cours des douze mois précédant le fait générateur.
        </p>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Dans le cadre de la responsabilité conjointe (Art. 26), le Commerçant et Hooklab
          répondent solidairement des dommages causés aux personnes concernées. Chaque partie
          dispose d'un recours contre l'autre à hauteur de sa part de responsabilité telle que
          définie à la section 7.
        </p>
      </section>

      {/* ── 18. RÉSILIATION ─────────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          18. Résiliation et portabilité des données
        </h2>
        <p className={P} style={{ color: MID }}>
          Le Commerçant peut résilier son abonnement à tout moment depuis les paramètres de son
          compte ou par email à{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: ACCENT }}>
            contact@hooklab.eu
          </a>
          .
        </p>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          À la résiliation, le Commerçant peut demander :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            Un <strong>export complet de ses données</strong> au format CSV/JSON, disponible dans
            les 30 jours suivant la demande.
          </li>
          <li>
            La <strong>suppression définitive</strong> de toutes ses données et de celles de ses
            clients dans un délai de 90 jours.
          </li>
        </ul>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Hooklab se réserve le droit de suspendre ou résilier unilatéralement l'accès d'un
          Commerçant en cas de violation grave des CGU, avec notification préalable sauf urgence
          caractérisée.
        </p>
      </section>

      {/* ── 19. MODIFICATIONS ───────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          19. Modifications des CGU
        </h2>
        <p className={P} style={{ color: MID }}>
          Hooklab se réserve le droit de modifier les présentes CGU à tout moment. Toute
          modification substantielle (notamment les dispositions relatives à la protection des
          données, aux tarifs ou à la responsabilité) sera notifiée par email avec un préavis
          minimum de 30 jours. La poursuite de l'utilisation de la plateforme après ce délai vaut
          acceptation des nouvelles CGU. En cas de désaccord, le Commerçant peut résilier son
          contrat sans pénalité.
        </p>
      </section>

      {/* ── 20. DROIT APPLICABLE ────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          20. Droit applicable et juridiction compétente
        </h2>
        <p className={P} style={{ color: MID }}>
          Les présentes CGU sont régies par le <strong>droit français</strong>. En cas de litige,
          les parties s'engagent à rechercher une solution amiable dans un délai de 30 jours à
          compter de la notification du différend. À défaut, les tribunaux compétents de{" "}
          <strong>Paris</strong> seront seuls compétents.
        </p>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Pour les litiges relatifs à la protection des données personnelles, la personne concernée
          peut également saisir la <strong>CNIL</strong> (Commission Nationale de l'Informatique et
          des Libertés — cnil.fr) ou toute autorité de contrôle compétente dans son État membre.
        </p>
      </section>

      {/* ── 21. CONTACT ─────────────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          21. Contact
        </h2>
        <p className={P} style={{ color: MID }}>
          Pour toute question relative aux présentes CGU :{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: ACCENT }}>
            contact@hooklab.eu
          </a>
        </p>
        <p className={P} style={{ color: MID, marginTop: 4 }}>
          Pour toute question relative à la protection des données personnelles :{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: ACCENT }}>
            contact@hooklab.eu
          </a>
        </p>
        <p className={P} style={{ color: MID, marginTop: 4 }}>
          Site principal :{" "}
          <a href="https://hooklab.eu" style={{ color: ACCENT }}>
            hooklab.eu
          </a>
        </p>
      </section>
    </main>
  );
}
