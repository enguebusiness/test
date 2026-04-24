import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Accord de traitement des données (DPA) — Récurrence",
};

const ACCENT = "#5865F2";
const DARK = "#1C1C1E";
const MID = "#48484A";
const LIGHT = "#8E8E93";
const SECTION = "text-xl font-semibold mt-10 mb-3";
const H3 = "text-base font-semibold mt-6 mb-2";
const P = "text-sm leading-relaxed";
const UL = "list-disc list-inside text-sm leading-relaxed mt-3 space-y-2";

export default function DPA() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold mb-2" style={{ color: DARK }}>
        Accord de traitement des données (DPA)
      </h1>
      <p className="text-sm mb-1" style={{ color: LIGHT }}>
        Data Processing Agreement — conforme RGPD (UE) 2016/679
      </p>
      <p className="text-sm mb-8" style={{ color: LIGHT }}>
        Dernière mise à jour : 23 avril 2026
      </p>

      {/* ── PRÉAMBULE ────────────────────────────────────────────────────── */}
      <section
        className="rounded-lg p-4 mb-6"
        style={{ background: "#F2F2F7", border: "1px solid #E5E5EA" }}
      >
        <p className="text-sm leading-relaxed font-medium" style={{ color: DARK }}>
          Le présent Accord de traitement des données (ci-après « DPA ») est conclu entre Hooklab
          (éditeur de Récurrence) et tout Commerçant ayant accepté les Conditions Générales
          d'Utilisation (CGU) de la plateforme. Il complète et précise les dispositions des CGU
          relatives à la protection des données personnelles.
        </p>
        <p className="text-sm leading-relaxed mt-3" style={{ color: MID }}>
          Ce document constitue à la fois :<br />
          <strong>(I)</strong> un contrat de sous-traitance au sens de l'article 28 du RGPD pour
          le stockage et la gestion des données clients ;<br />
          <strong>(II)</strong> un accord de responsabilité conjointe au sens de l'article 26 du
          RGPD pour la conception et l'envoi des campagnes marketing.
        </p>
      </section>

      {/* ── ART. 1 — PARTIES ─────────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          Article 1 — Parties
        </h2>
        <p className={P} style={{ color: MID }}>
          <strong>Le Sous-traitant / Responsable conjoint :</strong> Hooklab, société éditrice de
          la plateforme Récurrence, joignable à{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: ACCENT }}>
            contact@hooklab.eu
          </a>
          .
        </p>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          <strong>Le Responsable de traitement / Responsable conjoint :</strong> le Commerçant
          ayant accepté les CGU de Récurrence, tel qu'identifié lors de son inscription.
        </p>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          Ci-après ensemble désignés « les Parties ».
        </p>
      </section>

      {/* ── ART. 2 — DÉFINITIONS ─────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          Article 2 — Définitions
        </h2>
        <ul className={UL} style={{ color: MID }}>
          <li>
            <strong>« Données personnelles »</strong> : toute information permettant d'identifier
            directement ou indirectement une personne physique (Art. 4 §1 RGPD).
          </li>
          <li>
            <strong>« Traitement »</strong> : toute opération effectuée sur des données personnelles
            (collecte, stockage, modification, consultation, transmission, suppression).
          </li>
          <li>
            <strong>« Responsable de traitement »</strong> : le Commerçant, qui détermine les
            finalités et les moyens du traitement de ses données clients.
          </li>
          <li>
            <strong>« Sous-traitant »</strong> : Hooklab, traitant les données pour le compte du
            Commerçant dans le cadre des traitements listés à l'article 3, Section I.
          </li>
          <li>
            <strong>« Responsables conjoints »</strong> : Hooklab et le Commerçant, déterminant
            conjointement les finalités et les moyens des traitements listés à l'article 3,
            Section II.
          </li>
          <li>
            <strong>« Personnes concernées »</strong> : les clients finaux du Commerçant dont les
            données sont traitées via Récurrence.
          </li>
          <li>
            <strong>« Violation de données »</strong> : toute violation de la sécurité entraînant
            la destruction, la perte, l'altération, la divulgation non autorisée ou l'accès non
            autorisé à des données personnelles (Art. 4 §12 RGPD).
          </li>
          <li>
            <strong>« SCC »</strong> : Clauses Contractuelles Types adoptées par la Commission
            européenne pour encadrer les transferts de données hors UE.
          </li>
        </ul>
      </section>

      {/* ── ART. 3 — NATURE DES TRAITEMENTS ─────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          Article 3 — Nature, finalité et base légale des traitements
        </h2>

        <h3 className={H3} style={{ color: DARK }}>
          Section I — Traitements en sous-traitance (Art. 28)
        </h3>
        <div className="overflow-x-auto mt-3">
          <table className="text-sm w-full border-collapse">
            <thead>
              <tr style={{ background: "#F2F2F7" }}>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Traitement
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Données concernées
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Base légale (Commerçant)
                </th>
              </tr>
            </thead>
            <tbody style={{ color: MID }}>
              {[
                [
                  "Stockage des données clients",
                  "Nom, prénom, email, téléphone, date de naissance (MM-JJ), données de l'animal",
                  "Consentement (Art. 6 §1 a) ou intérêt légitime",
                ],
                [
                  "Gestion du programme de fidélité",
                  "Historique des visites, points, paliers, récompenses",
                  "Exécution du contrat de fidélité (Art. 6 §1 b)",
                ],
                [
                  "Traitement des droits RGPD",
                  "Toutes données du client concerné",
                  "Obligation légale (Art. 6 §1 c)",
                ],
                [
                  "Export et portabilité des données",
                  "Toutes données du client concerné",
                  "Obligation légale (Art. 6 §1 c)",
                ],
                [
                  "Suppression et pseudonymisation",
                  "Toutes données du client concerné",
                  "Obligation légale (Art. 6 §1 c)",
                ],
                [
                  "Intégration caisse optionnelle (SumUp, Square, Zettle, Hiboutik)",
                  "Données de transaction POS",
                  "Exécution du contrat (Art. 6 §1 b) — sur activation Commerçant",
                ],
              ].map(([traitement, donnees, base], i) => (
                <tr key={i} style={{ borderTop: "1px solid #E5E5EA" }}>
                  <td className="px-3 py-2">{traitement}</td>
                  <td className="px-3 py-2">{donnees}</td>
                  <td className="px-3 py-2">{base}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className={H3} style={{ color: DARK }}>
          Section II — Traitements en responsabilité conjointe (Art. 26)
        </h3>
        <p className={P} style={{ color: MID }}>
          Les traitements suivants sont réalisés conjointement par Hooklab et le Commerçant, qui
          déterminent ensemble leurs finalités et leurs moyens. La base légale applicable est le{" "}
          <strong>consentement</strong> recueilli par le Commerçant auprès de ses clients
          (Art. 6 §1 a du RGPD), dont le Commerçant est seul responsable de la validité.
        </p>
        <div className="overflow-x-auto mt-3">
          <table className="text-sm w-full border-collapse">
            <thead>
              <tr style={{ background: "#F2F2F7" }}>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Traitement
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Données concernées
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Qui décide quoi
                </th>
              </tr>
            </thead>
            <tbody style={{ color: MID }}>
              {[
                [
                  "Campagnes email marketing",
                  "Email, prénom",
                  "Hooklab : règles d'automatisation, modèles, infrastructure d'envoi. Commerçant : activation, contenu, audience.",
                ],
                [
                  "Campagnes SMS marketing",
                  "Numéro de téléphone",
                  "Hooklab : infrastructure d'envoi, règles. Commerçant : activation, contenu, audience.",
                ],
                [
                  "Notifications push",
                  "Token de push (lié au client)",
                  "Hooklab : infrastructure. Commerçant : activation et contenu.",
                ],
                [
                  "Automatisations de fidélisation (anniversaire, réengagement, rappels, etc.)",
                  "Email, prénom, données de fidélité",
                  "Hooklab : conception des règles d'automatisation. Commerçant : activation par fonctionnalité.",
                ],
                [
                  "Scoring et segmentation client",
                  "Historique d'engagement, canal préféré",
                  "Hooklab : algorithmes. Commerçant : utilisation des segments pour cibler les campagnes.",
                ],
              ].map(([traitement, donnees, qui], i) => (
                <tr key={i} style={{ borderTop: "1px solid #E5E5EA" }}>
                  <td className="px-3 py-2">{traitement}</td>
                  <td className="px-3 py-2">{donnees}</td>
                  <td className="px-3 py-2">{qui}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── ART. 4 — SOUS-TRAITANCE ART. 28 ─────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          Article 4 — Obligations de Hooklab en qualité de sous-traitant (Art. 28)
        </h2>

        <h3 className={H3} style={{ color: DARK }}>
          4.1 Instructions documentées
        </h3>
        <p className={P} style={{ color: MID }}>
          Hooklab traite les données personnelles des clients du Commerçant uniquement sur
          instruction documentée de ce dernier, telle qu'exprimée via l'utilisation de la
          plateforme (activation de fonctionnalités, actions manuelles, paramétrages). Hooklab
          informe immédiatement le Commerçant si une instruction lui paraît contraire au RGPD ou à
          toute autre disposition légale applicable.
        </p>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          Hooklab ne traite pas les données des clients du Commerçant à ses propres fins commerciales
          (publicité, revente, profilage croisé entre boutiques). Les données de chaque boutique
          sont isolées dans une base de données distincte et ne sont pas agrégées avec celles
          d'autres boutiques.
        </p>

        <h3 className={H3} style={{ color: DARK }}>
          4.2 Confidentialité du personnel
        </h3>
        <p className={P} style={{ color: MID }}>
          Hooklab s'assure que les personnes autorisées à traiter les données personnelles des
          clients du Commerçant sont soumises à une obligation de confidentialité appropriée et ont
          reçu une formation adéquate sur les exigences de protection des données.
        </p>

        <h3 className={H3} style={{ color: DARK }}>
          4.3 Mesures de sécurité (Art. 32 RGPD)
        </h3>
        <p className={P} style={{ color: MID }}>
          Hooklab met en œuvre les mesures techniques et organisationnelles suivantes :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            <strong>Chiffrement au repos</strong> : chiffrement AES-256-GCM de toutes les données
            personnelles identifiantes (nom, prénom, email, téléphone), avec clé dérivée par
            boutique via HMAC-SHA256.
          </li>
          <li>
            <strong>Chiffrement en transit</strong> : TLS 1.2 minimum sur tous les échanges.
          </li>
          <li>
            <strong>Isolation multi-tenant</strong> : une base de données SQLite par boutique,
            sans accès croisé entre boutiques.
          </li>
          <li>
            <strong>Clé maîtresse</strong> : stockée dans un fichier système séparé du processus
            applicatif, non exposée dans les variables d'environnement.
          </li>
          <li>
            <strong>Authentification forte</strong> : 2FA TOTP obligatoire pour le superadmin,
            disponible pour les admins boutique. Hachage des mots de passe par PBKDF2-SHA256
            (310 000 itérations, sel aléatoire).
          </li>
          <li>
            <strong>Sessions révocables</strong> : toutes les sessions administrateur sont
            invalidables côté serveur. Durée de session : 7 jours avec renouvellement implicite.
          </li>
          <li>
            <strong>Journalisation</strong> : audit log des actions sensibles (création, suppression,
            modification), pseudonymisé, conservé 12 mois.
          </li>
          <li>
            <strong>Limitation du taux de requêtes</strong> : protection contre les attaques par
            force brute sur les endpoints sensibles.
          </li>
          <li>
            <strong>En-têtes de sécurité HTTP</strong> : Content-Security-Policy, HSTS,
            X-Frame-Options, Referrer-Policy, Permissions-Policy.
          </li>
          <li>
            <strong>Suppression sécurisée</strong> : option <code>secure_delete = ON</code> sur
            SQLite, effacement zéro des pages supprimées.
          </li>
        </ul>

        <h3 className={H3} style={{ color: DARK }}>
          4.4 Sous-traitants ultérieurs
        </h3>
        <p className={P} style={{ color: MID }}>
          Hooklab fait appel aux sous-traitants ultérieurs suivants. Le Commerçant donne son
          autorisation générale à leur recours en acceptant le présent DPA. Hooklab informera le
          Commerçant de tout ajout ou remplacement avec un préavis de 30 jours.
        </p>
        <div className="overflow-x-auto mt-3">
          <table className="text-sm w-full border-collapse">
            <thead>
              <tr style={{ background: "#F2F2F7" }}>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Sous-traitant
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Pays
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Rôle
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Données transmises
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Garantie transfert
                </th>
              </tr>
            </thead>
            <tbody style={{ color: MID }}>
              {[
                ["OVH sp. z o.o.", "Pologne (UE)", "Hébergement serveur, stockage fichiers", "Toutes (chiffrées au repos)", "UE — pas de transfert"],
                ["Resend Inc.", "États-Unis", "Envoi emails transactionnels et marketing", "Prénom, email", "SCC (Art. 46 §2 c)"],
                ["Brevo SAS", "France (UE)", "Envoi SMS", "Numéro de téléphone (E.164)", "UE — pas de transfert"],
                ["Stripe Inc.", "États-Unis", "Paiement abonnement Hooklab", "Données paiement Hooklab uniquement", "SCC (Art. 46 §2 c)"],
              ].map(([name, pays, role, data, garantie], i) => (
                <tr key={i} style={{ borderTop: "1px solid #E5E5EA" }}>
                  <td className="px-3 py-2 font-medium">{name}</td>
                  <td className="px-3 py-2">{pays}</td>
                  <td className="px-3 py-2">{role}</td>
                  <td className="px-3 py-2">{data}</td>
                  <td className="px-3 py-2">{garantie}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Hooklab s'assure que chaque sous-traitant ultérieur est soumis aux mêmes obligations de
          protection des données que celles du présent DPA, par voie contractuelle.
        </p>

        <h3 className={H3} style={{ color: DARK }}>
          4.5 Assistance au Commerçant
        </h3>
        <p className={P} style={{ color: MID }}>
          Hooklab assiste le Commerçant, par des mesures techniques et organisationnelles
          appropriées, pour répondre aux demandes d'exercice des droits des personnes concernées
          (accès, rectification, effacement, portabilité, opposition, limitation). Cette assistance
          inclut :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            Un tableau de bord permettant au Commerçant de consulter, modifier, exporter et
            supprimer les données de ses clients.
          </li>
          <li>
            Un mécanisme d'export RGPD au format JSON couvrant l'ensemble des données d'un client.
          </li>
          <li>
            Des fonctions de suppression définitive (hard delete) et de pseudonymisation conformes
            au RGPD.
          </li>
          <li>
            Un lien de désinscription et de demande d'effacement accessible sans authentification,
            inclus dans chaque email envoyé.
          </li>
        </ul>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          Hooklab assiste également le Commerçant pour garantir le respect des obligations relatives
          à la sécurité des données (Art. 32), aux analyses d'impact (Art. 35) et à la consultation
          préalable (Art. 36), si nécessaire, sur demande et dans des conditions tarifaires à
          convenir.
        </p>

        <h3 className={H3} style={{ color: DARK }}>
          4.6 Audit et documentation
        </h3>
        <p className={P} style={{ color: MID }}>
          Hooklab met à disposition du Commerçant toutes les informations nécessaires pour
          démontrer le respect de ses obligations en tant que sous-traitant, notamment :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>Le présent DPA, consultable à tout moment à l'adresse /dpa.</li>
          <li>
            La liste actualisée des sous-traitants ultérieurs, modifiable avec préavis de 30 jours.
          </li>
          <li>
            Sur demande écrite à{" "}
            <a href="mailto:contact@hooklab.eu" style={{ color: ACCENT }}>
              contact@hooklab.eu
            </a>{" "}
            : les grandes lignes des mesures de sécurité mises en œuvre.
          </li>
        </ul>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          Le Commerçant peut demander un audit ou une inspection, à sa charge, sous réserve d'un
          préavis de 30 jours et dans le respect de la confidentialité des données des autres
          boutiques. Les audits seront réalisés via questionnaire ou documentation, sauf
          circonstances exceptionnelles justifiant un audit sur site.
        </p>

        <h3 className={H3} style={{ color: DARK }}>
          4.7 Sort des données à la fin du contrat
        </h3>
        <p className={P} style={{ color: MID }}>
          À la résiliation du contrat, Hooklab s'engage à, au choix du Commerçant exprimé par écrit
          dans un délai de 30 jours suivant la résiliation :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            <strong>Restituer</strong> l'intégralité des données personnelles au Commerçant au
            format CSV/JSON, dans un délai de 30 jours.
          </li>
          <li>
            <strong>Supprimer</strong> toutes les données personnelles des serveurs de Hooklab,
            dans un délai de 90 jours, et en attester par écrit.
          </li>
        </ul>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          À défaut de choix exprimé dans le délai de 30 jours, Hooklab procède à la suppression
          des données dans un délai de 90 jours suivant la résiliation. Certaines données peuvent
          être conservées au-delà si une obligation légale l'impose, pour la durée strictement
          nécessaire.
        </p>
      </section>

      {/* ── ART. 5 — RESPONSABILITÉ CONJOINTE ART. 26 ───────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          Article 5 — Accord de responsabilité conjointe pour les campagnes marketing (Art. 26)
        </h2>

        <h3 className={H3} style={{ color: DARK }}>
          5.1 Qualification et fondement
        </h3>
        <p className={P} style={{ color: MID }}>
          Pour les traitements listés à l'article 3, Section II, Hooklab et le Commerçant sont
          responsables conjoints au sens de l'article 26 du RGPD, car ils déterminent conjointement
          les finalités (fidélisation et communication marketing) et les moyens (règles
          d'automatisation, canaux, segmentation, infrastructure d'envoi) de ces traitements.
        </p>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          Le présent article constitue l'arrangement requis par l'article 26 §1 du RGPD, précisant
          les responsabilités respectives de chaque responsable conjoint.
        </p>

        <h3 className={H3} style={{ color: DARK }}>
          5.2 Répartition détaillée des obligations
        </h3>
        <div className="overflow-x-auto mt-3">
          <table className="text-sm w-full border-collapse">
            <thead>
              <tr style={{ background: "#F2F2F7" }}>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Obligation RGPD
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
                ["Recueillir le consentement marketing (email, SMS)", "✗", "✓ — en boutique, lors de l'inscription"],
                ["Conserver la preuve du consentement (date, support)", "Enregistre opt_in_at en base", "✓ — responsable de la preuve d'information préalable"],
                ["Informer les personnes de la responsabilité conjointe", "✗", "✓ — dans sa politique de confidentialité"],
                ["Fournir un mécanisme de désinscription email fonctionnel", "✓ — lien signé HMAC dans chaque email", "✗"],
                ["Fournir un mécanisme de désinscription SMS", "✓ — procédure sur demande", "✓ — informer les clients de la procédure"],
                ["Traiter techniquement les demandes d'effacement", "✓ — suppression ou pseudonymisation", "✗"],
                ["Accuser réception des demandes RGPD clients", "Peut être premier contact (contact@hooklab.eu)", "✓ — premier point de contact"],
                ["Répondre aux demandes dans les 30 jours", "✓ — sur le plan technique", "✓ — sur le plan relationnel"],
                ["Notifier une violation (Art. 33)", "✓ — notifie le Commerçant sous 48h", "✓ — notifie la CNIL sous 72h si risque"],
                ["Informer les personnes concernées (Art. 34)", "Assiste si nécessaire", "✓ — responsable de la communication aux clients"],
                ["Tenir le registre des traitements (Art. 30 §2)", "✓ — son propre registre (sous-traitant + responsable conjoint)", "✓ — son propre registre (responsable de traitement)"],
                ["Désigner un DPO si applicable", "✓ si seuil atteint", "✓ si seuil atteint"],
              ].map(([obligation, hooklab, commercant], i) => (
                <tr key={i} style={{ borderTop: "1px solid #E5E5EA" }}>
                  <td className="px-3 py-2">{obligation}</td>
                  <td className="px-3 py-2">{hooklab}</td>
                  <td className="px-3 py-2">{commercant}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className={H3} style={{ color: DARK }}>
          5.3 Point de contact unique pour les personnes concernées
        </h3>
        <p className={P} style={{ color: MID }}>
          Conformément à l'article 26 §2 du RGPD, les personnes concernées (clients finaux) peuvent
          exercer leurs droits indifféremment auprès du Commerçant ou auprès de Hooklab à
          l'adresse{" "}
          <a href="mailto:contact@hooklab.eu" style={{ color: ACCENT }}>
            contact@hooklab.eu
          </a>
          . Quelle que soit la voie choisie, les deux responsables conjoints se coordonneront dans
          un délai interne de 5 jours ouvrés pour traiter la demande dans le délai légal de 30
          jours.
        </p>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          Le fait qu'une personne s'adresse à Hooklab ne libère pas le Commerçant de sa
          responsabilité conjointe, et réciproquement.
        </p>

        <h3 className={H3} style={{ color: DARK }}>
          5.4 Obligation d'information du Commerçant envers ses clients
        </h3>
        <p className={P} style={{ color: MID }}>
          Le Commerçant s'engage, dans sa propre politique de confidentialité ou dans toute mention
          d'information remise lors de l'inscription de ses clients, à indiquer :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            Que les données collectées sont hébergées par <strong>Hooklab</strong> (éditeur de
            Récurrence, <a href="https://hooklab.eu" style={{ color: ACCENT }}>hooklab.eu</a>) en
            qualité de sous-traitant.
          </li>
          <li>
            Que les campagnes de communication marketing sont conçues et envoyées conjointement
            par le Commerçant et Hooklab, qui agissent en qualité de responsables conjoints pour
            ce traitement.
          </li>
          <li>
            Que les personnes concernées peuvent exercer leurs droits auprès du Commerçant ou
            directement auprès de Hooklab à{" "}
            <a href="mailto:contact@hooklab.eu" style={{ color: ACCENT }}>
              contact@hooklab.eu
            </a>
            .
          </li>
        </ul>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          Le Commerçant assume seul la responsabilité de cette information préalable. Hooklab met à
          disposition une mention type sur simple demande.
        </p>

        <h3 className={H3} style={{ color: DARK }}>
          5.5 Responsabilité solidaire et recours entre responsables conjoints
        </h3>
        <p className={P} style={{ color: MID }}>
          Les responsables conjoints répondent solidairement des dommages causés aux personnes
          concernées (Art. 82 §4 RGPD). Chaque partie dispose d'un recours contre l'autre à
          hauteur de sa part de responsabilité telle que définie à l'article 5.2 du présent DPA.
        </p>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          À titre d'exemple non limitatif :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            Si un dommage résulte d'une défaillance de sécurité technique imputable à Hooklab
            (ex. : accès non autorisé à la base de données), Hooklab supporte la responsabilité
            principale.
          </li>
          <li>
            Si un dommage résulte d'un envoi vers une personne n'ayant pas consenti, le Commerçant
            supporte la responsabilité principale (il est seul responsable du recueil du
            consentement).
          </li>
        </ul>
      </section>

      {/* ── ART. 6 — TRANSFERTS HORS UE ─────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          Article 6 — Transferts hors Union européenne
        </h2>
        <p className={P} style={{ color: MID }}>
          L'hébergement principal de Récurrence est assuré par OVH (Pologne, UE). Deux prestataires
          américains sont utilisés par Hooklab pour des finalités limitées :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            <strong>Resend Inc. (États-Unis)</strong> — envoi d'emails : seuls le prénom et
            l'adresse email du destinataire sont transmis. Le transfert est encadré par des SCC
            signées avec Resend. Données supprimées après envoi selon la politique de rétention
            Resend.
          </li>
          <li>
            <strong>Stripe Inc. (États-Unis)</strong> — paiements : seules les données de
            paiement de l'abonnement Hooklab (données du Commerçant, non des clients finaux) sont
            transmises. Transfert encadré par des SCC.
          </li>
        </ul>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Aucun autre transfert hors EEE n'est réalisé. Les DPA respectifs de Resend et Stripe
          sont disponibles sur leurs sites officiels.
        </p>
      </section>

      {/* ── ART. 7 — VIOLATION DE DONNÉES ───────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          Article 7 — Notification de violation de données
        </h2>
        <p className={P} style={{ color: MID }}>
          En cas de violation de données personnelles au sens de l'article 4 §12 du RGPD, Hooklab :
        </p>
        <ul className={UL} style={{ color: MID }}>
          <li>
            Notifie le Commerçant dans les <strong>48 heures</strong> suivant la découverte de la
            violation, par email à l'adresse admin enregistrée, avec les informations disponibles à
            ce stade : nature de la violation, catégories et nombre approximatif de personnes et
            d'enregistrements concernés, mesures prises ou envisagées.
          </li>
          <li>
            Complète ces informations au fur et à mesure si toutes ne sont pas disponibles
            initialement (Art. 33 §4 RGPD).
          </li>
          <li>
            Assiste le Commerçant pour établir la notification à la CNIL si celui-ci l'estime
            nécessaire (délai légal : 72 heures à compter de la prise de connaissance du
            Commerçant).
          </li>
        </ul>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          La notification à la CNIL et l'information des personnes concernées (Art. 34 RGPD)
          relèvent de la responsabilité du Commerçant en sa qualité de responsable de traitement.
          Dans le cadre de la responsabilité conjointe, les Parties se concerteront préalablement
          sur la stratégie de communication.
        </p>
      </section>

      {/* ── ART. 8 — DROITS DES PERSONNES ───────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          Article 8 — Exercice des droits des personnes concernées
        </h2>
        <p className={P} style={{ color: MID }}>
          Les personnes concernées (clients finaux du Commerçant) disposent des droits suivants,
          exercés sans frais :
        </p>
        <div className="overflow-x-auto mt-3">
          <table className="text-sm w-full border-collapse">
            <thead>
              <tr style={{ background: "#F2F2F7" }}>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Droit
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Mécanisme disponible
                </th>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: DARK }}>
                  Qui traite
                </th>
              </tr>
            </thead>
            <tbody style={{ color: MID }}>
              {[
                ["Accès et portabilité (Art. 15 & 20)", "Export JSON via tableau de bord ou demande à contact@hooklab.eu", "Hooklab (technique) + Commerçant (transmission)"],
                ["Rectification (Art. 16)", "Modification via tableau de bord admin", "Commerçant"],
                ["Effacement (Art. 17)", "Suppression ou pseudonymisation via tableau de bord ou lien email", "Hooklab (technique)"],
                ["Opposition (Art. 21)", "Lien de désinscription dans chaque email / demande SMS", "Hooklab (email) + Commerçant (SMS)"],
                ["Limitation (Art. 18)", "Demande à contact@hooklab.eu ou au Commerçant", "Les deux, coordonnés"],
                ["Ne pas faire l'objet d'une décision automatisée (Art. 22)", "Applicable si le scoring influence une décision significative — sur demande", "Hooklab"],
              ].map(([droit, mecanisme, qui], i) => (
                <tr key={i} style={{ borderTop: "1px solid #E5E5EA" }}>
                  <td className="px-3 py-2">{droit}</td>
                  <td className="px-3 py-2">{mecanisme}</td>
                  <td className="px-3 py-2">{qui}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={P} style={{ color: MID, marginTop: 12 }}>
          Hooklab s'engage à répondre aux demandes qui lui sont adressées directement dans un délai
          de <strong>30 jours</strong>. En cas de demande complexe ou de volume important, ce délai
          peut être prorogé de 60 jours supplémentaires, avec information de la personne concernée.
        </p>
      </section>

      {/* ── ART. 9 — DURÉE ───────────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          Article 9 — Entrée en vigueur, durée et résiliation
        </h2>
        <p className={P} style={{ color: MID }}>
          Le présent DPA entre en vigueur à la date d'acceptation des CGU par le Commerçant et
          reste en vigueur pendant toute la durée du contrat d'utilisation de Récurrence.
        </p>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          Il prend fin automatiquement à la résiliation du contrat principal, sous réserve des
          dispositions de l'article 4.7 (sort des données) et des obligations de conservation
          légale qui peuvent perdurer.
        </p>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          Hooklab se réserve le droit de modifier le présent DPA pour se conformer à l'évolution
          de la réglementation applicable. Toute modification substantielle sera notifiée au
          Commerçant avec un préavis de 30 jours. En cas de désaccord, le Commerçant peut résilier
          le contrat sans pénalité.
        </p>
      </section>

      {/* ── ART. 10 — DROIT APPLICABLE ───────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          Article 10 — Droit applicable et autorité de contrôle
        </h2>
        <p className={P} style={{ color: MID }}>
          Le présent DPA est régi par le <strong>droit français</strong> et le RGPD. En cas de
          litige entre les Parties relatif à l'interprétation ou à l'exécution du présent DPA, les
          Parties s'efforceront de trouver une solution amiable. À défaut, les tribunaux compétents
          de Paris seront seuls compétents.
        </p>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          L'autorité de contrôle compétente pour la France est la{" "}
          <strong>CNIL</strong> (Commission Nationale de l'Informatique et des Libertés —{" "}
          <a href="https://www.cnil.fr" style={{ color: ACCENT }}>
            cnil.fr
          </a>
          ). Les personnes concernées résidant dans d'autres États membres de l'UE peuvent
          également saisir l'autorité de contrôle de leur État de résidence.
        </p>
      </section>

      {/* ── CONTACT ──────────────────────────────────────────────────────── */}
      <section>
        <h2 className={SECTION} style={{ color: DARK }}>
          Contact RGPD
        </h2>
        <p className={P} style={{ color: MID }}>
          Pour toute question relative au présent DPA ou à la protection des données personnelles :
        </p>
        <p className={P} style={{ color: MID, marginTop: 8 }}>
          <a href="mailto:contact@hooklab.eu" style={{ color: ACCENT }}>
            contact@hooklab.eu
          </a>
        </p>
        <p className={P} style={{ color: MID, marginTop: 4 }}>
          Hooklab —{" "}
          <a href="https://hooklab.eu" style={{ color: ACCENT }}>
            hooklab.eu
          </a>
        </p>
      </section>
    </main>
  );
}
