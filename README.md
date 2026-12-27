# Oriolix

A web application for annotating bird songs. Users upload recordings to projects, share the projects with others and
mark what they hear and see in the spectrogram.

## Architecture

| Part | Folder | Built with |
|---|---|---|
| Web application (API, account pages) | `src/AnnotationService/WebApp.API` | .NET 10, EF Core, ASP.NET Core Identity |
| User interface | `src/AnnotationService/WebApp.API/ClientApp` | React 19, TypeScript, Vite, RTK Query, MUI |
| Worker | `src/python-worker` | Python 3.13, librosa, TensorFlow |

They work together with MariaDB, RabbitMQ and ClamAV:

1. The web application scans an upload with ClamAV, stores it and publishes an event through RabbitMQ.
2. The worker computes the spectrogram, writes it next to the recording and answers with an event.
3. The web application serves sections of the spectrogram in the size that the browser shows.

The worker only talks to RabbitMQ and to the `uploads` folder, which it shares with the web application.

Users sign in with a cookie on the same origin. Every write also has to send the token from `GET /api/account/session`
in the header `X-XSRF-TOKEN`.

The database, extracted before the tables of IdentityServer were removed:

<img src="assets/images/db-view.png" width="300" alt="Database diagram"/>

## Development

You need the .NET SDK 10, Node.js 22.22 or later, Python 3.13, and MariaDB, RabbitMQ and ClamAV on their default ports.
`appsettings.json` contains the credentials that are used for development.

```shell
# Web application and user interface. Opens on https://localhost:44493
cd src/AnnotationService/WebApp.API
dotnet run

# Worker. AUDIO_BASE_DIR must be the folder that the web application writes to
cd src/python-worker
pip install -r requirements-dev.txt
AUDIO_BASE_DIR=../AnnotationService/WebApp.API/Uploads python -m worker
```

The web application creates and updates the database when it starts. Mails are written to the folder `mails`.

### Tests

```shell
(cd src/AnnotationService && dotnet test --project WebApp.API.Tests -p:SkipSpa=true)
(cd src/AnnotationService/WebApp.API/ClientApp && npm ci && npm run lint && npm test && npm run build)
(cd src/python-worker && python -m pytest)
```

### Database changes

```shell
cd src/AnnotationService
dotnet tool restore
dotnet ef migrations add <Name> --project WebApp.API
```

### Neural networks

Uploading networks and classifying recordings with them is not offered to users so far. To try it, set
`VITE_CLASSIFICATION=true` when starting or building the user interface, or `classification=true` for Docker.

A network only gives useful results if the worker prepares recordings the way they were prepared for its training. Set
`N_FFT`, `SPEC_OVERLAP` and `N_MELS` of the worker accordingly. `src/python-worker/worker/settings.py` lists all
settings.

## Deployment

Docker Compose runs everything on a single server.

### 1. Create a certificate

It encrypts the keys that protect the login cookies.

```shell
mkdir certs
openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj "/CN=oriolix" -keyout certs/private.key -out certs/public.cer
openssl pkcs12 -export -in certs/public.cer -inkey certs/private.key -out certs/data-protection-cert.pfx
rm certs/public.cer certs/private.key
```

### 2. Create a file with settings

Name it `.env.dev`, `.env.stage` or `.env.prod`. Do not commit it.

```dotenv
mariaRootPassword=<the root password of the database>
appUser=<the database user of the application>
appUserPassword=<their password>

rabbitUser=<the RabbitMQ user>
rabbitPwd=<their password>

adminMail=<mail address of the first administrator>
adminPassword=<their password>

dataProtectionCertPassword=<password of data-protection-cert.pfx>

# Sending mails (stage and prod)
smtpHost=<outbound mail server>
smtpPort=587
smtpDeliveryMethod=Network
smtpFromEmail=<mail address>
smtpFromName=Annotation Support
smtpUserName=<user name>
smtpPassword=<password>

# Writing mails to a folder instead (dev)
# smtpDeliveryMethod=SpecifiedPickupDirectory
# smtpPickupDirectoryLocation=mails
# smtpFromEmail=support@annotation.de

# Optional: preparation of recordings for neural networks
# nFft=2048
# specOverlap=75
# nMels=256
```

### 3. Start

Replace `{env}` with `dev`, `stage` or `prod`:

```shell
docker compose -f docker-compose.yml -f docker-compose.{env}.yml --env-file .env.{env} up -d --build
```

- `dev` serves the application on http://localhost:5000
- `stage` starts an nginx proxy for https://oriolix.local, with certificates from `shared/nginx/certs`
- `prod` expects a running [nginx-proxy](https://github.com/nginx-proxy/nginx-proxy) in the Docker network `nginx-proxy`

The management page of RabbitMQ is only reachable from the server itself, on port 8080.

The web application trusts the `X-Forwarded-*` headers of whoever connects to it. Do not expose it without a proxy.

### Upgrading from the version with IdentityServer

1. **Make a backup of `mariadb-data` and `uploads`.** MariaDB changes from 10.5 to 11.8 and upgrades its data when it
   starts. That cannot be undone. The tables of IdentityServer are removed.
2. Stop the old containers and move `rabbit-mq-data` away. RabbitMQ 4 cannot always read the data of version 3. It only
   holds events that have not been processed yet, so wait until all uploads are finished.
3. Add `adminMail`, `adminPassword`, `rabbitUser` and `rabbitPwd` to the settings if they are missing. Remove
   `is4certPassword` and `certs/identity-server-cert.pfx`.
4. Everybody has to sign in again.
