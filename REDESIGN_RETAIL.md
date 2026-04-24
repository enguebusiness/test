# Redesign Retail — Plan d'implémentation

## Objectif
Passer de 10+ écrans à 5+1 pour le côté boutique retail.
Nav cible : Dashboard, Clients, Segments, Campagnes, Modèles + Réglages.

## Phase 1 — Nav + Sidebar
- [ ] Modifier `AdminSidebar.tsx` : nouvelle nav retail (5+1 items)
- [ ] Créer les pages stub pour Segments, Campagnes, Modèles
- [ ] Rediriger les anciens chemins (marketing → campagnes, automations → campagnes, vouchers → campagnes, wheel → campagnes, referral → campagnes)
- [ ] Supprimer Promos custom de la nav
- [ ] Cacher Audit de la nav (accessible via Réglages)
- [ ] Intégrer RGPD dans Réglages
- [ ] Ajuster les numéros de section dans settings/page.tsx

## Phase 2 — Segments dynamiques
- [ ] Migration : table `segments` (id, shop_id, name, type, rules JSONB, auto_update bool, customer_count int)
- [ ] Seed : 6 segments par défaut à la création d'un shop retail (Nouveau, Actif, VIP, À relancer, Perdu, Gros panier)
- [ ] Moteur RFM : fonction `computeSegments(shopId)` qui recalcule les segments dynamiques
  - Nouveau : 1er achat < 30 jours
  - Actif : ≥ 3 visites sur 90 jours
  - VIP : montant cumulé > seuil configurable (défaut 300€)
  - À relancer : aucune visite depuis 45 jours
  - Perdu : aucune visite depuis 120 jours
  - Gros panier : panier moyen > seuil configurable
- [ ] Cron ou calcul on-demand pour refresh segments
- [ ] API GET /api/admin/segments : liste les segments avec customer_count
- [ ] API GET /api/admin/segments/[id]/customers : liste les clients d'un segment
- [ ] Page `/admin/segments` : affiche les segments avec nombre de clients, règle principale
- [ ] Champ `segment_ids` sur customers (dénormalisé) ou calcul à la volée

## Phase 3 — Campagnes unifiées
- [ ] Migration : table `campaigns` (id, shop_id, name, type, objective, segment_id, offer JSONB, channels TEXT[], timing JSONB, status, stats JSONB, created_at)
  - type : 'ponctuelle' | 'automatique'
  - objective : 'fideliser' | 'reactiver' | 'promouvoir' | 'recompenser' | 'anniversaire' | 'parrainage' | 'roue'
  - status : 'draft' | 'scheduled' | 'active' | 'paused' | 'completed'
  - channels : ['email', 'apple_wallet', 'google_wallet']
  - timing : { immediate: bool, scheduled_at: string, trigger: string, trigger_value: number }
  - offer : { title, message, code, discount_type, discount_value, valid_from, valid_to }
  - stats : { sent, opened, clicked, redeemed, revenue_cents }
- [ ] Wizard campagne en 6 étapes : Objectif → Audience (segment) → Offre → Canal → Timing → Résumé
- [ ] Page `/admin/campagnes` : liste campagnes avec statut, segment, stats
- [ ] Fusionner la logique existante :
  - Marketing (scheduled_campaigns) → campagne ponctuelle
  - Automations (automation_configs) → campagne automatique
  - Roue cadeaux → campagne type 'roue'
  - Parrainage → campagne type 'parrainage'
  - Récompenses fidélité → campagne type 'recompenser' auto
- [ ] Page `/admin/modeles` : templates email + wallet + bibliothèque offres
- [ ] Panneau résumé fixe dans le wizard (segment, volume, canal, date, offre, pression marketing)

## Phase 4 — Dashboard enrichi (après phases 1-3)
- [ ] Refonte dashboard retail :
  - KPI : clients actifs, à relancer, récompenses débloquées, CA fidélité
  - "À faire aujourd'hui" : clients à relancer, récompenses à envoyer
  - Campagnes en cours : statut + stats
  - Alertes : "Aucun scénario anniversaire actif", "Segment VIP sans campagne"
  - Segments chauds : VIP, Inactifs 30j, Gros paniers (liens directs)

## Fichiers principaux à modifier
- `app/(admin)/AdminSidebar.tsx` — nav retail
- `app/(admin)/dashboard/page.tsx` — dashboard retail
- `app/(admin)/customers/[customerId]/page.tsx` — fiche client enrichie
- `app/(admin)/settings/page.tsx` — intégrer RGPD + cacher audit
- Pages à créer : segments, campagnes, modeles

## Fichiers à supprimer/archiver
- `app/(admin)/custom-promos/` — supprimé
- `app/(admin)/audit/` — déplacé dans réglages (accessible mais caché)

## Contrainte
- Ne PAS toucher au côté grooming — la nav grooming reste inchangée
- Les anciennes routes doivent rediriger (pas de 404)
- Les tables existantes (scheduled_campaigns, automation_configs, reward_rules, vouchers) restent en base, la nouvelle couche campaigns les enveloppe
