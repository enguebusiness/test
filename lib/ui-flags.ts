/**
 * UI Feature flags — contrôle la visibilité des fonctionnalités dans l'interface.
 * Pour réactiver une fonctionnalité, passer le flag à `true` et redéployer.
 */
export const UI_FEATURES = {
  /** Google Wallet, Apple Wallet, carte de fidélité sur téléphone */
  wallet: false,
  /** Notifications web push (PWA / service worker) */
  webPush: false,
} as const;
