# restic stores the backups. The database client has to be of the same version as the server.
FROM restic/restic:0.18.1 AS restic

FROM mariadb:11.8
COPY --from=restic /usr/bin/restic /usr/local/bin/restic
COPY backup.sh /usr/local/bin/backup
ENTRYPOINT ["backup"]
CMD ["schedule"]
