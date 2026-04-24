# Inventaire exhaustif du texte visible — Interface admin Récurrence

Tous les textes visibles par l'utilisateur : titres, labels, boutons, placeholders, textes d'aide, états vides, messages d'erreur/succès, tooltips, liens de navigation, contenu des modaux.

---

## Table des matières

1. [AdminSidebar](#1-adminsidebar)
2. [/admin/dashboard — AdminCockpit (admin retail)](#2a-admindashboard--admincockpit)
3. [/admin/dashboard — GroomingDashboard (admin grooming)](#2b-admindashboard--groomingdashboard)
4. [/admin/dashboard — SellerSpeedBoard (vendeur retail)](#2c-admindashboard--sellerspeedboard)
5. [/admin/dashboard — GroomingBoard (vendeur grooming)](#2d-admindashboard--groomingboard)
6. [/admin/agenda](#3-adminagenda)
7. [/admin/customers (liste)](#4-admincustomers--liste)
8. [/admin/customers/[id] (fiche client)](#5-admincustomersid--fiche-client)
9. [/admin/products](#6-adminproducts)
10. [/admin/loyalty](#7-adminloyalty)
11. [/admin/vouchers](#8-adminvouchers)
12. [/admin/automations](#9-adminautomations)
13. [/admin/marketing](#10-adminmarketing)
14. [/admin/campagne-parrainage](#11-admincampagne-parrainage)
15. [/admin/wheel](#12-adminwheel)
16. [/admin/packs](#13-adminpacks)
17. [/admin/abonnements](#14-adminabonnements)
18. [/admin/custom-promos](#15-admincustom-promos)
19. [/admin/deletion-requests](#16-admindeletion-requests)
20. [/admin/audit](#17-adminaudit)
21. [/admin/referral](#18-adminreferral)
22. [/admin/settings](#19-adminsettings)

---

## 1. AdminSidebar

### Éléments communs

**Logo :** alt `Récurrence`

**Bouton collapse :**
- title `Ouvrir le menu` (collapsed)
- title `Réduire le menu` (expanded)

**Badge rôle :** `Admin`

**Multi-boutiques :** `Changer de boutique` (avec chevron bas)

---

### Variante retail

**Section sans titre :**
- `Accueil` → `/admin/dashboard`
- `Mes client(e)s` → `/admin/customers`

**Section "Communiquer" :**
- `Campagnes` → `/admin/marketing`
- `Messages auto` → `/admin/automations`

**Section "Récompenser" :**
- `Programmes` → `/admin/loyalty`
- `Remises` → `/admin/vouchers`
- `Roue` → `/admin/wheel`
- `Parrainage` → `/admin/referral`

**Section "Gérer" :**
- `Réglages` → `/admin/settings`

**Liens badge (pill coloré) :**
- `Cadeaux sur-mesure` → `/admin/custom-promos`
- `Recommander` → `/admin/referral`
- `Suppressions` → `/admin/deletion-requests`

**Pied de sidebar :**
- `Déconnexion`

---

### Variante grooming

Navigation plate (sans groupes) :
- `Accueil` → `/admin/dashboard`
- `Agenda` → `/admin/agenda`
- `Clients` → `/admin/customers`
- `Produits` → `/admin/products`
- `Marketing` → `/admin/automations`
- `Parrainage` → `/admin/campagne-parrainage`
- `Réglages` → `/admin/settings`

**Pied de sidebar :**
- `Passer en mode caisse` → `/admin/dashboard` (vue vendeur)
- `Déconnexion`

**Tooltips liens (mode réduit) :** title = label de chaque item nav

---

## 2a. /admin/dashboard — AdminCockpit

**Titre :** `Vue d'ensemble`

**Sous-titre :** `{today}` (date du jour capitalisée)

**Labels de section :**
- `Passages récents` (uppercase)
- `Client(e)s enregistré(e)s` (KPI)
- `Passages ce mois` (KPI)
- `Bons envoyés` (KPI)
- `Carte sur téléphone` (KPI)
- `Ce mois en un coup d'œil`
- `passages` (uppercase, dans ProgramImpact)
- `Reviennent 2 fois` (uppercase)
- `remises` (uppercase)
- `Nouveaux(elles) client(e)s / Habitué(e)s`
- `Quand vos client(e)s viennent` (Heatmap)
- `Ce qu'achètent vos client(e)s` (Donut)
- `Revenu(e)s ce mois` (Rétention)
- `Vos meilleur(e)s client(e)s` (Top spenders)

**Boutons / liens :**
- `Tous(tes) les client(e)s →` → `/admin/customers`
- `Voir tout →` → `/admin/customers`
- `Relancer {n} silencieux` → `/admin/marketing`
- `Leur envoyer un message →` → `/admin/marketing`

**Heatmap (VisitHeatmap) :**
- Jours : `Lun` / `Mar` / `Mer` / `Jeu` / `Ven` / `Sam` / `Dim`
- Créneaux : `Matin` / `Aprèm` / `Soir`
- Légende : `Faible` … `Fort`
- aria-label : `Fréquentation par jour et horaire`
- aria-label cellule : `{n} passage(s), {jour}, {créneau}`

**Sous-textes descriptifs :**
- `{n} passages ces 30 derniers jours` + `(+X% vs le mois précédent)`
- `ce mois-ci` (Bons envoyés)
- `{walletApple} Apple · {walletGoogle} Google` ou `aucun wallet installé`
- `dont {n} revenu(e)s`
- `Plus ce chiffre est haut, mieux c'est.`
- `{n}% des passages ce mois viennent de client(e)s connu(e)s`
- `Jours et horaires les plus chargés — 90 jours`
- `30 derniers jours`
- `Parmi ceux(elles) venu(e)s le mois dernier`
- `Sur 90 jours`
- `visite n°{n}` (ligne passage récent)
- `{n} visite{s} tracées`
- `vs mois préc.` (delta KPI)

**Donut :**
- Centre : `{total}` (dynamique)
- État vide : `Aucun tag ce mois-ci`

**Rétention :**
- `{n} sur {total} sont revenu(e)s ce mois`
- `Client(e)s venu(e)s le mois dernier et revenu(e)s ce mois-ci`
- Qualité : `Excellent` / `Moyen` / `À améliorer`
- État vide (< 50 clients) : `Pas encore assez de données` · `Cette statistique s'affiche à partir de 50 client(e)s`

**Alerte baisse de régime :**
- `Baisse de régime détectée`
- `Les 2 derniers passages sont inférieurs à la moyenne historique. Un geste attentionné pourrait être bienvenu.`

**Aria-labels :**
- `Rétention : {n}%`
- `{n}% de passages habitués`
- `Voir la fiche de {nom}, {n} visite(s)`

---

## 2b. /admin/dashboard — GroomingDashboard

**Titre :** `Tableau de bord`

**Labels de section :**
- `Planning aujourd'hui` (uppercase)
- `Clients à relancer` (uppercase)
- `CA ce mois` (KPI)
- `RDV ce mois` (KPI)
- `RDV cette semaine` (KPI)
- `Nouveaux clients` (KPI)
- `À relancer` (KPI)

**Sous-titres dynamiques :**
- `{dateLabel}` (date du jour)
- `{n} RDV`

**Sous-textes KPI :**
- `ce mois-ci` (Nouveaux clients)
- `absents depuis 9+ semaines` (À relancer)
- `vs mois dernier` / `Premier mois de données` / `Ajoutez le prix à chaque séance` (sous-texte CA)

**Badges statut RDV :**
- `Prévu` / `Confirmé` / `Arrivé` / `En cours` / `Prêt` / `Terminé` / `Absent`

**États vides :**
- `Aucun rendez-vous aujourd'hui`
- `Tout le monde est à jour !`

---

## 2c. /admin/dashboard — SellerSpeedBoard

### Zone recherche / accueil

**Placeholder input :** `Chercher une cliente…`
**Suggestion création :** `Créer "{query}" comme nouveau(elle) client(e)`

**Zone "Récentes" (sans client sélectionné) :**
- Label : `Récentes` (uppercase)
- État vide grooming : `Qui est là ?` · `Tapez le prénom ou scannez la carte`
- État vide retail : `En attente` · `Recherchez, scannez sa carte ou son QR`

### Fiche client sélectionné

**Labels sections :**
- `SÉANCES` ou `PASSAGES` (uppercase)
- `ANIMAL` (uppercase)
- `PANIER ESTIMÉ` (uppercase)
- `encore {n} !` (progression vers récompense)
- `{n} / {threshold} séance(s)` ou `passage(s)`

**Cadeaux actifs (carte sombre) :**
- `{voucherLabel} !` (ex : `-20% de réduction !`)
- `Confirmer ?` · Boutons : `Non` / `Oui`
- `MARQUER DONNÉ` (uppercase)
- `Roue Fortune` (uppercase)
- `exp. {date}`
- `Lot gagné` (fallback)
- `Confirmer ?` · Boutons : `Non` / `Oui`
- `MARQUER UTILISÉ` (uppercase)

**Animal (grooming) :**
- `Aucun animal enregistré`
- `Consignes importantes` (alerte)
- `Dernière séance : aujourd'hui` ou `il y a {n}j — {service}`
- Besoins coat : `Odeurs / peaux sensibles` / `Nœuds / emmêlements` / `Oreilles` / `Nœuds serrés` / `Nœuds` / `Pelage dur`

**Panneau RDV (grooming) :**
- `Planifier un RDV pour {petName}` ou `Planifier un rendez-vous`
- `RDV à {heure} — voir l'agenda`
- `Planning du jour` (panneau droit)
- Lien : `Voir tout` → `/admin/agenda`
- État vide : `Aucun rendez-vous aujourd'hui`
- Statuts : `Terminé` / `Annulé` / `Prévu`

**QR Scan (retail, panneau droit) :**
- `Scan cliente`
- `Scanné ✓` / `En attente` / `Génération…` / `Génération du QR…`
- `Scannez pour vous identifier`
- `Valide 10 min · usage unique`
- `Cliente connectée !` / `Nouveau QR dans 3s…`
- Bouton : `Renouveler maintenant`

**Footer vendeur :**
- `Toiletteur(euse)` ou `Vendeur(euse)` (sous le nom)
- Bouton : `Changer` / `Déconnexion`

### Retours de validation de visite

**Succès grooming :** `Séance de {petName} enregistrée` ou `Séance enregistrée`
**Succès retail :** `Passage enregistré`
- `{n} séances / visites · encore {n} pour la récompense`
- Bouton : `Annuler ({n}s)`

**Double scan :**
- `Passage déjà enregistré il y a {n} min`
- `Double scan ? Confirmez uniquement si c'est bien une nouvelle visite.`
- Boutons : `Annuler` / `Oui, nouvelle visite`

### Overlay récompense (plein écran)

- Titre : `Récompense débloquée !`
- `{n} visites — le bon a été envoyé.`
- Boutons : `Voir le bon →` / `Fermer`

### Écran de catégorisation

- Label : `Catégories d'article à définir` (uppercase)
- Badge : `Récompense` (si applicable)
- État vide : `Aucune catégorie configurée.`
- Boutons : `Passer` / `Enregistrer`

### Boutons d'action principaux

- `Nouveau` (mobile) / `Créer un compte` (tablette)
- `VALIDER LA SÉANCE` / `+1 SÉANCE` (grooming)
- `VALIDER LA VISITE` / `+1 PASSAGE` (retail)
- `Enregistrement…` (pending)

### Aria-labels

- `Créer un compte de fidélité`
- `{n} catégorie(s) en attente`
- `Modifier {petName}`
- `RDV {heure} · {petName ou clientName} — terminé / annulé`

### Modal — Nouveau(elle) client(e)

- Titre : `Nouveau(elle) client(e)`
- Champs : `Prénom` / `Nom` / `Email` (placeholders)
- Label : `Anniversaire (facultatif — jour et mois uniquement)`
- Selects : `Jour` / `Mois`
- Consentement RGPD : `J'accepte de recevoir des communications de la boutique par email. Je peux me désabonner à tout moment.`
- Bouton : `Créer et sélectionner` / `Enregistrement…`

### Modal — Ajouter un animal (NewPetModal post-création)

- Titre : `Ajouter un animal`
- `Compte créé — ajoutez l'animal pour compléter le dossier.`
- Placeholder : `Nom de l'animal *`
- Placeholder : `Race (optionnel)`
- Placeholder : `Notes pro : anxieux au séchage, peau sensible… (optionnel)`
- Boutons : `Passer` / `Ajouter l'animal` / `Enregistrement…`
- Erreur : `Le nom est requis`

### Modal — Modifier / Ajouter un animal (PetFormModal)

- Titre : `Modifier l'animal` ou `Ajouter un animal`
- Placeholder : `Nom de l'animal *`
- Placeholder : `Race (ex: Golden Retriever)`
- Label : `Type de poil`
- Chips type de poil : `Court` / `Long` / `Frisé` / `Fil de fer` / `Autre`
- Label : `Date d'anniversaire 🎂`
- Placeholder : `Notes pro : anxieux au séchage, peau sensible… (optionnel)`
- Boutons : `Annuler` / `Enregistrer` ou `Ajouter` / `Enregistrement…`

### Modal — Proposer une récompense

- Titre : `Proposer une récompense`
- `Pour {nom} · {n} visites`
- Placeholder textarea : `Pourquoi mérite-t-elle une récompense ? (optionnel)`
- Boutons : `Envoyer la demande` / `Envoi…`
- Succès : `Demande envoyée au gérant !`

### Modal — Catégories en attente (Batch)

- Titre : `Catégories en attente`
- `{n} visite(s) · {heure}`
- `Tout est à jour !` (vide)
- `1 / {n}` (pagination)
- Boutons : `Ignorer` / `Valider`

---

## 2d. /admin/dashboard — GroomingBoard

**Statuts RDV :** `Prévu` / `Confirmé` / `Arrivé` / `En cours` / `Prêt` / `Terminé` / `Absent`

**Services :** `Toilettage complet` / `Bain + Coupe` / `Bain seul` / `Coupe seule` / `Griffes` / `Prestation`

**Statistiques en-tête :** `{n} RDV · {n} terminés`

**Bouton :** `Vue gérant` / `Agenda` / `Aller à l'agenda`

**Recherche :** placeholder `Rechercher un client…` · état vide `Aucun client trouvé`

**État vide planning :** `Aucun RDV aujourd'hui` · `Sélectionnez un rendez-vous`

### Panneau détail RDV

- `Voir la fiche complète →`
- `Race :` / `Pelage :` (infos animal)
- `Fidélité` (section) · `Plus que {n} passage(s) avant la récompense !`
- `Produits recommandés` (section)
- `{petName} est prêt — prévenez {customerName}` (statut ready)
- `Appeler {customerName}`

**Boutons de progression statut :**
- `Marquer arrivé` (scheduled → arrived)
- `Commencer le toilettage` (arrived → in_progress)
- `Chien prêt — compte-rendu` (in_progress → recap)
- `Valider le passage` (ready → completed)
- `Reprendre un rendez-vous`
- `Annuler ce rendez-vous`
- `Passage validé` (état final)

### Panneau client (CustomerPanel)

- `Fidélité` (section) · `Animaux` (section)
- `Aucun animal enregistré`
- Boutons : `Nouveau RDV` (par animal) / `Prendre un rendez-vous`

### Tiroir récap séance (SessionRecapDrawer)

- Titre : `Chien prêt — {petName}`
- Sous-titre : `Cochez les produits à recommander à l'achat`
- Sections : `Prix de la prestation` / `Soins utilisés` / `Ajouter une photo`
- `Dernière séance · {date}`
- **Phrase à dire :** `Au fait, pour {petName} j'ai quelque chose qui correspond exactement à son profil — vous voulez voir ?`
- `✦ Suggestions pour ce profil`
- `Autres produits`
- État vide catalogue : `Aucun produit dans le catalogue. Ajoutez-en depuis la page Produits.`
- Bouton : `Confirmer — chien prêt` / `Enregistrement…`

---

## 3. /admin/agenda

### Header

**Bouton retour :** `Vue vendeur`
**Label période :** `{periodLabel}` (capitalisé, dynamique)
**Boutons vue :** `Sem.` / `Mois`
**Boutons navigation :** chevrons gauche / droite (sans texte)
**Bouton :** `Auj.`
**Bouton lien :** `Lien rdv` / `Lien copié !`
- title : `Copier le lien de réservation en ligne`
**Bouton :** `Nouveau RDV`

### Vue semaine — en-têtes jours

`Lun` / `Mar` / `Mer` / `Jeu` / `Ven` / `Sam` / `Dim`

### Vue mois

`+{n} autres` (débordement)

### Modal — Nouveau rendez-vous / Modifier le rendez-vous

**Titre :** `Nouveau rendez-vous` ou `Modifier le rendez-vous`

**Lien (edit) :** `Fiche cliente`

**Chips statut (edit) :** `Prévu` / `Confirmé` / `Terminé` / `Annulé` / `Absent`

**Champs :**
- Label : `Date`
- Label : `Heure`
- Label : `Durée → fin à {endStr}`
- Durées chips : `30 min` / `45 min` / `1 h` / `1 h 30` / `2 h`
- Label : `Client(e)`
- Bouton inline : `+ Nouveau client`
- Placeholder recherche client : `Rechercher un(e) client(e)…`
- Nouveau client inline — placeholders : `Prénom` / `Nom` / `Email *` / `Téléphone`
- Toggle : `Rappels SMS activés`
- Label animal : `Animal` ou `Animal ({n} chiens)`
- Bouton : `+ Nouveau chien`
- Placeholder nom animal : `Nom du chien *`
- Placeholder race : `Race *`
- Placeholder consignes : `Consignes particulières (sensible aux pattes, ne pas sécher la tête…)`
- Mini-fiche animal : `Consignes importantes` (alerte) · `Dernière séance : aujourd'hui` ou `il y a {n}j — {service}`
- Label : `Prestation`
- Prestations chips : `Toilettage complet` / `Bain + Coupe` / `Bain seul` / `Coupe seule` / `Coupe griffes` / `Autre`
- Label : `Produits à recommander (envoyés dans l'email post-séance)`
- `✨ = recommandé pour pelage {coat_type}`
- Label : `Notes (optionnel)`
- Placeholder notes : `Allergies, comportement, demande particulière…`

**Messages d'erreur :**
- `Race requise pour le nouveau chien`
- `Type de poil requis pour le nouveau chien`
- `Erreur lors de la création`
- `Erreur réseau`

**Boutons footer :**
- `Annuler`
- `Supprimer` (edit uniquement, rouge)
- `Créer` (new) ou `Enregistrer` (edit)

---

## 4. /admin/customers — Liste

**Titre h1 :** `Mes client(e)s`

**Bouton header :** `Nouveau client`

**Section silencieux (grooming) :**
- `{n} silencieux` (uppercase)
- `— sans RDV depuis + de 8 semaines`
- `{n} sem.`

**Filtres :**
- `Toutes ({n})` / `Actives ({n})` / `Dormantes ({n})` / `Désinscrites ({n})`

**Tris :**
- `Dernière visite` / `Passages` / `Nom A→Z`

**Badges :**
- `PRESTIGE`
- `Désinscrit(e)`
- `En attente`

**État vide :** `Aucun(e) client(e) dans cette catégorie`

### Modal — Nouveau client

- Titre : `Nouveau client`
- Label : `Prénom` — placeholder : `Marie`
- Label : `Nom` — placeholder : `DUPONT`
- Label : `Email` — placeholder : `marie@exemple.fr`
- Checkbox : `Le client accepte de recevoir des offres personnalisées par email et que ses habitudes d'achat soient utilisées pour adapter le programme de fidélité (RGPD)`
- Texte d'aide : `Un email de confirmation avec le lien de carte de fidélité sera envoyé automatiquement.`
- Boutons : `Annuler` / `Inscrire`
- Erreur : `Erreur lors de l'inscription`

---

## 5. /admin/customers/[id] — Fiche client

### En-tête

**Lien retour :** `Clients` → `/admin/customers`

**Badges opt-in :**
- `Désinscrit(e) — n'envoie plus d'emails`
- `Opt-in confirmé`
- `Confirmation en attente`
- `PRESTIGE`

**Informations :**
- `Inscrit(e) {relativeTime}` (avec icône Calendar)
- `{email}` (avec icône Mail)
- `{ville}` (avec icône MapPin)

### Signaux (bento-card)

- `Absente depuis {n}j`
- `Plus qu'1 visite pour la récompense !` ou `{n} visites avant la récompense`
- `Revient tous les ~{n}j`
- `Prochain RDV — {date long} à {heure}` + `{petName · service}`
- Bouton RDV : `Agenda` → `/admin/agenda`

### CTAs

- `Envoyer un message` → `/admin/marketing?customerId=…`
- `Créer un bon sur-mesure` → `/admin/custom-promos?customerId=…`
- `Code parrainage :` + `{referralCode}`

### Notes professionnelles

- Label section : `Notes professionnelles` (uppercase)
- Boutons : `Modifier` / `Ajouter`
- Placeholder textarea : `Habitudes, préférences, informations importantes…`
- État vide : `Ajouter une note visible uniquement par vous…`
- Boutons : `Annuler` / `Enregistrer`

### Section animaux (PetsSection)

- Label section : `Animaux` (uppercase)
- Bouton : `Ajouter`
- État vide : `Aucun animal enregistré.`
- `Dernière séance :` (label)
- `Séance aujourd'hui` / `Dernière séance il y a {n}j`
- `· revient ~tous les {n}j`
- Âge animal : `{n} mois` / `{n} an` / `{n} ans`
- `+ Ajouter une consigne professionnelle`
- État vide historique : `Aucune séance enregistrée.`
- Placeholder notes inline : `Allergies, comportement, sensibilités…`
- title : `Planifier un RDV`
- aria-label : `Voir la photo de {petName}` · `Voir la photo en grand` · `Planifier un RDV pour {petName}` · `Fermer` (lightbox) · `Contient des consignes importantes` · `Consignes importantes`

**Modal animal :**
- Titre : `Modifier l'animal` ou `Ajouter un animal`
- Label : `Photo de l'animal`
- Boutons photo : `Caméra` (aria : `Prendre une photo`) / `Galerie` (aria : `Choisir depuis la galerie`)
- Label : `Nom *` — placeholder : `Ex: Luna`
- Label : `Race *` — placeholder : `Labrador, Golden…`
- Label : `Type de poil *`
- Label : `Date de naissance`
- Label : `Notes (allergies, comportement…)`
- Boutons : `Annuler` / `Ajouter` ou `Enregistrer`
- Erreurs : `Nom requis` / `Race requise` / `Type de poil requis` / `Erreur` / `Erreur réseau`

### Indice de valeur

- Label section : `Indice de valeur` (uppercase)
- Légende barre : `Découverte` / `Ambassadrice`
- Badges tier : `Ambassadrice` / `Précieuse` / `Flux`

### Évolution du panier

- Label section : `Évolution du panier` (uppercase)
- Légende : `1ère visite` ou `-10 visites` / `Dernière`

### Préférences style

- `Préférences style`

### Alerte baisse de régime

- `Baisse de régime détectée`
- `Les 2 derniers passages sont inférieurs à la moyenne historique. Un geste attentionné pourrait être bienvenu.`

### Bons actifs

- Label section : `Bons actifs` (uppercase)
- `Expiré` / `Expire demain` / `Expire dans {n}j` / `Expire dans {n} mois`
- Bouton : `Utiliser` → `Annuler` / `Confirmer`

### Lots roue actifs

- Label section : `Lots roue — actifs` (uppercase)
- `Lot gagné` (fallback)
- `Expire le {date}`

### Bons utilisés

- Label section : `Bons utilisés` (uppercase)
- `Récompense` (fallback)
- `Utilisé le {date}` · Badge : `Utilisé`

### Lots roue utilisés

- Label section : `Lots roue — utilisés` (uppercase)
- `Utilisé le {date}` · Badge : `Utilisé`

### Historique visites

- Label section : `Historique — {total} visite(s)` (uppercase)
- `Visite n°{n}`
- Bouton pagination : `Voir les {n} visites précédentes` / `Chargement…`
- Dates relatives : `À l'instant` / `Il y a {n} min` / `Il y a {n}h` / `Hier` / `Il y a {n}j`
- Spend range : `< 50€` / `50–100€` / `100–200€` / `200€+`

### Suppression (admin)

- Bouton : `Supprimer ce compte`

**Modal — Supprimer le compte client :**
- Titre : `Supprimer le compte client ?`
- `Le compte de {customerName} sera définitivement supprimé : visites, bons, données personnelles. Cette action est irréversible.`
- Boutons : `Annuler` / `Supprimer` / `Suppression…`

---

## 6. /admin/products

**Titre :** `Catalogue produits`
**Sous-titre :** `Produits suggérés lors des visites`

**Bouton header :** `Ajouter`

**Labels de section :**
- `Types de pelage` (uppercase)
- `Problèmes ciblés` (uppercase)
- `Produits à mettre en avant` (uppercase)
- `Visites minimum` (uppercase)
- `Sera suggéré automatiquement pour` (uppercase)

**Chips pelage :** `Pelage court` / `Pelage long` / `Frisé / bouclé` / `Épais / double` / `Fil de soie`

**Chips besoins :** `Nœuds / matages` / `Coussinets secs` / `Mauvaise odeur` / `Oreilles encrassées` / `Tartre / dents` / `Puces / tiques`

**Chips visites minimum :** `1+` / `2+` / `3+` / `5+`

**Boutons état produit :**
- title `Désactiver` (quand actif)
- title `Activer` (quand inactif)

**État vide :**
- `Votre catalogue est vide`
- `Importez le catalogue standard pour démarrer avec 15 produits pré-configurés, ou ajoutez le vôtre manuellement.`
- Bouton : `Importer le catalogue standard (15 produits)`
- État loading : `Importation…`
- État succès : `Catalogue importé !`

**Texte d'aide BreedPreview :**
- `et {n} autres races`

**Texte d'aide :** `Aucun sélectionné = apparaît pour tous les chiens` · `Aucun sélectionné = suggéré pour tous les besoins`

### Modal — Ajouter / Modifier un produit

- Titre : `Ajouter un produit` / `Modifier le produit`
- Placeholder : `Nom du produit`
- Placeholder : `Description (optionnel)`
- Placeholder : `Prix (ex : 12,90)`
- Boutons photo : `Caméra` / `Galerie` / `Supprimer`
- Bouton soumission : `Enregistrement…` / `Enregistrer` / `Ajouter`

**Confirmation suppression (inline) :**
- Bouton : `Non` / icône Check ✓

### Section Campagne promotion produit

- Titre : `Campagne promotion produit`
- Description : `Envoyez vos produits à vos clientes par email`
- Boutons toggle : `Fermer` / `Lancer`
- Placeholder : `Objet de l'email (optionnel)`
- Placeholder : `Message personnalisé (optionnel)`
- Bouton : `Envoyer la promotion` / `Envoi en cours…`
- Succès : `{n} email(s) envoyé(s) — {n} erreur(s)`

**Messages d'erreur :**
- `Le nom est requis` / `Erreur upload` / `Erreur réseau.` / `Erreur lors de l'import. Réessayez.` / `Sélectionnez au moins un produit.`

---

## 7. /admin/loyalty

**Titre :** `Programmes de fidélité`
**Description :** `Définissez ce que vos clientes reçoivent selon leur profil. La meilleure offre est choisie automatiquement.`

### LoyaltyRulesClient

**Boutons :**
- `Modifier` (sur chaque règle)
- `Ajouter une règle par défaut` (état absence règle par défaut)
- `Ajouter un programme`
- `Supprimer ?` · `Non` / `Oui` (confirmation inline)

**Labels de section (panneau d'édition) :**
- `Pour qui ?` (uppercase)
- `Après combien de passages ?` (uppercase)
- `Quelle récompense ?` (uppercase)
- `Pourcentage de remise` (uppercase)
- `Montant offert` (uppercase)
- `À partir de` + `optionnel` (uppercase)
- `Libellé personnalisé` + `— optionnel` (uppercase)
- `Nom du programme` (uppercase)

**Segments (chips) :**
- `⭐ Toutes les clientes`
- `😴 Clientes endormies`
- `🏅 Grandes fidèles`
- `💎 VIP (dépenses)`
- `🌱 Nouvelles clientes`

**Labels seuil de segment :**
- `Absente depuis plus de (jours)`
- `À partir de (passages)`
- `Dépenses estimées ≥ (€)`
- `Maximum (passages au total)`

**Chips type récompense :** `Remise %` / `Bon fixe €` / `Cadeau`

**Indicateurs unité :**
- `passages` / `%` / `€` (à droite des inputs)

**Champs / Inputs :**
- Seuil — placeholder : `ex : 60`
- Libellé personnalisé — placeholder dynamique : `-20% sur votre prochaine visite` / `10€ offerts` / `ex : une bougie offerte`
- Nom du programme — placeholder : label du segment sélectionné

**Textes d'aide :**
- `S'applique à toutes vos clientes`
- `S'applique à toutes les clientes sans autre règle`
- `Si une cliente correspond à plusieurs programmes, elle reçoit automatiquement` **`la meilleure offre`**`.`

**Boutons panneau :**
- `Enregistrement…` / `Enregistrer les modifications` / `Créer le programme`

**Message d'erreur :** `Erreur`

---

## 8. /admin/vouchers

**Titre :** `Remises`
**Sous-titre :** `{n} bon(s) actif(s) · {n} lot(s) roue actif(s)`

### VouchersClient

**Labels de section :**
- `Bons de fidélité — actifs ({n})`
- `Lots roue — actifs ({n})`
- `Bons de fidélité — utilisés ({n})`
- `Lots roue — utilisés ({n})`
- `Bons de fidélité — expirés ({n})`
- `Lots roue — expirés ({n})`

**Boutons :**
- `Voir {n} de plus` (pagination)
- `Fiche` (lien vers fiche client)

**État vide :** `Aucun bon ou lot généré pour l'instant`

### DetailPanel

**Titres panel :**
- `Bon de fidélité`
- `Lot roue de la fortune`

**Labels fixes :**
- `Code à présenter en boutique` (uppercase)
- `Dates` (uppercase)

**Badges statut :** `Actif` / `Utilisé` / `Expiré`

**Labels DateRow :**
- `Généré le` / `Expiré le` / `Expire le` / `Utilisé le` / `Roue tournée le`

**Dates relatives :**
- `Aujourd'hui` / `Hier` / `Il y a {n}j`
- `Expire demain` / `Expire dans {n}j` / `Expire dans {n} mois` / `Expiré`

**Lignes WheelRow :**
- `Utilisé {date relative}` / `Expiré` / `Exp. {date}`

**Panel destinataires :**
- `{n} destinataires — données détaillées non disponibles (campagne antérieure)`
- `Aucun destinataire enregistré`
- `{n} affiché(s) sur {total} au total` / `+ {n} autres non affichés`

**Lien :** `Fiche` → `/admin/customers/{id}`

---

## 9. /admin/automations

**Titre :** `Pilote automatique`
**Sous-titre :** `Activez une fois — Récurrence envoie les messages à votre place`

### Stats bar

- `{n}` · `à relancer` · `+30j sans visite`
- `{n}` · `anniversaires` · `dans la base`
- `{n}` · `notifs actives` · `wallet ou app`

**Bandeau performance :**
- `{n} retour(s) client(s) ce mois`
- `Clients revenus dans les 14 jours suivant votre relance automatique`

### Bandeaux contextuels

- Titre : `Par où commencer ?`
- `Pour une toiletteuse, les deux automatisations les plus utiles sont le` **`compte-rendu après séance`** `(fidélise, génère des ventes) et la` **`relance silencieuse`** `(récupère les clients perdus). Ça prend 30 secondes à activer.`
- Bouton : `✅ Activer compte-rendu séance`
- Bouton : `✅ Activer relance silencieuse`
- État 0 actif : `Aucune automatisation active. Activez-en au moins une — ça prend 30 secondes et tourne ensuite tout seul.`
- État n actif : `{n} automatisation(s) active(s). Récurrence envoie les messages à votre place, 7j/7.`

### Dividers de section

- `Toilettage — automatisations spécifiques`
- `Programme fidélité — automatisations universelles`

### Cartes d'automation — titres

- `Rappeler les client(e)s perdu(e)s`
- `Souhaiter les anniversaires`
- `Compte-rendu après séance`
- `Rappel consommable produit`
- `Anniversaire de l'animal`
- `Programme parrainage`
- `Féliciter les paliers de fidélité`
- `Récompense débloquée`

### Trigger hints

- `Déclenché après {n}j sans visite`
- `Envoyé le jour J à 10h — une fois par an`
- `Envoyé {n}h après la fin de la séance`
- `Envoyé {n}j après une recommandation produit`
- `Envoyé le jour J à 10h — une fois par an par animal`
- `Déclenché tous les {n} passages`
- `Déclenché quand la carte fidélité est complète et un bon généré`

### Badges

- `Actif`
- `{n} envoyé(s) ce mois` / `cette année`

### Labels paramètres

- `Contacter après combien de jours d'absence ?`
- `Délai après la séance`
- `Délai après recommandation`
- `Palier (en nombre de passages)`
- Unités : `{n}j` / `{n}h` / `{n} visit.`

### Chips modèles prêts à l'emploi

- Re-engagement : `Chaleureux` / `Bref & direct` / `Offre spéciale`
- Anniversaire client : `Classique` / `Surprise` / `Chaleureux`
- Post-séance : `Classique` / `Chaleureux` / `Professionnel` / `Avec soins 📋`
- Rappel consommable : `Rappel doux` / `Direct` / `Fidélité`
- Anniversaire animal : `Classique` / `Festif` / `Affectueux`
- Paliers fidélité : `Célébration` / `Exclusivité` / `Simple & sincère`
- Récompense débloquée : `Annonce` / `Bravo !` / `Mérité`

### Champs d'édition (AutomationCard)

- Label : `Objet de l'email`
- Label : `Message`
- Label : `Texte de la notification` — placeholder : `Votre message push (court, 80 car. max)`
- Label : `Par quel moyen ?` (ChannelPicker)
  - `Email` / `Push`
  - sous-labels : `{n} client(e)s` / `{n} avec notif` / `Aucune notif activée`

### Parrainage (dans automatisation)

- `Récompense pour le parrain (votre client)` — placeholder : `Ex : -10% sur son prochain toilettage`
- `Récompense pour le filleul (le nouvel ami)` — placeholder : `Ex : 5€ offerts sur le premier toilettage`
- Label section : `Comment ça marche` (uppercase)
- `🔗 Votre client partage son lien unique à ses amis`
- `👋 Un ami s'inscrit via ce lien`
- `🎁 Le parrain et le filleul reçoivent chacun leur récompense`
- `Le lien de parrainage est disponible dans chaque fiche client.`

### Aperçu / test

- `Aperçu en direct`
- `Envoyer un test` → `Envoyer à :` — placeholder : `votre@email.com`
- Bouton : `Envoyer` / `…` / `✓ Envoyé` / `Erreur`
- `Personnaliser avec :` — placeholder : `Rechercher un client…`
- `Personnalisé pour :` (client sélectionné)
- `Pas d'animal enregistré`

### Audience

- `{n} destinataire(s)` (uppercase)
- `Aucun destinataire pour l'instant`
- `+ {n} autres`
- title `Comment ça fonctionne ?` (bouton info)
- title `Actualiser` (bouton refresh)

### Boutons de sauvegarde

- `Sauvegarder` / `Sauvegarde…` / `Sauvegardé ✓`

### Modal — Confirmation activation

- Titre : `Activer : {title}`
- `Une fois activée, cette automatisation enverra des messages à vos client(e)s selon les règles configurées. Vérifiez le message avant de confirmer.`
- Boutons : `Annuler` / `Confirmer et activer`

### Avertissements

- `Aucune date d'anniversaire renseignée. Collectez-les dans les fiches clients.`

### BroadcastEmail (section grooming)

- Titre : `Message à toute la base`
- Description : `Un événement, une annonce, une nouveauté — envoyez un email à tous vos clients d'un coup.`
- Modèles : `Printemps 🌸` / `Promo ✨` / `Info boutique 📢` / `Événement 📸`
- Label : `Sujet de l'email` — placeholder : `Ex : Shooting photo avec vos chiens 📸`
- Label : `Message` — placeholder : `Bonjour,\n\nJ'organise un shooting photo avec vos chiens le samedi 12 avril...\n\nÀ très bientôt !`
- Texte d'aide : `Envoyé à tous vos clients avec opt-in confirmé.`
- Bouton : `Envoi en cours…` / `Envoyer à tous mes clients`
- Succès : `Envoyé à {n} client(s) sur {total}`

### Footer info

`Les messages partent à 10h du matin. Le message "absence" n'est envoyé qu'une fois par période. Les anniversaires sont envoyés une fois par an. Les notifications push s'affichent sur les téléphones des client(e)s qui ont leur wallet ou l'appli installée.`

---

## 10. /admin/marketing

**Titre :** `Envoyer un message`
**Sous-titre :** `{n} client(e)(s) peuvent recevoir vos messages`

### Bandeau "Comment ça marche"

- `Comment ça marche ?`
- `Écrivez un message, choisissez à qui l'envoyer, et cliquez Envoyer. Vos client(e)s reçoivent un email ou une notification sur leur téléphone. C'est tout.`

### Segments suggérés

- `Client(e)s endormi(e)s` · `Aucune visite depuis +60 jours` · `Écrire →`
- `Presque récompensé(e)s` · `À 1 visite d'obtenir leur bon de réduction` · `Écrire →`

### Insights achats

- `{n} client(e)(s) · {n} visite(s) en moy. · tous les {n}j`
- Badges : `Fidèles` / `Occasionnel(le)s`

### Labels de section (CampaignForm)

- `Commencer avec un modèle` (uppercase)
- `Comment envoyer ?` (uppercase)
- `Titre de votre message` (uppercase)
- `Message` (uppercase)
- `Image (optionnel)` (uppercase)
- `À qui envoyer ?` (uppercase)
- `Groupes suggérés`
- `Par ville` (avec icône MapPin)
- `Par type d'achat` (avec icône Tag)
- `Choisir des client(e)s un(e) par un(e)` (avec icône Users)
- `Planifier l'envoi` (avec icône Clock)
- `Aperçu email` (uppercase) · `— tel que reçu par le client`
- `Aperçu notification` (uppercase)
- `Ce qui est envoyé` (uppercase)

### Modèles flash

`Journée flash` / `Nouvel arrivage` / `Événement privé` / `Surprise du jour` / `Accès prioritaire`

### Canal

- `Par email` / `Sur le téléphone` / `Email + Téléphone`
- Sous-labels : `{n} client(e)s` / `{n} avec notif` / `Aucune notif activée`

### Champs / Inputs

- Titre — placeholder : `Soldes privées — -20% ce week-end`
- Message — placeholder : `Bonsoir ! À l'occasion de nos soldes privées, profitez de -20% sur toute la collection ce week-end.`
- Compteur : `{n} car.`
- Photo — `Ajouter une photo à l'email` / `Envoi en cours…`

### Filtres audience

- `Toutes` / `Tout` (chips tout-sélectionner)
- Badge : `Mode individuel actif`

### CustomerPicker

- Placeholder : `Rechercher…`
- Boutons : `Tout décocher` / `Tout cocher`
- Compteur : `{n} sélectionné(e)(s) sur {total}`
- État vide : `Aucun résultat`

### Résumé audience

- `{n} client(e)(s) vont recevoir ce message`
- Bouton : `Calculer l'audience` / `Calcul…`
- Bouton : `Voir qui reçoit ce message` / `Masquer les noms` / `Chargement…`

### RecipientsList

- État vide : `Aucun destinataire trouvé.`
- Bouton : `Réduire` / `Voir les {n} destinataires ({n} affichés)` / `Voir les {n} autres`
- `+ {n} autres non affichés`

### Planification

- `Planifier l'envoi`
- `Envoyer plus tard` / `Activé`

### Aperçus

**EmailPreview :** `Programme fidélité` · `Bonjour Marie,` · `Vous recevez cet email car vous êtes inscrit(e) au programme de fidélité {shopName}.` · `Se désinscrire` · `(Sans objet)` · `Titre de votre message` · `Le contenu de votre message apparaîtra ici.`

**IphonePreview :** `Récurrence` · `maintenant` · `Titre de votre campagne` · `Le message de votre notification apparaît ici.`

### Infos canal

**Email :** `• Email avec votre message au nom de votre boutique` · `• Uniquement aux clients inscrits et non désabonnés` · `• Lien de désabonnement inclus automatiquement`

**Push :** `• Notification push sur le téléphone du client` · `• Uniquement aux clients ayant autorisé les notifications` · `• Apparaît même si l'appli est fermée`

**Both :** `• Email + notification push simultanément` · `• Email : tous les clients opt-in` · `• Push : clients avec notifications activées`

### Boutons d'action

- `Sauvegarder` (brouillon)
- `Envoyer maintenant` / `Planifier`
- `Nouveau message`

### Messages

- Succès : `Campagne envoyée à {n} client(s) ! ✓` / `Campagne planifiée pour le {date} ✓` / `Brouillon sauvegardé.`
- Erreurs : `Titre et message sont requis.` / `Choisissez une date d'envoi.`

### CampaignHistory

**Badges statut :** `Envoyé` / `Planifié · {date}` / `Brouillon`

**Labels canal :** `Notification` / `Email + Notif.` / `Email`

**Stats :**
- `{n} envoi(s)` / `{n}% ouvertures`

**Panel destinataires :**
- `Voir les clients`
- `{total} destinataires — données détaillées non disponibles (campagne antérieure)`
- `Aucun destinataire enregistré`
- `{n} affiché(s) sur {total} au total`

---

## 11. /admin/campagne-parrainage

**Titre :** `Parrainage client`

**Description :** `Envoyez un lien de parrainage unique à vos clientes fidèles. Quand leur amie vient pour la première fois, elles gagnent une récompense.`

### Comment ça marche

1. `Vous lancez la campagne — Vos clientes avec 3+ visites reçoivent un email avec leur lien personnel.`
2. `Elles partagent le lien — Leurs amies réservent en ligne via ce lien unique, tracé automatiquement.`
3. `Elles gagnent leur récompense — Dès la première séance terminée, la marraine reçoit son cadeau par email.`

### Configuration

**Champs / Inputs :**
- `Récompense pour la marraine` — placeholder : `ex : 1 séance offerte, -20% sur la prochaine visite…`
- Texte d'aide : `Ce texte apparaît dans l'email d'invitation et dans l'email de récompense.`
- `Récompense pour la filleule (optionnel)` — placeholder : `ex : -10% sur la première séance, 1 soin offert…`
- Texte d'aide : `Si renseigné, la nouvelle cliente reçoit aussi un email de bienvenue avec ce cadeau.`
- `Nombre minimum de visites` — chips : `2+` / `3+` / `5+` / `10+`
- Texte d'aide : `Seules les clientes ayant au moins {n} visites reçoivent la campagne.`
- Toggle : `Ne cibler que les nouvelles clientes`
- Texte d'aide : `Si activé, les clientes qui ont déjà reçu un lien ne seront pas re-contactées.`

**Bouton :** `Lancer la campagne` / `Envoi en cours…`

**Succès :** `{n} email{s} envoyé{s}{, {n} erreur{s}}`

**Section codes générés :** `Codes générés ({n})` (collapsible)

---

## 12. /admin/wheel

**Titre :** `Roue de la Fortune`

**Description :** `Créez des campagnes ludiques pour fidéliser vos client(e)s` · `Configurez les lots et envoyez par email`

### Liste des campagnes

**Bouton :** `Nouvelle roue`

**Statuts :** `Brouillon` / `Envoyée` / `Terminée`

**État vide :** `Aucune campagne` · `Créez votre première roue de la fortune`

### Formulaire (Modifier / Nouvelle roue)

**Labels de section :**
- `Titre de la campagne`
- `Lots à gagner`
- `Aperçu de la roue`
- `Répartition des lots`

**Champs / Inputs :**
- Titre (sans placeholder)
- `Nom du lot *` — placeholder : `Nom du lot *`
- `Description (optionnel)` — placeholder : `Description (optionnel)`
- Poids : slider + `{n} ({n}%)`

**Boutons :**
- `Ajouter un lot`
- `Enregistrer le brouillon`
- `Envoyer par email`

**Boutons campagnes brouillon :**
- title `Modifier` / title `Supprimer`

**Messages :**
- Succès : `Brouillon enregistré ✓` / `✓ Envoyé à {n} client{s}`
- Erreur : `Erreur réseau — réessayez.` / `Impossible de charger les détails.`

### DetailPanel

**KPIs :** `Envois` / `Tours joués` / `Participation` / `Lots utilisés · {n}%`

**Liste participants :**
- `Aucun tour joué pour l'instant`
- Bouton : `Charger plus`

**Boutons de validation :**
- `Refuser`
- `Approuver`
- `Approuver et envoyer le bon`

**Lien :** → `/admin/customers/{id}`

---

## 13. /admin/packs

**Titre :** `Packs séances`

**Description :** `Vendez des packs prépayés à vos clientes (5, 10 séances…). Les séances sont débitées automatiquement quand vous marquez un RDV comme terminé.`

**Stats :** `Packs actifs` / `Séances restantes` / `Packs épuisés`

**Filtres :** `Tous` / `Actifs seulement`

**Bouton header :** `Nouveau pack`

**État vide :** `Aucun pack pour l'instant` · `Créez votre premier pack séances prépayé.`

**Statuts :** `Épuisé` / `{n} séances restantes` / `1 séance restante`

**Modal — Nouveau pack :**
- Placeholder recherche client : `Chercher une cliente…`
- Label : `Nombre de séances` — chips : `5` / `10` / `15` / `20` + input (1-99)
- Label : `Prix payé (€)` — placeholder : `ex : 120,00`
- Label : `Notes (facultatif)` — placeholder : `ex : espèces, CB…`
- Toggle : `Réglé en boutique` / `Paiement en attente`
- Boutons : `Annuler` / `Créer le pack` / `Création…`
- Erreur : `Sélectionnez une cliente`

**Confirmation suppression :** `Supprimer ce pack ? Cette action est irréversible.`

---

## 14. /admin/abonnements

**Titre :** `Abonnements`

**Description :** `Proposez à vos clientes un abonnement mensuel avec une séance toutes les N semaines.`

**Texte d'aide Stripe :** `Un produit et un prix Stripe seront créés automatiquement dans votre compte. Assurez-vous que vos clés Stripe sont configurées dans les Réglages.`

**État Stripe :** `✓ Paiement Stripe configuré` / `⚠ Clé Stripe manquante — configurez-la dans Réglages`

**Statut plan :** `Inactif`

**Labels plan :** `{prix} /mois · 1 séance / {n} sem.`

**Bouton :** `Nouveau plan`

**Tooltips :** title `Désactiver` / `Activer`

**État vide :** `Aucun plan d'abonnement` · `Créez votre premier plan pour commencer à proposer des abonnements.`

### Modal — Nouveau plan

- Label : `Nouveau plan d'abonnement`
- Placeholder : `Nom du plan (ex: Abonnement Standard)`
- Placeholder textarea : `Description (optionnel)`
- Label : `Prix / mois (€)` — placeholder : `ex: 29.90`
- Label : `Fréquence (semaines)` — min 1, max 26
- Boutons : `Annuler` / `Créer le plan`
- Erreur : `Nom et prix valide requis.` / `Erreur réseau.`

---

## 15. /admin/custom-promos

**Titre :** `Récompenses personnalisées`

**Description :** `Offrez un cadeau spécial à un(e) client(e), en dehors du programme de fidélité habituel.`

**Onglets :** `Demandes vendeur(euse)s` / `Créer une offre`

### Demandes vendeurs

**État vide :** `Aucune demande en attente`

**Boutons :** `Approuver` / `Refuser` / `Approuver et envoyer le bon`

**Statuts après action :** `Approuvé — bon envoyé` / `Refusé`

### Créer une offre

**Labels de section :**
- `Type de récompense`
- `Pourcentage de remise` / `Description du cadeau`
- `Déclenchement`
- `Client(e)`

**Champs / Inputs :**
- Type : `Remise %` / `Cadeau` (boutons)
- Discount : `{n} %` (input)
- Cadeau — placeholder : `ex : Un soin visage offert`
- Presets cadeau : `Accès anticipé aux nouveautés` / `Atelier privé offert` / `Invitation soirée exclusive` / `Cadeau surprise` / `Bon cadeau 20€` / `Soin offert`
- Déclenchement : `Maintenant` / `À une visite` (boutons)
- À la visite n° — placeholder : `ex : 15`
- Recherche client — placeholder : `Prénom ou email…`

**Informations client :**
- `{n} visite{s} au total`
- `Désinscrit(e) — le bon ne sera pas envoyé par email.`

**Boutons :**
- `Créer et envoyer le bon`
- `Planifier la récompense`

**Succès :** `Récompense créée et envoyée !`

---

## 16. /admin/deletion-requests

**Titre :** `Demandes de suppression`
**Sous-titre :** `Droit à l'effacement — RGPD art. 17`

**Description :** `Les demandes d'effacement de vos client(e)s apparaissent ici. Vous disposez de 30 jours pour les traiter.`

**Labels de section :**
- `En attente ({n})` (uppercase)
- `Historique ({n})` (uppercase)

### Demandes en attente (DeletionPendingList)

**Badges urgence :** `J-{n}` (rouge si ≤ 7 jours)

**Boutons :**
- `Contacter` (mailto) — title `Contacter le client`
- `Refuser`
- `Confirmer suppression`

### Historique

**Badges statut :** `Effacé` / `Refusé`

**Bouton :** `Certificat` — title `Générer le certificat d'effacement`

**État vide :** `Aucune demande en attente`

**Messages d'erreur :** `Erreur.` / `Erreur réseau.`

---

## 17. /admin/audit

**Titre :** `Journal d'audit`
**Sous-titre :** `Historique des dernières actions dans votre boutique`

**En-têtes colonnes :** `Action` / `Client(e)` / `Vendeur(euse)` / `Date` / `IP`

**Filtres :**
- Placeholder recherche : `Rechercher un client, email…`
- Dropdown : `Toutes les actions`
- Dropdown : `Tous les rôles`

**Bouton :** `Export CSV`

**Compteur :** `{n} entrée{s}{, filtrées sur {total}}`

**Alerte suppressions en masse :**
- `Suppressions en masse détectées`
- `{n} alerte{s} dans les dernières 24h. Vérifiez les entrées ALERTE MASSE ci-dessous.`

**État vide :** `Aucune entrée correspondante`

---

## 18. /admin/referral

**Titre :** `Parrainage`

**Description :** `Recommandez Récurrence à une autre boutique. Vous gagnez toutes les deux 1 mois offert.`
**Texte d'aide :** `Renseignez le contact d'une boutique que vous recommandez. On s'occupe du reste — vous recevrez toutes les deux 1 mois offert dès leur activation.`

**Champs / Inputs :**
- `Prénom et nom du contact` — placeholder : `Sophie Martin`
- `Téléphone` — placeholder : `06 12 34 56 78`
- `Nom de la boutique` — placeholder : `La Petite Robe Noire`

**Boutons :** `Envoyer le parrainage` / `Envoi…` / `Faire un autre parrainage`

**Succès :** `Demande envoyée ✓` · `On contacte la boutique très prochainement.`

---

## 19. /admin/settings

**Titre :** `Paramètres`
**Description :** `Gérez les catégories d'achat, la carte fidélité et votre équipe.`

### Sections numérotées

1. **Catégories d'achat** — `Ce que vous vendez — vos vendeur(euse)s choisissent la catégorie à chaque passage.`
2. **Carte de fidélité** — `La carte que vos client(e)s voient sur leur téléphone.`
3. **Paiement en ligne (Stripe)** (retail) / **Rappels SMS** (grooming) — `Configurez vos clés Stripe et activez le paiement à la réservation pour chaque prestation.` / `Activez les rappels SMS la veille des rendez-vous pour réduire les no-shows.`
4. **Mon équipe** — `Ajoutez vos vendeur(euse)s et donnez-leur accès à l'application.`

### Catégories d'achat

**Description :** `Jusqu'à 3 niveaux : Catégorie → Sous-catégorie → Détail. Le menu vendeur(euse) s'ouvre en cascade.`

**Champs :**
- Placeholder : `Nouvelle catégorie principale`
- Placeholder : `Sous-catégorie de "{parent}"…`
- Placeholder : `Détail de "{child}"…`

**Import :**
- Bouton : `Importer une liste`
- Placeholder textarea : `Collez votre liste ici…`
- Texte d'aide : `Collez une liste, une entrée par ligne. Utilisez > pour les sous-niveaux.`
- Boutons : `Annuler` / `Importer et fusionner`

**Bouton :** `Enregistrer les catégories`

**Erreurs :** `Cette catégorie existe déjà` / `Cette sous-catégorie existe déjà` / `Ce détail existe déjà` / `La liste est vide`

**Succès :** `Enregistré ✓` / `{n} catégorie{s} importée{s} ({n} entrée{s})`

### Carte de fidélité

**Prestations :** `Toilettage complet` / `Bain + Coupe` / `Bain seul` / `Coupe seule` / `Coupe griffes` / `Autre`

**Modes paiement :** `En ligne` / `Sur place`

**Stripe :**
- Label : `Clé publique (pk_…)` — placeholder : `pk_live_...`
- Label : `Clé secrète (sk_…)` — placeholder : `sk_live_...` / `Laisser vide pour conserver l'actuelle`
- Texte d'aide : `La clé secrète est chiffrée et ne sera jamais réaffichée.` · `✓ déjà configurée`
- Bouton : `Enregistrer`
- title : `Paiement obligatoire à la réservation`

### Mon équipe

**SellerInviteLink :**
- Label : `Lien à usage unique, valable 7 jours.`
- Description : `Envoyez ce lien à un(e) nouveau(elle) vendeur(euse) pour qu'il(elle) puisse se connecter`
- Boutons : `Générer` / `Régénérer`

**Champs :**
- Placeholder : `Prénom du vendeur(euse)`
- Placeholder : `Point de vente (optionnel)`

**Bouton :** `Ajouter`

**Tooltips :** title `Désactiver` / `Réactiver` / `Supprimer`

**État vide :** `Aucun(e) vendeur(euse) configuré(e)`
