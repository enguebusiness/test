#!/usr/bin/env bash
# Backup chiffré des bases SQLite (une par shop + superadmin)
#
# Usage :
#   backup.sh                    # sauvegarde dans BACKUP_DIR (défaut: /var/data/backups)
#   backup.sh /chemin/destination
#
# Prérequis :
#   - gpg installé, clé publique BACKUP_GPG_KEY importée
#   - Variables d'environnement : DB_DIR, SUPERADMIN_DB, BACKUP_GPG_KEY
#
# Le backup produit : backups/YYYY-MM-DDTHH-MM-SS.tar.gz.gpg
# Pour restaurer :
#   gpg --decrypt backup.tar.gz.gpg | tar xz -C /var/data/restore/

set -euo pipefail

DB_DIR="${DB_DIR:-/var/data/recurrence/shops}"
SUPERADMIN_DB="${SUPERADMIN_DB:-/var/data/superadmin.db}"
BACKUP_DIR="${1:-${BACKUP_DIR:-/var/data/backups}}"
GPG_KEY="${BACKUP_GPG_KEY:?Variable BACKUP_GPG_KEY requise (fingerprint ou email de la clé GPG)}"

TIMESTAMP=$(date -u +"%Y-%m-%dT%H-%M-%S")
ARCHIVE="${BACKUP_DIR}/${TIMESTAMP}.tar.gz.gpg"

mkdir -p "$BACKUP_DIR"

# Snapshot cohérent via sqlite3 .backup (copie à chaud, safe en mode DELETE)
TMPDIR=$(mktemp -d)
trap 'rm -rf "$TMPDIR"' EXIT

echo "[backup] Copie superadmin…"
if [[ -f "$SUPERADMIN_DB" ]]; then
  sqlite3 "$SUPERADMIN_DB" ".backup ${TMPDIR}/superadmin.db"
fi

echo "[backup] Copie des shops…"
mkdir -p "${TMPDIR}/shops"
if [[ -d "$DB_DIR" ]]; then
  for dbfile in "${DB_DIR}"/*.db; do
    [[ -f "$dbfile" ]] || continue
    name=$(basename "$dbfile")
    sqlite3 "$dbfile" ".backup ${TMPDIR}/shops/${name}"
  done
fi

echo "[backup] Compression + chiffrement GPG…"
tar -czf - -C "$TMPDIR" . \
  | gpg --batch --yes \
        --trust-model always \
        --encrypt --recipient "$GPG_KEY" \
        --output "$ARCHIVE"

SIZE=$(du -sh "$ARCHIVE" | cut -f1)
echo "[backup] OK → ${ARCHIVE} (${SIZE})"

# Rotation : supprimer les backups de plus de 30 jours
find "$BACKUP_DIR" -name "*.tar.gz.gpg" -mtime +30 -delete
echo "[backup] Rotation effectuée (>30 jours supprimés)"
