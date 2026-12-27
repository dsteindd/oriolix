#!/bin/bash
# Backs up the database and the uploads into an encrypted restic repository.
#   schedule   every day at BACKUP_TIME (default)
#   run        now
#   restore    replaces the database and the uploads with the latest or the given snapshots
# Everything else is handed to restic, for example "snapshots".
set -euo pipefail

export RESTIC_CACHE_DIR=/tmp/restic
database=(--host="$DB_HOST" --user=root)
export MYSQL_PWD=$DB_ROOT_PASSWORD

prepare() {
    # Only a repository that does not exist yet is created. Exit code 10 means exactly that.
    local code=0
    restic cat config > /dev/null || code=$?
    if [ "$code" = 10 ]; then restic init; elif [ "$code" != 0 ]; then return "$code"; fi
}

run() {
    prepare
    # Locks that a killed backup left behind. Those of running ones stay.
    restic unlock
    # The database comes first: every file it knows is in the uploads by then. restic discards the snapshot if the
    # dump fails.
    restic backup --host oriolix --tag database --stdin-filename database.sql --stdin-from-command -- \
        mariadb-dump "${database[@]}" --single-transaction --routines --add-drop-database --databases "$DB_NAME"
    restic backup --host oriolix --tag uploads /data/uploads
    restic forget --host oriolix --group-by tags --prune \
        --keep-daily "$KEEP_DAILY" --keep-weekly "$KEEP_WEEKLY" --keep-monthly "$KEEP_MONTHLY"
    # Also reads a part of the stored data, so that a failing disk is noticed before the backup is needed.
    restic check --read-data-subset=1%
    # The web application warns the administrator if this file gets too old.
    touch /status/last-success
    echo "Backup finished"
}

restore() {
    local database_snapshot=${1:-latest} uploads_snapshot=${2:-latest}
    # Checked first, because a wrong snapshot must not leave half of the data behind.
    restic ls --host oriolix --tag database "$database_snapshot" /database.sql > /dev/null
    restic ls --host oriolix --tag uploads "$uploads_snapshot" /data/uploads > /dev/null

    restic restore --host oriolix --tag uploads "$uploads_snapshot" --target / --include /data/uploads --delete
    restic dump --host oriolix --tag database "$database_snapshot" /database.sql | mariadb "${database[@]}"
    echo "Restored"
}

schedule() {
    trap 'exit 0' TERM INT
    while true; do
        local next
        next=$(date -d "today $BACKUP_TIME" +%s)
        if [ "$next" -le "$(date +%s)" ]; then next=$(date -d "tomorrow $BACKUP_TIME" +%s); fi
        echo "Next backup: $(date -d "@$next")"
        sleep $((next - $(date +%s))) & wait $!
        # A process of its own, because "set -e" does not work within a condition.
        "$0" run || echo "The backup failed" >&2
    done
}

case ${1:-schedule} in
    schedule | run | restore) "$@" ;;
    *) exec restic "$@" ;;
esac
