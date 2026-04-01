# Plan de redesign produit — Récurrence Grooming

## I. La nouvelle architecture

```
┌─────────────────────────────────────────────────────┐
│                                                     │
│   AUJOURD'HUI   CLIENTS   AGENDA   BOUTIQUE        │
│                                                     │
└─────────────────────────────────────────────────────┘
```

**Ce qui disparaît de la nav :** Marketing · Automations · Loyalty · Vouchers · Wheel · Packs · Abonnements · Campagne-parrainage · Custom-promos · Audit · Deletion-requests · Referral

**Règle d'or :** Chaque outil reste dans le code. Il change de *point d'entrée*. On ne supprime pas — on *contextualise*.

---

## II. Redesign écran par écran

---

### ÉCRAN 1 — "Aujourd'hui"
*Fusion de GroomingBoard + GroomingDashboard. Une seule page, zéro switch de mode.*

```
┌─────────────────────────────────────────────┐
│  Mardi 1er avril          [+ Nouveau RDV]   │
├─────────────────────────────────────────────┤
│                                             │
│  ● 08:00  Luna · Golden · Toilettage       │ ← tap = ouvre Récap séance
│  ● 09:30  Kiki · Labrador · Bain+Coupe ⬤  │ ← ⬤ = EN COURS
│  ● 11:00  Rex · Carlin · Coupe griffes     │
│  ─────────────────────────────────────────  │
│  ○ 14:00  Sophie M. · pas confirmé ⚠       │ ← ⚠ = sans confirmation
│  ○ 15:30  [LIBRE]                          │
│                                             │
├─────────────────────────────────────────────┤
│  ⚡ 3 clientes sans RDV depuis 8+ semaines  │ ← tap = liste + CTA
├─────────────────────────────────────────────┤
│  ↓  Ce mois  ·  CA 1 240€  ·  18 RDV  ↓   │ ← accordéon, fermé par défaut
└─────────────────────────────────────────────┘
```

**Comportement de chaque RDV (tap) :**
- Statut `prévu` → panneau latéral : infos chien + bouton "Marquer arrivé"
- Statut `en cours` → ouvre directement le Récap de séance
- Statut `terminé` → ouvre le récap en lecture seule

**Signal "clientes à rappeler" :**
- Toujours visible si > 0
- Tap → liste filtrée dans Clients avec le segment "À rappeler" actif
- CTA direct : "Envoyer un message groupé"

**Les KPIs :**
- Accordéon fermé par défaut
- Contenu : CA mois · RDV mois · Nouveaux clients · Clients à risque

**Ce qu'on supprime de ce tableau de bord :**
- Le bouton "Vue gérant / Passer en mode caisse"
- La heatmap → dans Boutique > Insights
- Le donut top catégories → dans Boutique > Insights
- La rétention cohort → dans Boutique > Insights

---

### ÉCRAN 2 — "Récap de séance"
*Élevé de tiroir à écran dédié. URL : `/admin/session/[appointmentId]`*

```
┌─────────────────────────────────────────────┐
│  ← Kiki · Labrador                 [Photo] │
│  Sophie Martin · 09:30                      │
├─────────────────────────────────────────────┤
│  ⚠  Anxieux au séchoir, éviter la tête     │
├─────────────────────────────────────────────┤
│  DERNIÈRE SÉANCE (il y a 6 semaines)        │
│  ↳ Recommandé : Shampooing anti-odeur ✓     │
│  ↳ Proposé : Spray brillance → pas pris     │
├─────────────────────────────────────────────┤
│  À PROPOSER AUJOURD'HUI                     │
│                                             │
│  ┌─────────────────────────────────────┐   │
│  │  💡 Huile coussinets                │   │
│  │  Coussinets secs · poil court       │   │
│  │  "Vous avez vu ses pattes ? J'ai    │   │
│  │   exactement ce qu'il lui faut."    │   │
│  │  [ Proposé ]  [ Vendu ]             │   │
│  └─────────────────────────────────────┘   │
│                                             │
│  + Autres produits du catalogue             │
├─────────────────────────────────────────────┤
│  NOTES DE SÉANCE                           │
│  [Shampoing utilisé, soin particulier...]   │
├─────────────────────────────────────────────┤
│  PRESTATION    Prix : [___€]               │
├─────────────────────────────────────────────┤
│        [  Valider et envoyer l'email  ]     │
└─────────────────────────────────────────────┘
```

**Points clés :**
- "Phrase à dire" = bulle discrète sous le produit, pas un titre de section
- Deux états par produit : `Proposé` (elle a parlé du produit) / `Vendu` (acheté)
- L'historique "dernière séance" visible avant la recommandation
- "Valider et envoyer l'email" = une seule action
- Si quitte sans valider → draft sauvegardé, badge sur le RDV dans Aujourd'hui

**Déclenchements automatiques à la validation :**
- Email post-séance avec produits `Vendu` mis en avant
- Si produit `Proposé` mais pas `Vendu` → rappel consommable planifié
- Statut RDV → `Terminé`
- Incrémentation compteur de visites

---

### ÉCRAN 3 — "Clients"
*Organisée par urgence d'action, pas alphabétiquement.*

```
┌─────────────────────────────────────────────┐
│  Mes clientes               [+ Nouveau]     │
│  [Rechercher…]                              │
├─────────────────────────────────────────────┤
│  AUJOURD'HUI  (3)                          │
│  ┌──────────────────────┐                  │
│  │ Kiki · Luna · Rex    │                  │
│  └──────────────────────┘                  │
│                                             │
│  À RAPPELER  (5)                           │
│  Sophie M.  · 9 sem. · [Envoyer message]   │
│  Marie L.   · 11 sem. · [Envoyer message]  │
│                                             │
│  ANNIVERSAIRES  (2 cette semaine)          │
│  Chloé D. · Gribouille fête ses 3 ans jeu.│
│                                             │
│  ─────  TOUTES  (47) ─────                 │
│  [Actives] [Dormantes] [Désinscrites]      │
└─────────────────────────────────────────────┘
```

**Carte cliente "À rappeler" :**
- CTA inline `Envoyer message` → modal direct (template reengagement pré-rempli), sans naviguer vers Marketing

**Carte cliente "Aujourd'hui" :**
- Tap → fiche client en mode "briefing pré-séance"

---

### ÉCRAN 4 — "Fiche client" (briefing)
*Remplace la fiche data-dump.*

```
┌─────────────────────────────────────────────┐
│  ← Clients                                  │
│  Sophie Martin                 [···]        │
│  Opt-in · Inscrite il y a 8 mois            │
│  [Envoyer un message]  [Planifier un RDV]   │
├─────────────────────────────────────────────┤
│  KIKI · Labrador · Poil court               │
│  ⚠ Anxieux au séchoir                      │
│                                             │
│  Dernière séance   il y a 6 semaines        │
│  ↳ Recommandé : Shampooing anti-odeur ✓    │
│  ↳ Proposé : Spray brillance (pas vendu)   │
│                                             │
│  💡 Proposer aujourd'hui                   │
│     Huile coussinets · poil court           │
│                                             │
│  Rythme   ~tous les 6 semaines             │
│  Prochain   pas encore planifié [Planifier]│
├─────────────────────────────────────────────┤
│  NOTES PRO                [Modifier]        │
├─────────────────────────────────────────────┤
│  BONS ACTIFS  (1)                          │
│  -20% · Expire dans 12j  [Utiliser]        │
├─────────────────────────────────────────────┤
│  HISTORIQUE  (6 séances)  [voir plus]      │
└─────────────────────────────────────────────┘
```

**Ce qui disparaît (grooming) :**
- Indice de valeur / Découverte → Ambassadrice
- Évolution du panier
- Préférences style / radar
- Code parrainage en pleine page → dans menu `···`

**Menu contextuel `···` :**
- Créer un bon sur-mesure
- Code parrainage
- Voir les suppressions RGPD
- Supprimer le compte

**CTA "Envoyer un message" :**
- Modal inline, 3 templates disponibles, variables {firstName} {petName} pré-insérées
- Pas de navigation vers Marketing

**CTA "Planifier un RDV" :**
- Modal Agenda pré-rempli : client + animal + date suggérée (rythme × dernière visite)

---

### ÉCRAN 5 — "Agenda"
*Reste identique. Améliorations ciblées.*

**Amélioration principale :**
- Panneau latéral d'un RDV = briefing animal intégré (consignes + dernière séance + produit à proposer)
- Bouton "Ouvrir le récap de séance" → `/admin/session/[id]`
- Suppression du bouton "Vue vendeur"

---

### ÉCRAN 6 — "Boutique"
*Nouveau hub. `/admin/boutique`*

```
┌──────────────────┐  ┌────────────────┐
│  🐾 Catalogue    │  │  📨 Messages   │
│  8 produits      │  │  3 actifs      │
└──────────────────┘  └────────────────┘
┌──────────────────┐  ┌────────────────┐
│  ⭐ Fidélité     │  │  📦 Packs      │
│  1 programme     │  │  2 actifs      │
└──────────────────┘  └────────────────┘
┌──────────────────┐  ┌────────────────┐
│  🤝 Parrainage   │  │  ⚙ Réglages   │
│  12 parrainages  │  │  Équipe · SMS  │
└──────────────────┘  └────────────────┘
┌──────────────────────────────────────┐
│  📊 Insights                         │
│  Heatmap · Top produits · Rétention  │
└──────────────────────────────────────┘
```

---

### SOUS-ÉCRAN 6a — "Boutique > Messages"
*Fusion Marketing + Automations.*

```
Onglet 1 : Automatique
─────────────────────
Rappel absence        [Actif]  → 3 envois ce mois
Compte-rendu séance   [Actif]  → 12 envois ce mois
Anniversaire client   [Inactif]
Anniversaire animal   [Inactif]
Rappel consommable    [Actif]

Onglet 2 : Manuel
──────────────────
[Écrire un message à mes clientes]
─
Historique des envois
```

---

### SOUS-ÉCRAN 6b — "Boutique > Réglages"

```
Réglages
├── Équipe
├── Carte fidélité
├── Paiement Stripe
├── Rappels SMS
├── Catégories
└── Données & RGPD
     ├── Demandes de suppression
     └── Journal d'audit
```

---

## III. Carte des interconnexions

```
AUJOURD'HUI
  ↓ tap RDV en cours
    RÉCAP DE SÉANCE
      ↓ valider
      Email post-séance automatique
      Rappel consommable planifié (si automation active)
      Statut RDV → Terminé

CLIENTS
  ↓ segment "À rappeler"
    Carte cliente → [Envoyer message] → Modal inline
    Carte cliente → tap → Fiche client

FICHE CLIENT
  → [Planifier RDV] → Agenda (pré-rempli client + animal)
  → [Envoyer un message] → Modal inline
  → [Utiliser bon] → modal confirmation
  → [···] → Bon sur-mesure · Code parrainage · Supprimer
  → [Ouvrir récap] → RÉCAP DE SÉANCE

AGENDA
  ↓ tap RDV → Panneau latéral
    → Briefing animal (consignes + dernière séance)
    → [Ouvrir récap de séance] → RÉCAP DE SÉANCE

BOUTIQUE
  Catalogue → produits disponibles dans RÉCAP DE SÉANCE
  Messages → automatisations déclenchées par RÉCAP DE SÉANCE
  Fidélité → règles appliquées à la validation de visite
  Packs → décomptés à la validation de visite
```

---

## IV. Liste des tâches — par phase

### PHASE 1 — Navigation (impact immédiat, 0 nouvelle feature)

- [ ] P1.1 Réduire la nav grooming à 4 items : Aujourd'hui · Clients · Agenda · Boutique
- [ ] P1.2 Renommer "Accueil" → "Aujourd'hui" dans AdminSidebar
- [ ] P1.3 Masquer de la nav : Marketing · Automations · Loyalty · Vouchers · Wheel · Packs · Abonnements · Campagne-parrainage · Custom-promos · Audit · Deletion-requests · Referral (conditionné shop_type === "grooming")
- [ ] P1.4 Supprimer le bouton "Passer en mode caisse" / "Vue gérant"
- [ ] P1.5 Créer la page hub /admin/boutique avec les 7 cartes de navigation

### PHASE 2 — Fusion GroomingBoard + GroomingDashboard

- [ ] P2.1 Fusionner GroomingBoard et GroomingDashboard en un seul composant
- [ ] P2.2 Timeline du jour en position principale
- [ ] P2.3 KPIs dans un accordéon fermé par défaut en bas de page
- [ ] P2.4 Bandeau signal "N clientes sans RDV depuis 8+ semaines"
- [ ] P2.5 Supprimer heatmap, donut, rétention → déplacer dans Boutique > Insights

### PHASE 3 — Récap de séance (nouvelle page)

- [ ] P3.1 Créer la route /admin/session/[appointmentId]
- [ ] P3.2 Zone consignes urgentes (mots-clés d'alerte)
- [ ] P3.3 Zone résumé dernière séance
- [ ] P3.4 Zone suggestions algo avec "phrase à dire" en bulle discrète
- [ ] P3.5 Deux états par produit : Proposé / Vendu
- [ ] P3.6 Zone notes de séance + prix de la prestation
- [ ] P3.7 Bouton unique "Valider et envoyer l'email"
- [ ] P3.8 Persistance du brouillon si quitte sans valider
- [ ] P3.9 Depuis Aujourd'hui : tap RDV en cours → /admin/session/[id]
- [ ] P3.10 Depuis Agenda : panneau latéral → bouton "Ouvrir le récap"

### PHASE 4 — Clients (intelligence layer)

- [ ] P4.1 Restructurer la liste en 4 sections : Aujourd'hui · À rappeler · Anniversaires · Toutes
- [ ] P4.2 Section "Aujourd'hui" : clientes avec RDV ce jour + statut
- [ ] P4.3 Section "À rappeler" : sans RDV depuis > 8 semaines, triées par durée d'absence
- [ ] P4.4 CTA inline Envoyer message sur chaque carte "À rappeler" → modal reengagement
- [ ] P4.5 Section "Anniversaires" : animaux avec anniversaire dans les 7 jours
- [ ] P4.6 CTA inline Envoyer un cadeau → modal pré-rempli template anniversaire animal

### PHASE 5 — Fiche client (redesign briefing)

- [ ] P5.1 Restructurer : Signaux → Animal + Dernière séance → Suggestion → Notes → Bons → Historique
- [ ] P5.2 Supprimer Indice de valeur, Évolution du panier, Préférences style pour shop_type === "grooming"
- [ ] P5.3 Ajouter résumé dernière séance sous la fiche animal
- [ ] P5.4 Afficher la suggestion algo directement dans la fiche
- [ ] P5.5 Remplacer les 4 CTA par 2 : Envoyer un message (primary) + Planifier un RDV (secondary)
- [ ] P5.6 Envoyer un message → modal inline avec 3 templates
- [ ] P5.7 Planifier un RDV → modal Agenda pré-rempli avec date suggérée
- [ ] P5.8 Déplacer vers menu ··· : Code parrainage · Créer bon sur-mesure · Supprimer le compte

### PHASE 6 — Boutique > Messages (fusion Marketing + Automations)

- [ ] P6.1 Créer /admin/boutique/messages avec deux onglets : Automatique / Manuel
- [ ] P6.2 Onglet Automatique = contenu actuel d'Automations
- [ ] P6.3 Onglet Manuel = contenu actuel de Marketing
- [ ] P6.4 Rediriger /admin/automations et /admin/marketing

### PHASE 7 — Boutique > Réglages (consolidation RGPD)

- [ ] P7.1 Ajouter onglet "Données & RGPD" dans settings
- [ ] P7.2 Intégrer DeletionPendingList dans cet onglet
- [ ] P7.3 Intégrer AuditLog dans cet onglet
- [ ] P7.4 Rediriger /admin/deletion-requests et /admin/audit

### PHASE 8 — Panneau latéral Agenda (briefing intégré)

- [ ] P8.1 Ajouter zone "Briefing animal" dans le panneau détail RDV
- [ ] P8.2 Remplacer "Chien prêt — compte-rendu" par "Ouvrir le récap de séance"
- [ ] P8.3 Supprimer switch de mode dans l'agenda

### PHASE 9 — Modal "Envoyer un message" contextuel

- [ ] P9.1 Créer composant <SendMessageModal> standalone
- [ ] P9.2 Props : customerId, templateHint, petName
- [ ] P9.3 3 chips de templates pré-remplis + champ objet + champ message avec variables
- [ ] P9.4 POST vers /api/admin/marketing/send (infra existante)
- [ ] P9.5 Brancher sur : Fiche client · Carte "À rappeler" · Carte "Anniversaire"

### PHASE 10 — Boutique > Insights

- [ ] P10.1 Créer /admin/boutique/insights
- [ ] P10.2 Déplacer depuis dashboards : Heatmap · Donut · Rétention · Top spenders
- [ ] P10.3 Ajouter : Produits les plus recommandés · Taux de conversion recommandation→vente

---

## V. Ordre d'exécution

| Phase | Priorité | Résultat visible |
|-------|----------|-----------------|
| P1 — Navigation | 🔴 Now | Immédiat |
| P2 — Fusion dashboard | 🔴 Now | Immédiat |
| P4 — Clients intelligence | 🔴 Now | Immédiat |
| P5 — Fiche client briefing | 🔴 Now | Immédiat |
| P3 — Récap de séance | 🟠 Semaine 1 | Core feature |
| P9 — Modal message contextuel | 🟠 Semaine 1 | Core feature |
| P8 — Agenda panneau briefing | 🟠 Semaine 1 | Fluidité |
| P6 — Fusion Messages | 🟡 Semaine 2 | Architecture |
| P7 — Réglages RGPD | 🟡 Semaine 2 | Architecture |
| P10 — Insights | 🟢 Semaine 3 | Analytics |
