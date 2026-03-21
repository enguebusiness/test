# Accord de Traitement des Données (ATD / DPA)
### Entre le Responsable de traitement et Hooklab en qualité de Sous-traitant

---

> **Version :** 1.0
> **Date :** à compléter
> **À conserver signé dans vos dossiers contractuels.**

---

## PARTIES

**Le Responsable de traitement (RT) :**

> Raison sociale : ___________________________________
> Forme juridique : ___________________________________
> Adresse du siège : ___________________________________
> SIRET : ___________________________________
> Représenté par : ___________________________________
> Email de contact RGPD : ___________________________________
> Ci-après désigné « **la Boutique** »

**Le Sous-traitant :**

> Raison sociale : **Hooklab**
> Forme juridique : ___________________________________
> Adresse du siège : ___________________________________
> SIRET : ___________________________________
> Représenté par : ___________________________________
> Email DPO / contact RGPD : privacy@hooklab.fr
> Ci-après désigné « **Hooklab** »

---

## PRÉAMBULE

Le présent accord est conclu en application de l'article 28 du Règlement (UE) 2016/679
relatif à la protection des données personnelles (RGPD).

Il encadre les conditions dans lesquelles Hooklab traite des données à caractère personnel
pour le compte de la Boutique dans le cadre de la fourniture du service **Récurrence**
(programme de fidélité numérique).

---

## ARTICLE 1 — OBJET ET DURÉE

**1.1** Hooklab traite les données personnelles décrites à l'Article 3 uniquement pour
permettre à la Boutique de gérer son programme de fidélité client via la plateforme Récurrence.

**1.2** Le présent accord entre en vigueur à la date de souscription au service et demeure
valable pendant toute la durée du contrat de service principal. Il prend fin automatiquement
à la résiliation dudit contrat.

---

## ARTICLE 2 — NATURE ET FINALITÉS DU TRAITEMENT

Hooklab traite les données pour les finalités strictement nécessaires à :

- L'enregistrement et la gestion des comptes clients de la Boutique
- Le suivi des visites et l'attribution des récompenses de fidélité
- L'émission et la gestion des bons de réduction
- L'envoi de communications transactionnelles (email de bienvenue, bon de réduction)
- L'envoi de communications marketing à la demande de la Boutique et sur opt-in explicite
- La gestion des demandes d'exercice de droits des personnes concernées
- La tenue d'un journal d'audit à des fins de sécurité et de conformité RGPD

Hooklab **n'utilise pas** ces données à des fins propres, ne les revend pas et ne les
utilise pas pour le compte d'une autre boutique.

---

## ARTICLE 3 — DONNÉES TRAITÉES ET PERSONNES CONCERNÉES

**Catégories de personnes concernées :** Clients finaux de la Boutique (personnes physiques
ayant adhéré au programme de fidélité).

**Données traitées :**

| Catégorie | Champs | Base légale RT |
|-----------|--------|----------------|
| Identité | Prénom, nom de famille | Exécution du contrat / intérêt légitime |
| Contact | Adresse email | Exécution du contrat |
| Historique fidélité | Nombre de visites, date des passages, tags | Intérêt légitime (fidélisation) |
| Récompenses | Codes de réduction, date d'utilisation | Exécution du contrat |
| Consentement | Opt-in email marketing, date et token de confirmation | Consentement (art. 6.1.a) |
| Technique | Token Apple/Google Wallet, endpoint push notification | Consentement |
| Sécurité | Logs d'audit, adresse IP des actions admin | Obligation légale / intérêt légitime |

**Données sensibles :** Aucune donnée relevant de l'article 9 du RGPD n'est traitée.

**Durée de conservation :**

- Données clients actifs : durée de la relation commerciale + 3 ans
- Données clients supprimés sur demande RGPD : suppression immédiate des données
  personnelles, conservation de l'enregistrement d'audit anonymisé 5 ans
- Logs d'audit : 12 mois glissants
- Données de consentement (preuve d'opt-in) : 5 ans après le dernier traitement marketing

---

## ARTICLE 4 — OBLIGATIONS DE HOOKLAB (SOUS-TRAITANT)

Hooklab s'engage à :

**4.1 Traitement sur instruction documentée**
Ne traiter les données que sur instruction documentée de la Boutique (via l'interface
du service ou la présente convention). En cas d'obligation légale contraire, en informer
la Boutique préalablement sauf si la loi l'interdit.

**4.2 Confidentialité**
Garantir que les personnes habilitées à traiter les données sont soumises à une obligation
de confidentialité et ont reçu une formation adéquate à la protection des données.

**4.3 Sécurité**
Mettre en œuvre les mesures techniques et organisationnelles appropriées, notamment :
- Chiffrement des données en transit (TLS 1.3) et au repos (AES-256 via Supabase)
- Isolation des données par boutique via Row Level Security (RLS) PostgreSQL
- Authentification JWT à durée de vie limitée avec séparation des rôles (admin / vendeur)
- Journal d'audit immuable des opérations sensibles
- Détection automatique des suppressions en masse avec alerte email
- Rate limiting sur les opérations critiques (inscriptions, suppressions)
- Sauvegardes quotidiennes avec Point-in-Time Recovery (PITR) sur 7 jours minimum

**4.4 Sous-traitants ultérieurs**
Informer la Boutique de tout changement concernant les sous-traitants ultérieurs (voir
Article 6) et obtenir son accord préalable, au moins par défaut d'opposition sous 30 jours.

**4.5 Assistance à l'exercice des droits**
Aider la Boutique à répondre aux demandes d'exercice des droits des personnes concernées
(accès, rectification, effacement, portabilité, opposition) dans un délai permettant à
la Boutique de respecter le délai légal d'un mois.

**4.6 Notification des violations**
Notifier la Boutique de toute violation de données à caractère personnel dans les
**72 heures** après en avoir pris connaissance, avec les informations disponibles
(nature, catégories et nombre de personnes, conséquences probables, mesures prises).

**4.7 Analyse d'impact (AIPD)**
Fournir toute information nécessaire à la Boutique pour la réalisation d'une analyse
d'impact lorsque le type de traitement l'exige.

**4.8 Restitution et suppression**
À la résiliation du contrat, restituer l'intégralité des données (export CSV disponible
dans le tableau de bord) et supprimer toutes les copies existantes dans un délai de
30 jours, sauf obligation légale de conservation.

---

## ARTICLE 5 — OBLIGATIONS DE LA BOUTIQUE (RESPONSABLE DE TRAITEMENT)

La Boutique s'engage à :

**5.1** Documenter sa base légale pour chaque finalité de traitement (intérêt légitime,
consentement, exécution du contrat) et la mentionner dans sa politique de confidentialité.

**5.2** Informer ses clients finaux de l'existence du traitement, de l'identité du
sous-traitant (Hooklab) et de leurs droits, conformément aux articles 13 et 14 du RGPD.
Un modèle de mentions légales est disponible dans l'espace d'aide Hooklab.

**5.3** Ne collecter que les données strictement nécessaires et ne pas demander à Hooklab
de traiter des catégories de données sensibles (santé, origines raciales, etc.).

**5.4** S'assurer que les personnes inscrites au programme de fidélité ont bien fourni
leur consentement ou qu'une autre base légale est applicable avant d'activer les
communications marketing.

**5.5** Répondre aux demandes d'exercice de droits dans le délai légal d'un mois,
en utilisant les outils mis à disposition par Hooklab (suppression via le tableau de bord,
export CSV, etc.).

---

## ARTICLE 6 — SOUS-TRAITANTS ULTÉRIEURS

La Boutique autorise Hooklab à recourir aux sous-traitants ultérieurs suivants :

| Sous-traitant | Pays | Rôle | Garanties RGPD |
|---------------|------|------|----------------|
| **Supabase Inc.** | USA (hébergement EU) | Base de données, authentification | DPA disponible sur supabase.com/legal/dpa — Clauses contractuelles types (SCC) UE |
| **Vercel Inc.** | USA (edge EU) | Hébergement de l'application | DPA disponible sur vercel.com/legal/dpa — SCC UE |
| **Resend Inc.** | USA | Envoi d'emails transactionnels | DPA disponible sur resend.com — SCC UE |
| **Apple Inc.** | USA | Wallet (Apple Wallet) | Optionnel — uniquement si le client active la carte |
| **Google LLC** | USA | Wallet (Google Wallet) | Optionnel — uniquement si le client active la carte |

Hooklab s'engage à imposer à ces sous-traitants des obligations de protection des données
au moins équivalentes à celles du présent accord.

**Transferts hors UE :** Les sous-traitants listés ci-dessus sont établis aux États-Unis.
Les transferts sont encadrés par les Clauses Contractuelles Types (SCC) de la Commission
européenne, conformément à l'article 46 du RGPD.

---

## ARTICLE 7 — DROIT D'AUDIT

**7.1** La Boutique dispose d'un droit d'audit des mesures de sécurité mises en œuvre par
Hooklab. Cet audit peut être réalisé :
- Par consultation du journal d'audit disponible dans le tableau de bord
- Par demande écrite d'un rapport de sécurité (réponse sous 15 jours ouvrables)
- Par audit tiers mandaté par la Boutique, sur préavis de 30 jours, aux frais de
  la Boutique si aucune non-conformité n'est constatée

**7.2** Hooklab peut refuser ou reporter un audit susceptible de compromettre la sécurité
d'autres clients, et peut imposer la signature d'un accord de non-divulgation préalable.

---

## ARTICLE 8 — SORT DES DONNÉES EN FIN DE CONTRAT

À l'expiration ou résiliation du contrat de service :

1. La Boutique dispose d'un délai de **30 jours** pour exporter ses données via le
   bouton « Exporter CSV » du tableau de bord.
2. Au-delà de ce délai, Hooklab procède à la suppression sécurisée de l'ensemble
   des données de la Boutique (clients, visites, bons, historique).
3. Hooklab délivre, sur demande, une attestation de suppression.
4. Les enregistrements d'audit anonymisés (sans données personnelles identifiantes)
   peuvent être conservés 5 ans à des fins de conformité légale.

---

## ARTICLE 9 — RESPONSABILITÉ

Hooklab est responsable des dommages causés par un traitement non conforme au RGPD
effectué de son propre chef. La Boutique est responsable des dommages liés à ses
propres instructions ou à sa propre non-conformité.

La responsabilité de Hooklab est limitée aux dommages directs et ne saurait excéder
les montants effectivement versés par la Boutique au titre du contrat de service
au cours des 12 derniers mois.

---

## ARTICLE 10 — DISPOSITIONS FINALES

**10.1 Hiérarchie des documents.** En cas de contradiction entre le présent accord et
le contrat de service principal, le présent accord prévaut pour les questions relatives
aux données personnelles.

**10.2 Loi applicable.** Le présent accord est soumis au droit français. En cas de
litige, les parties s'efforceront de trouver une solution amiable avant tout recours
judiciaire. À défaut, les tribunaux compétents seront ceux du ressort du siège social
de Hooklab.

**10.3 Modifications.** Hooklab peut modifier le présent accord avec un préavis de
30 jours. La poursuite de l'utilisation du service vaut acceptation des modifications.

---

## SIGNATURES

**Pour la Boutique (Responsable de traitement)**

Nom et prénom : _______________________________________

Titre/Fonction : _______________________________________

Date : _____________________ Lieu : ____________________

Signature :

&nbsp;

&nbsp;

---

**Pour Hooklab (Sous-traitant)**

Nom et prénom : _______________________________________

Titre/Fonction : _______________________________________

Date : _____________________ Lieu : ____________________

Signature :

---

*Document généré par Hooklab — Récurrence v1.0*
*Conforme au RGPD (Règlement UE 2016/679) et à la loi Informatique et Libertés modifiée*
*Pour toute question : privacy@hooklab.fr*
