*This project has been created as part of the 42 curriculum by mcarepa-, hugo-mar, pesilva-, raamorim, dsteiger.*

# 42Bet

## Description

**42Bet** is a real-time crypto price prediction game with a community
forum. Players bet a virtual currency (**T€**) on whether the price of **Bitcoin**
or **Ethereum** will go **up** or **down** in the next 60 seconds. Prices come
live from the Kraken exchange, and the server records the prices and settles
every bet. A forum lets players discuss, with automatic and manual moderation.

The goal of the project, the last one of the 42 Common Core, is to build a
complete web application as a team: frontend, backend and database, secure by
default, deployed with a single command, and observable in production.

### Key features

- **Accounts**: registration with username, email and password, login with
  the username or the email and the password (JWT sessions, bcrypt-hashed
  passwords), profile with avatar, password change, and roles (user,
  moderator, administrator). Every form is validated in the browser and again
  by the server.
- **Live prices**: BTC and ETH prices from the Kraken WebSocket API, pushed to
  every open browser in real time with Socket.IO, on a candlestick chart like
  TradingView's (1 m, 5 m, 15 m and 1 h candles, zoom with the mouse wheel or a
  pinch, drag to move). Each running bet of the player is drawn on the chart
  at its entry price: a green line for UP, a red line for DOWN.
- **Server-side betting engine**: only logged-in players can bet, and only
  whole positive amounts. The server checks every bet, keeps the balance and
  the bets in the database, settles each 60-second bet with the live price and
  pays it; the page only shows the result, which arrives in real time. Safe
  when many users bet at the same time.
- **Forum**: posts and comments, search with filters, sorting and pagination,
  reports, rule-based automatic moderation and a moderation page.
- **Administration**: user list and role management in the application, and a
  public admin API protected by an API key, with rate limiting and Swagger
  documentation.
- **Security**: HTTPS only, ModSecurity web application firewall (OWASP CRS),
  secrets in HashiCorp Vault, validation of every input, rate limiting.
- **Operations**: centralised logs (Elasticsearch, Logstash, Kibana, Filebeat),
  monitoring and alerts (Prometheus, Grafana), health checks, a status page and
  daily database backups.
- **Analytics dashboard**: charts of each player's results (profit, win rate,
  results by coin and direction), filters by period, coin and direction, live
  updates, and CSV, JSON and PDF export.
- **Legal pages**: Privacy Policy and Terms of Service, linked from the footer.

## Instructions

### Prerequisites

- Linux with **Docker Engine** and the **Docker Compose v2** plugin (`docker compose`)
- **GNU make**, **openssl** and **git**
- Ports **80** and **443** free on the machine
- Internet access (Docker images, npm packages and the live prices)
- The latest stable **Google Chrome**

### 1. Configure the environment

```bash
git clone <repository-url> 42Bet
cd 42Bet
cp .env.example .env
```

Then edit `.env` and replace every placeholder (`change_me…`, `your_…`,
`<openssl …>`, `ADMIN_API_KEY_VALUE`) with your own value. Every value must be
written without spaces; random values can be generated with
`openssl rand -hex 32`. `.env` is ignored by git.

| Variable | Used for |
|----------|----------|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | PostgreSQL database |
| `REDIS_PASSWORD` | Redis (rate limiting) |
| `JWT_SECRET` | signing the login tokens |
| `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | administrator account created at the first start |
| `ADMIN_API_KEY` | key of the public admin API (`X-API-Key` header) |
| `GF_SECURITY_ADMIN_USER`, `GF_SECURITY_ADMIN_PASSWORD` | Grafana login |
| `ELASTIC_PASSWORD` | Elasticsearch superuser `elastic` (also the Kibana login) |
| `KIBANA_PASSWORD` | internal `kibana_system` user |
| `XPACK_ENCRYPTEDSAVEDOBJECTS_ENCRYPTIONKEY` | Kibana encryption key, **at least 32 characters** |
| `VAULT_ADDR`, `VAULT_CACERT`, `BACKEND` | internal addresses, keep the defaults |

The secrets are loaded into HashiCorp Vault at startup; the backend reads them
from Vault, not from `.env`.

### 2. Start

```bash
make
```

This creates the TLS certificates (`scripts/setup-certs.sh`), builds the images,
starts every container and waits until they are healthy. Then open
**https://localhost** and accept the self-signed certificate. Log in with
`ADMIN_USERNAME` / `ADMIN_PASSWORD` from `.env`, or create an account.

### Useful commands

| Command | What it does |
|---------|--------------|
| `make` | create the certificates, build and start everything |
| `make down` | stop the containers (data is kept) |
| `make ps` | list the containers and their state |
| `make logs` / `make logs SERVICE=backend` | follow the logs |
| `make exec SERVICE=postgres` | open a shell in a container |
| `make update` | rebuild and restart after a code change, keeping the data |
| `make fclean` | remove this project's containers, volumes, images and certificates (`./backups` is preserved) |
| `make re` | `make fclean` then `make` |

After a reboot of the machine, run `make down` and then `make`: Vault starts
sealed, and this unseals it before the backend starts.

### Other addresses

| Address | What |
|---------|------|
| https://localhost/grafana/ | Grafana dashboards (Grafana login from `.env`) |
| https://localhost/kibana/ | Kibana logs (user `elastic`, `ELASTIC_PASSWORD`) |
| https://localhost/status | status page |
| https://localhost/health | backend health check (JSON) |
| https://localhost/api/admin/docs | Swagger documentation of the public admin API |

### Tests

- `bash scripts/tests/test-public-api.sh`: tests the public admin API (asks for the API key).
- `bash scripts/tests/test-bets.sh`: tests the betting engine end to end (about 75 seconds).
- `bash scripts/tests/test-analytics.sh`: tests the analytics endpoint and the real-time socket (about 10 seconds).
- `bash scripts/tests/test-users.sh`: tests the account rules: usernames, login with the email, and avatars (about 10 seconds).
- `bash scripts/tests/test-forum.sh`: tests that ordinary sentences pass the WAF in the forum while attacks are still refused, and the date filter (about 5 seconds).

nginx allows 10 logins a minute per address, so leave a minute between two
runs of these scripts.

## Team Information


| Member | GitHub | Role(s) | Responsibilities |
|--------|--------|---------|------------------|
| Hugo Dias | `hugo-mar` | Project Manager, Developer | Planning and task distribution; forum, moderation and public admin API |
| Rafael Matos | `1Fr3aK2` | Technical Lead / Architect, Developer | Docker architecture, security (TLS, WAF, Vault), DevOps (ELK, Prometheus, Grafana, backups); reviews and merges pull requests |
| Pedro Silva | `SuVao` | Developer (backend) | NestJS backend, authentication, users and roles, Kraken price feed |
| Duarte Araujo | `dsteiger42` | Product Owner, Developer (frontend) | Product vision and priorities; React interface |
| Miguel Dias | `mcarepa-42` | Developer | Server-side betting engine and its connection to the betting screen, analytics dashboard, project audit and fixes, legal pages, README |

## Project Management

- **Organisation**: the idea and the division of work were decided in meetings
  at school (the first one on 9 June). Each member owns one area: frontend,
  backend core, betting engine, forum and moderation, infrastructure and
  security.
- **Workflow**: one branch per feature or member, pull requests into `dev`,
  reviewed by another member before merging. Changes that touch another
  member's area are announced to that member first and listed in the pull
  request description.
- **Tools**: GitHub (repository, branches, pull requests and reviews) and
  documentation kept in the repository (`docs/` and a README in each backend
  module).
- **Communication**: a team group chat for daily coordination, and regular
  meetings at school.


## Technical Stack

| Layer | Technologies |
|-------|--------------|
| Frontend | React 18, Vite 5, Socket.IO client, TradingView Lightweight Charts (candlestick chart), Recharts (analytics charts), hand-written CSS in two stylesheets (`style.css` and `responsive.css`) |
| Backend | NestJS 10 (TypeScript, Node.js 20), Prisma 6, Passport JWT, bcrypt, class-validator, Socket.IO, Swagger (OpenAPI), prom-client |
| Database | PostgreSQL 16 (application data), Redis (rate-limit counters) |
| Reverse proxy and security | nginx with ModSecurity and the OWASP Core Rule Set 4, HashiCorp Vault |
| Logs | Elasticsearch, Logstash, Kibana 8.19, Filebeat |
| Monitoring | Prometheus, Grafana, nginx / PostgreSQL / Redis exporters |
| Deployment | Docker Compose, GNU make |
| External APIs | Kraken WebSocket API v2 (live prices), Kraken REST API (candles), CoinGecko (price history) |

Why these choices:

- **React** gives a component model the frontend developer already knew, and
  Vite builds and reloads it quickly.
- **NestJS** gives the backend a clear structure (modules, controllers,
  services), and built-in guards, validation pipes and WebSocket gateways, all
  in TypeScript.
- **PostgreSQL** fits relational data with clear links (users, posts,
  comments, reports, bets), and its transactions and row locks make the balance
  safe under concurrent bets.
- **Prisma** gives typed queries and simple migrations; the team chose it over
  TypeORM because its migrations are easier to manage with NestJS.
- **Docker Compose** runs the whole platform (about twenty containers) with
  one command, the same way on every machine.
- **Styling**: plain CSS, written by hand, in two stylesheets: `style.css` says
  how every component looks, and `responsive.css` only adapts the layout to
  phones and tablets. The team chose this over a CSS framework to keep one
  consistent dark theme without extra dependencies; Vite bundles both files
  into one at build time.
- **TradingView Lightweight Charts** draws the candlestick chart: it is the
  open-source library behind TradingView's charts (zoom, scrolling, price
  lines), small and fast because it draws on a canvas.

## Architecture

```mermaid
flowchart LR
    Browser["Browser / Cliente"] -->|HTTPS 443| Nginx["Nginx + ModSecurity WAF"]
    Nginx -->|"/ (React)"| Frontend["Frontend (Nginx static)"]
    Nginx -->|"/auth /users /forum /wallet /api/admin /health /socket.io"| Backend["Backend (NestJS)"]
    Nginx -->|"/grafana/"| Grafana["Grafana (login obrigatório)"]
    Nginx -->|"/kibana/"| Kibana["Kibana (login elastic)"]
    Nginx -->|"/status"| Status["Página estática /status"]
    Nginx -.->|"/prometheus/ -> 404"| Blocked["Bloqueado publicamente"]

    Backend <-->|Lê segredos via AppRole TLS| Vault["HashiCorp Vault (Raft)"]
    Backend <-->|app_user DML| Postgres["PostgreSQL 16"]
    Backend <-->|Rate limit counters| Redis["Redis 8"]
    Grafana -->|Queries internas| Prometheus["Prometheus"]
    Prometheus -->|Scrape| Exporters["Exporters (Nginx, PG, Redis) + Backend"]
    Filebeat["Filebeat"] -->|Logs + WAF audit.log| Logstash["Logstash"]
    Logstash -->|logstash_writer| ES["Elasticsearch (ILM 14d + SLM 30d)"]
    Kibana --> ES
```

Only `nginx` exposes ports `80`/`443` (with `80` redirecting to `443` and `/prometheus` blocked externally); 12 one-shot init containers handle permissions, migrations, Vault unseal, and ELK/Kibana provisioning at startup.

## Database Schema

```mermaid
erDiagram
    User ||--o{ Post : writes
    User ||--o{ Comment : writes
    Post ||--o{ Comment : has
    User ||--o{ Report : files
    User |o--o{ Report : resolves
    User |o--o{ ModerationLog : records
    User ||--o{ Bet : places

    User {
        int id PK
        string username UK
        string email UK
        string password "bcrypt hash"
        int wallet "T€ balance"
        string avatar "optional, image data URL"
        int wins
        int losses
        Role role "USER, MODERATOR or ADMIN"
        datetime createdAt
        datetime updatedAt
    }
    Post {
        int id PK
        string title
        string content
        string status "visible, pending or removed"
        string moderationDecision "approved, flagged or rejected"
        float moderationScore
        string_array moderationReasons
        int authorId FK
        datetime createdAt
        datetime updatedAt
    }
    Comment {
        int id PK
        string content
        string status
        string moderationDecision
        float moderationScore
        string_array moderationReasons
        int postId FK "deleted with its post"
        int authorId FK
        datetime createdAt
        datetime updatedAt
    }
    Report {
        int id PK
        string targetType "post or comment"
        int targetId
        string reason
        string status "pending or resolved"
        string resolution
        int reporterId FK
        int moderatorId FK "optional"
        string moderatorNote
        datetime reviewedAt
        datetime createdAt
        datetime updatedAt
    }
    ModerationLog {
        int id PK
        int reportId "optional"
        string targetType
        int targetId
        string action
        string reason
        int moderatorId FK "optional"
        datetime createdAt
    }
    Bet {
        int id PK
        string coin "BTC or ETH"
        string direction "up or down"
        int amount "stake in T€"
        float entryPrice
        float exitPrice
        string status "active, won, lost or refunded"
        int payout
        datetime expiresAt
        datetime settledAt
        datetime createdAt
        int userId FK "deleted with its user"
    }
```

- **User** is at the centre: it writes posts and comments, files reports,
  resolves them when it is a moderator, and places bets. `username` and `email`
  are unique; the password is only stored as a bcrypt hash.
- **Post → Comment**: a post has many comments, deleted with the post.
- **Report** points to the reported post or comment with `targetType` and
  `targetId`; `moderatorId` stays empty until a moderator resolves it.
- **ModerationLog** keeps the history of every moderation action.
- **Bet** belongs to one user. Its `status` goes from `active` to `won`, `lost`
  or `refunded` when the server settles it.

The schema is in `backend/prisma/schema.prisma` and every change is a migration
in `backend/prisma/migrations/`, applied automatically at startup.

## Features List


| Feature | Description | Member(s) |
|---------|-------------|-----------|
| Registration and login | Registration with username, email and password; login with the username or the email (JWT); usernames of 3 to 20 letters, digits, `_`, `.` or `-`; brute-force protection (5 failed attempts per 30 minutes) | Pedro (backend), Duarte (frontend), Miguel (login with the email, username rules) |
| Profile and settings | Change username, avatar and password; pictures of up to 10 MB are shrunk to 256 x 256 in the browser before being sent | Pedro, Duarte, Miguel (avatar checks) |
| Roles and administration | Roles user / moderator / administrator; admin page to list users and change roles | Pedro, Duarte |
| Live prices | BTC and ETH from the Kraken WebSocket API, broadcast to every browser with Socket.IO | Pedro (backend), Duarte (frontend) |
| Candlestick chart | TradingView-style chart: candles from Kraken (`GET /crypto/:coin/candles`), 1 m to 1 h candles, zoom and scrolling, live last candle, and a green (UP) or red (DOWN) line at the entry price of each running bet | Miguel |
| Betting engine | Only logged-in players can bet, and only whole positive amounts; balance and bets in the database; 60-second bets settled by the server with live prices; atomic balance updates; results and balance pushed to the page in real time; history | Miguel (backend and its connection to the betting screen), Duarte (betting screen) |
| Analytics dashboard | Cumulative profit, profit by day, results, and win rate by coin and direction; filters by period, coin and direction; live updates through a per-user socket; CSV, JSON and PDF export | Miguel |
| Forum | Posts, comments, editing and deleting your own content, search with filters, sorting and pagination | Hugo (backend), Duarte (frontend) |
| Moderation | Reports, rule-based automatic moderation (scam, spam and abuse patterns), moderators' review of reports and held content, moderation log | Hugo (backend), Duarte (frontend) |
| Public admin API | 8 endpoints (users, roles, reports, moderation, posts) with an API key, rate limiting (nginx and Redis) and Swagger documentation | Hugo, Rafael |
| HTTPS and reverse proxy | nginx with TLS, HTTP to HTTPS redirection, WebSocket proxying, rate limits | Rafael |
| Web application firewall | ModSecurity with the OWASP CRS at paranoia level 2, with exclusions limited to specific fields | Rafael, Miguel |
| Secrets management | HashiCorp Vault in server mode with TLS and AppRole; the backend reads its secrets from Vault | Rafael |
| Logs | Elasticsearch, Logstash, Kibana and Filebeat; logs deleted after 14 days, daily snapshots kept 30 days | Rafael, Miguel |
| Monitoring | Prometheus, exporters, Grafana dashboard, alert rules | Rafael, Miguel |
| Health and backups | Health checks, status page, daily PostgreSQL backups kept 7 days, disaster recovery procedure | Rafael |
| Legal pages | Privacy Policy and Terms of Service written for the application, linked from the footer | Miguel |
| Responsive layout and accessibility | Every page works on phones (390 px) and tablets; labelled form fields; no errors or warnings in the browser console | Duarte (design), Miguel (phone and tablet rules, labels) |

## Modules


| # | Module | Category | Type | Points | Member(s) |
|---|--------|----------|------|--------|-----------|
| 1 | Use a framework for both the frontend and the backend | Web | Major | 2 | Duarte, Pedro, Hugo, Miguel |
| 2 | Real-time features using WebSockets | Web | Major | 2 | Pedro, Duarte, Miguel |
| 3 | Public API with an API key, rate limiting and documentation | Web | Major | 2 | Hugo, Rafael |
| 4 | WAF / ModSecurity (hardened) and HashiCorp Vault | Cybersecurity | Major | 2 | Rafael, Miguel |
| 5 | Log management with ELK | Devops | Major | 2 | Rafael, Miguel |
| 6 | Monitoring with Prometheus and Grafana | Devops | Major | 2 | Rafael, Miguel |
| 7 | Use an ORM for the database | Web | Minor | 1 | Pedro, Hugo, Miguel |
| 8 | Advanced search with filters, sorting and pagination | Web | Minor | 1 | Hugo, Duarte |
| 9 | Health check and status page, automated backups and disaster recovery | Devops | Minor | 1 | Rafael |
| 10 | Advanced analytics dashboard with data visualization | Data and Analytics | Major | 2 | Miguel |
| | **Total** | | | **17** | |

The minimum is 14 points; the 3 extra points count as bonus (at most 5). Not claimed because
they are not complete: user interaction (needs chat and friends), standard user
management (needs friends and online status), advanced permissions, languages, additional browsers,
and content moderation AI (our moderation is rule-based, not AI).

### Why we chose each module and how it is implemented

1. **Frameworks (React + NestJS)**: both give a structure the whole team can
   follow. The frontend is a React application (`frontend/`); the backend is a
   NestJS application split into modules (`backend/src/`: auth, users, crypto,
   bets, analytics, forum, moderation, public-api, health, metrics, vault).
2. **Real-time WebSockets**: prices are the heart of the game. `KrakenService`
   keeps a WebSocket connection to Kraken (reconnecting after 5 seconds if it
   drops) and emits every ticker; `CryptoGateway` broadcasts it to all browsers
   with one Socket.IO event, and the Socket.IO client reconnects by itself. A
   second namespace, `/bets`, checks the login token and tells each user, in a
   room of their own, when one of their bets is placed or settled.
3. **Public API**: lets administrators and scripts manage users, reports and
   posts without the interface. `backend/src/public-api` exposes 8 endpoints
   under `/api/admin` (GET, POST, PUT, PATCH and DELETE), checks the
   `X-API-Key` header, limits requests in nginx and in Redis, and documents
   everything with Swagger at `/api/admin/docs`. `scripts/tests/test-public-api.sh`
   tests it.
4. **WAF and Vault**: every request goes through ModSecurity with the OWASP
   CRS at paranoia level 2; the few exclusions (avatar upload, PromQL queries
   of Grafana and Prometheus) only cover the exact fields that need them.
   Vault runs in server mode with TLS; `vault_init` initialises and unseals it,
   stores the secrets and gives the backend an AppRole with a read-only policy.
5. **ELK**: Filebeat collects the container logs and the ModSecurity audit log,
   Logstash parses them, Elasticsearch stores them with an ILM policy (deleted
   after 14 days, daily snapshots kept 30 days) and Kibana shows them behind a
   login with pre-provisioned data views (`42bet-logs-*`, `waf-audit-*`) and
   the **42Bet logs** dashboard (`kibana_dashboards_init`). Logstash writes with
   a dedicated user that only has the permissions it needs.
6. **Prometheus and Grafana**: Prometheus scrapes the backend (requests and
   latency per route) and the nginx, PostgreSQL and Redis exporters, with alert
   rules for each service being down. Grafana, behind a login, shows the
   provisioned dashboard.
7. **ORM**: Prisma describes the schema, generates typed queries and versions
   every change as a migration applied at startup.
8. **Advanced search**: the forum search combines text, author and date
   filters, sorting by date or title, and pagination.
9. **Health, status page and backups**: `/health` checks the database, Redis,
   Vault and Elasticsearch; `/status` shows it as a page; a container dumps PostgreSQL every
   day and keeps 7 days; `docs/backup-scripts/Disaster-Recovery.md` explains how
   to restore.
10. **Analytics dashboard**: a trading game lives on its results, and the
    subject suggests this module for a trading simulator.
    `GET /users/me/analytics` (`backend/src/analytics`) computes the figures for
    the chosen period, coin and direction. The page at `#/analytics` (Analytics
    button in the navbar) draws 4 Recharts charts with tooltips and data
    tables, reloads when the `/bets` socket says a bet changed, and exports
    CSV, JSON and a PDF report written without a PDF library.
    `scripts/tests/test-analytics.sh` tests it.

## Individual Contributions


### Hugo Dias

- Forum module: posts, comments, search with filters, sorting and pagination.
- Moderation: reports, rule-based automatic moderation, manual review and moderation log.
- Public admin API with API key, rate limiting and Swagger documentation; its test script.
- Prisma schema and migrations for the forum and the roles; code reviews.
- Challenges:
  - Integrating JWT authentication, role-based permissions and ownership checks across forum endpoints, ensuring users can only modify their own content while moderators have the necessary privileges.
  - Implementing automatic and manual moderation while maintaining consistent content statuses, report handling and an auditable moderation history.
  - Securing the public admin API with API key authentication, Redis-based rate limiting and Swagger documentation, while integrating it into the existing NestJS architecture.

### Rafael Matos

- **Docker Compose Architecture, Container Hardening & Lifecycle**:
  - Multi-container architecture (`42Bet`), network isolation (`bridge`), persistent volumes, and deterministic service lifecycle management via `Makefile`.
  - Automated one-shot initialization and migration pipeline: `backend_migrate`, `backend_seed`, `postgres_app_user_init`, `prometheus-init`, `vault-data-init`, `vault-keys-init`, `vault-approle-init`, `elasticsearch_backups_init`, `modsec-audit-init`, `kibana_user_init`, `kibana_dashboards_init`, `elasticsearch_ilm_init`.
  - Universal container privilege hardening: Enforced `security_opt: [no-new-privileges:true]` across 100% of Compose services (29 of 29), including all 6 ephemeral init containers, preventing privilege escalation through `setuid`/`setgid` binaries.
  - Disaster recovery preservation: Updated `make fclean` to preserve `./backups` so routine developer cleanups do not destroy automated PostgreSQL dumps and Elasticsearch snapshots.
- **Nginx Reverse Proxy & ModSecurity WAF (OWASP CRS)**:
  - TLS termination (HTTPS with TLS 1.2/1.3), defensive security headers (HSTS, CSP, X-Frame-Options, X-Content-Type-Options), version suppression with `server_tokens off;`, and backend technology suppression with `proxy_hide_header X-Powered-By;`.
  - Dynamic DNS resolution: Configured `resolver 127.0.0.11 valid=10s` with variable-based `proxy_pass` to prevent stale IP lookups during container recreations.
  - Dedicated WebSocket proxy configurations: `/socket.io/` (real-time trading and Kraken feeds) and `/grafana/api/live/` (dedicated Grafana Live WebSocket proxy with 3600s timeouts, eliminating 400 errors and audit log flooding).
  - Content-Security-Policy: Configured and hardened; removed `'unsafe-eval'` following frontend transition to production build.
  - WAF Tuning (OWASP CRS Paranoia Level 2): Surgical exclusions in `before-crs.conf` (avatar base64, PromQL, Grafana userstorage, Kibana login `currentURL`, Kibana session `sid`, Kibana Referer) and removed outbound response rule `950100` so upstream `5xx` server exceptions are preserved with accurate HTTP semantics (`500`, `502`, `503`) rather than masquerading as `403 Forbidden`.
  - **Zero Inline Rules Architecture**: Migrated all legacy inline ModSecurity rules (Kibana rule `1000012` and Socket.IO rule `1000013`) into `before-crs.conf` and hardened regexes with `^/+` to normalize raw `REQUEST_URI` slashes matching Nginx path routing.
  - Public health endpoint hardening: Refactored `/health/status` to group services into `core` and `monitoring` while returning `200`, hiding internal system topology; created independent static `/status` HTML page served directly by Nginx.
- **HashiCorp Vault (Production Mode, AppRole & Secrets Management)**:
  - Migrated Vault from dev-mode to production with persistent Raft storage and internal TLS (`https://vault:8200`).
  - Enabled `disable_mlock = false` with `IPC_LOCK` capability and unlimited `memlock` ulimit to prevent secrets in RAM from swapping to host disk.
  - AppRole authentication: Runtime secret injection (`DATABASE_URL`, `REDIS_URL`, JWT secret, Admin credentials, Elasticsearch monitor credentials) directly into Node.js process memory without secrets in `.env` files, container environments, or images; `secret_id_ttl=0` to eliminate 24h credential expiration.
  - Idempotent Shamir init and unseal (`vault-init.sh`) with 5 shares (threshold 3); automated revocation of the root token after initial bootstrap for strict least privilege.
  - Unsealed healthcheck validation (`CMD vault status`) and resolution of startup ordering deadlock via `service_started` on `vault_init`, preventing `backend` from booting against a sealed Vault.
- **Database Security & Least Privilege**:
  - Multi-tier least privilege in PostgreSQL: Idempotent provisioning (`postgres_app_user_init`) of `app_user` with restricted DML privileges (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) and `ALTER DEFAULT PRIVILEGES` for future migrations, removing superuser access from backend runtime and isolating DDL migrations to `backend_migrate`.
  - Dedicated monitoring role: Created `postgres_exporter` user granted PostgreSQL native `pg_monitor` role, providing full server performance visibility with zero access to application tables.
- **Brute-Force & Rate Limiting Hardening**:
  - Dual-layer rate limiting: Leaky bucket IP limiting at Nginx (5 zones: `/auth`, `/api/admin`, `/forum`, `/health`, `/wallet`) and account-level limiting in NestJS + Redis.
  - Resolved account-based brute-force bypass (Finding S1): Implemented account-level Redis counter keyed on canonical `user.id`, preventing attackers from evading lockout by alternating between email and username; SHA-256 hashed keys for non-existent users to avoid storing plaintext emails in Redis.
- **Monitoring, Centralized Logging & Disaster Recovery (Prometheus, Grafana, ELK)**:
  - Prometheus hardening: Removed unauthenticated public access (returns `404` through Nginx); all queries proxied securely via authenticated Grafana with `access: proxy`.
  - Provisioned Grafana dashboards (`infra-status.json`), metrics exporters (`nginx_exporter`, `postgres_exporter`, `redis_exporter`, backend metrics), and alert rules (`alert.rules.yml`).
  - Elastic Stack (ELK): Centralized logging with Filebeat (project-scoped Docker autodiscover filtering strictly on 42Bet compose labels and ModSecurity audit log), Logstash pipeline parsing ModSecurity audit logs (Ruby filter extracting `ruleId`, `anomaly_score`, and severity), and single-node replica optimization (`number_of_replicas: 0`).
  - Log Retention & Archiving: Enforced 14-day Index Lifecycle Management (**ILM** policy `42bet-logs-policy`) and 30-day Snapshot Lifecycle Management (**SLM** policy `daily-snapshots` to `./backups/elasticsearch`).
  - Elasticsearch Least Privilege: Created dedicated `es_monitor` role with cluster `monitor` privilege only for backend health checks, stored credentials in Vault, and eliminated `ELASTIC_PASSWORD` from the backend environment.
  - Automated daily PostgreSQL backups with 7-day retention (`postgres_backup`) and tested, documented Disaster Recovery runbooks.
- **Code reviews and pull request management**:
  - Reviewed, validated, and merged pull requests across frontend, backend, and infrastructure branches, ensuring code quality, security posture, and non-breaking container integration.
- **Challenges**:
  - *Vault Production Migration & Startup Deadlock*: Moving from dev-mode to persistent Raft storage with TLS created a circular deadlock because the healthcheck originally masked sealed state (`[ $? -ne 1 ]`). Resolved by decoupling daemon readiness (`service_started` with active polling) in `vault_init` from true unsealed health (`service_healthy`) required by downstream services.
  - *WAF Tuning vs HTTP Semantics & Zero Inline Rules*: Tuning OWASP CRS Paranoia 2 to eliminate false positives in PromQL, avatar uploads, and Kibana without disabling global protections; disabling outbound rule `950100` so legitimate server errors (`500`, `502`, `503`) reach clients and metrics intact instead of masquerading as 403 blocks; refactoring inline Nginx rules into surgical `before-crs.conf` exclusions with normalized URI matching.
  - *Database & Elasticsearch Least Privilege*: Segregating runtime DML (`app_user`), DDL migrations (`backend_migrate`), and metrics scraping (`postgres_exporter` with `pg_monitor`); decoupling the backend healthcheck from the `elastic` superuser by engineering the `es_monitor` role and Vault secret pipeline.
  - *Swagger UI Browser Authentication*: Resolving the 401 blocker on `/api/admin/docs` by moving authentication from Express route-level middleware to OpenAPI `apiKey` security definition, allowing evaluators to load the Swagger UI in any standard browser and authenticate interactively with the "Authorize" button while keeping controller guards intact.

### Pedro Silva

- **NestJS Backend Architecture & API Development**:
  - Developed the core backend architecture using NestJS, TypeScript, Prisma ORM and PostgreSQL, establishing a modular structure with dedicated controllers, services, modules and DTOs.
  - Implemented REST API endpoints following separation of concerns and dependency injection principles.
  - Integrated Prisma Client for database access, persistence and schema management.
  - Configured global request validation using NestJS `ValidationPipe`, with `whitelist`, `forbidNonWhitelisted` and `transform` to enforce strict DTO validation and prevent unexpected input properties.

- **Authentication, Authorization & User Management**:
  - Implemented JWT-based authentication using NestJS Passport and `JwtModule`, including login and authenticated user identification.
  - Developed user management endpoints, including account creation, user retrieval and profile management.
  - Implemented authentication guards and role-based access control to protect restricted API endpoints.
  - Integrated password hashing and validation using bcrypt, ensuring credentials are not stored or compared as plaintext.
  - Implemented authenticated profile operations, allowing users to manage their own account information without exposing unrestricted access to other users' data.
  - Developed DTO validation rules for usernames, emails, passwords and profile-related fields using `class-validator`.

- **User Profile & Avatar Management**:
  - Implemented profile update functionality through authenticated endpoints (`/users/me`).
  - Developed avatar update handling, including Base64 image data processing and validation.
  - Implemented input restrictions and validation rules for avatar data, username formats and maximum field lengths.
  - Debugged and validated profile update requests using custom HTTP requests and JWT authentication.

- **Wallet System & Financial Operations**:
  - Developed a dedicated Wallet module, including `WalletController`, `WalletService` and wallet-related DTOs.
  - Integrated wallet persistence with Prisma and PostgreSQL.
  - Implemented wallet balance retrieval and financial operations, including credit and debit functionality.
  - Enforced ownership-based authorization so authenticated users can only credit or debit their own wallets, preventing manipulation of other users' balances through client-supplied user IDs.
  - Implemented balance validation and financial operation restrictions.
  - Defined wallet balances using integer-based storage to maintain consistency with the project's financial model.

- **Real-Time Cryptocurrency Integration (Kraken & Socket.IO)**:
  - Developed a `KrakenService` to establish and maintain a WebSocket connection with the Kraken API (`wss://ws.kraken.com/v2`).
  - Implemented real-time subscriptions for BTC/EUR and ETH/EUR ticker channels.
  - Processed incoming market data, including bid, ask, last traded price, volume, VWAP, daily high/low and percentage change.
  - Implemented in-memory ticker state management, allowing other backend components to access the latest market prices.
  - Integrated real-time price broadcasting through Socket.IO, enabling frontend clients to receive live cryptocurrency market updates.
  - Implemented WebSocket lifecycle management, connection handling and automatic reconnection with a 5-second retry interval.

- **Cryptocurrency Market Data & Historical Prices**:
  - Integrated CoinGecko API to retrieve historical cryptocurrency market data.
  - Combined historical market information with Kraken's real-time price feed to support market data visualization and trading-related functionality.

- **Challenges & Technical Problem Solving**:
  - **JWT Authentication & Request Authorization**: Debugged authentication failures involving JWT configuration, missing `JWT_SECRET` environment variables, token validation and unauthorized responses (`401`). Worked on ensuring authenticated user identity is correctly propagated from the JWT strategy into protected controllers.
  - **Wallet Ownership & Authorization**: Addressed the security implications of accepting user IDs directly from API requests, moving towards deriving the wallet owner from the authenticated JWT context to prevent unauthorized balance manipulation.
  - **NestJS WebSocket Dependency Compatibility**: Resolved npm peer dependency conflicts between NestJS 10 and `@nestjs/websockets` 11 by aligning dependencies with NestJS 10.4.22 and Socket.IO 4.8.3.
  - **Dockerized Backend Development & Debugging**: Investigated backend compilation errors, stale Docker builds, module resolution problems, environment configuration and API routing issues.
  - **Avatar Processing & Validation**: Debugged Base64 avatar processing and profile update requests, ensuring the backend correctly handles authenticated PATCH operations and validates incoming data.

### Duarte Araujo

- React frontend: trading screen (coin selector, price display, chart, bet panel, active bets and history), login and registration, settings, forum, moderation and admin pages; integration with the backend API and Socket.IO.
- Frontend Styling with Tailwind CSS: Used Tailwind CSS to style React components and build responsive user interfaces, maintaining a consistent visual design across desktop, tablet and mobile devices. Integrated Tailwind styling with custom CSS where needed to implement the project's dark theme and component-specific layouts.
- **Challenges**:
**Problem.** At first, bets and the balance lived only in the frontend (`localStorage`). Placing a bet took money from the account, but a refresh restored the initial balance, and anyone could edit the balance from the browser console.
**Solution.** We moved it to the backend. Bets are now handled by a `bets` module, and the balance is the `wallet` field of the `User` model. The frontend only displays it, through a `useBets` hook and a Socket.io namespace (`/bets`) that notifies the client when a bet changes or is settled.

**Problem.** The frontend container was still running the Vite dev server, so we were serving a development tool in what should be a production setup.
**Solution.** A multi-stage Docker build: a Node stage runs `npm ci && npm run build`, and a lightweight nginx stage serves only the static `dist/` folder. Vite is now used only at build time. Details that mattered:
- There are two nginx instances: the main ModSecurity nginx (the entry point) and the one inside the frontend container.
- With a static build there is no hot reload, so every change needs a rebuild (`docker compose up -d --build --no-deps frontend`) and a restart of the main nginx.
- The React app has no server-side routes, so nginx falls back to `index.html`; hashed files in `/assets/` get long cache, while `index.html` is never cached.
- Code review fixes: `npm ci` (reproducible installs from the lockfile) and `server_tokens off` (hides the nginx version).

**Problem.** The token and the user are stored in `localStorage`, which can be read and edited by anyone. The stored copy can also be outdated (changed role, expired token). On top of that, a JWT is stateless and lasts one day, so a deleted user keeps working until the token expires or the page is refreshed.
**Solution.**
- On app load, the frontend calls `getMe` and replaces the stored copy with the database's version. If the token is invalid or expired, it logs the user out.
- Any `401` from the bets API triggers an automatic logout ("Session expired").
- Known limitation: for a deleted user to lose access immediately, the backend would need to check in the JWT strategy that the user still exists, and/or push an event to close the session in real time.

**Problem.** An admin could not delete a user who had posts, comments, reports or moderation logs. Prisma creates required relations with `ON DELETE RESTRICT` by default, so the database refused, and the API returned a generic error.
**Solution.** `onDelete: Cascade` on the four relations (`Post.author`, `Comment.author`, `Report.reporter`, `ModerationLog.moderator`) and a **new** migration. Applied migrations are append-only (Prisma stores their checksums), so the old migration is never edited. The service also refuses to delete admins or the requester's own account, and maps database errors to clear responses (404/409). The frontend adds an inline confirmation and hides the button for admins and for the current user.

Features such as the balance deposit need both sides to agree on an endpoint contract. We separated the work: the frontend was written first (validation, modal, hook), while the backend remains the authority and must enforce the limits (min 10 / max 50 000) regardless of what the client sends. Client-side validation is only for user experience.

### Miguel Dias

- **Betting engine** (`backend/src/bets`): balance, placing bets, history, and the settlement loop; new accounts start with 0 T€, set by the server (players add play money with the deposit window made by Duarte and Pedro); `Bet` table and migration; `scripts/tests/test-bets.sh`.
- **Analytics dashboard** (module Data and Analytics, Major): `GET /users/me/analytics`, the `/bets` real-time socket, and the dashboard page with 4 charts, filters, live updates and CSV, JSON and PDF export; `scripts/tests/test-analytics.sh`.
- **Project audit** against the subject, and fixes for the problems that would have failed the evaluation: Filebeat not starting on hosts with umask 002, Kibana not starting with the `.env.example` values, and Grafana panels and Prometheus queries blocked by the WAF.
- **Privacy Policy and Terms of Service** pages and the footer.
- **Candlestick chart** like TradingView's, with TradingView Lightweight Charts: candles from Kraken through `GET /crypto/:coin/candles` (`backend/src/candles`), zoom, candle sizes, and a green or red line at the entry price of each running bet.
- **Final version**: connected the betting screen to the server (login required, whole positive amounts only, results in real time, live 24 h price statistics), login with the email, username and avatar checks in the browser and the server, phone and tablet layout, form labels, favicon and a clean browser console; `scripts/tests/test-users.sh`.
- **This README**.
- Challenges:
  - My first pull request bundled too many changes across other members' areas and had to be reverted. I then split my work into small, focused pull requests and announced every change outside my area.
  - Two users betting at the same time could overdraw a balance if it was read first and written later. The stake is now debited with one conditional `UPDATE ... WHERE wallet >= amount`, which PostgreSQL runs atomically.
  - PromQL operators looked like SQL injection to the WAF. Instead of switching rules off everywhere, the exclusion only covers the query fields of the two read-only monitoring endpoints.
  - The WAF refused 40 of 91 ordinary forum texts, such as "Find the best strategy" or "Top 3 tips": sentences starting with a word that is also a Unix command read like command injection. The command and SQL injection rules no longer inspect the forum's text fields (the backend runs no shell and Prisma sends text as parameters), while the XSS rules still do; afterwards, 0 of 91 were refused and the attack payloads still were.
  - One avatar in five was refused by the WAF, because random base64 text looks like SQL to it. Sending hundreds of random pictures showed that the SQL rules, and rarely the XSS ones, were involved, so the SQL, XSS and command-injection rules no longer inspect the avatar field alone, and the server now accepts nothing but an image in that field (300 random pictures out of 300 pass).

## Resources

### Documentation

- NestJS: https://docs.nestjs.com (modules, guards, validation pipes, WebSocket gateways)
- Prisma: https://www.prisma.io/docs (schema, migrations, transactions)
- React: https://react.dev; Vite: https://vite.dev/guide
- Socket.IO: https://socket.io/docs/v4
- Recharts: https://recharts.org
- TradingView Lightweight Charts: https://tradingview.github.io/lightweight-charts/ (see Credits below)
- Kraken REST API, OHLC data: https://docs.kraken.com/api/docs/rest-api/get-ohlc-data
- Kraken WebSocket API v2: https://docs.kraken.com/api/docs/websocket-v2/ticker
- CoinGecko API: https://docs.coingecko.com
- PostgreSQL: https://www.postgresql.org/docs/16/
- ModSecurity and the OWASP Core Rule Set: https://coreruleset.org/docs
- HashiCorp Vault (AppRole): https://developer.hashicorp.com/vault/docs/auth/approle
- Elastic Stack and ILM: https://www.elastic.co/guide
- Prometheus: https://prometheus.io/docs; Grafana: https://grafana.com/docs
- Docker Compose: https://docs.docker.com/compose/
- OWASP Cheat Sheet Series (authentication, password storage): https://cheatsheetseries.owasp.org
- GDPR: https://gdpr.eu; Portuguese data protection authority: https://www.cnpd.pt

### Use of AI

- **Planning**: after the first meeting, ChatGPT was used to turn the agreed idea
  into a first plan and division of work, which the team then discussed and
  adjusted.

- **Rafael** used AI assistants (Gemini, Claude, ChatGPT) as technical design sounding
  boards and research companions throughout the infrastructure, cybersecurity,
  and DevOps implementation. AI was used to explore Vault production-mode
  configuration (Raft consensus storage, Shamir secret sharing mechanics, and
  AppRole token lifecycles), research ModSecurity v3 / OWASP CRS v4 rule
  interactions and regex nuances (differentiating raw `REQUEST_URI` matching
  from Nginx normalized paths), design the PostgreSQL 3-tier least privilege
  model and idempotent SQL scripts (`ensure-app-user.sh`), investigate Linux
  kernel capabilities (`IPC_LOCK`, `mlock`, `no-new-privileges:true`), and
  troubleshoot startup dependency ordering in Docker Compose.

- **Hugo** used ChatGPT throughout the development of the forum,
  moderation system and public admin API as a learning and development
  assistant. AI was used to explore architectural decisions, understand
  NestJS and Prisma concepts, assist with implementation and debugging,
  review authentication and authorization mechanisms, and develop testing
  procedures. The resulting code was reviewed, tested and studied to
  ensure understanding of its behavior and integration with the project.

- **Miguel** used Claude (Anthropic) through Claude Code to audit the project
  against the subject, to write and test the betting engine and its test
  script, to find and fix the ELK, `.env` and WAF problems, to connect the
  betting screen to the server and make the layout work on phones, to build
  the candlestick chart, and to draft the legal pages and this README. Every change was reviewed, run and tested on
  the real stack, and Miguel can explain and modify it.

- **Duarte** used Claude for architectural decisions,helping with design ideas for the frontend part, debugging, helping correct syntax, since I had little experience with the languages used, and for explanations of certain topics.

## Known limitations

- Only BTC and ETH can be bet on: they are the coins of the live Kraken feed.
- A bet is settled with the last price received from Kraken; if the server
  cannot settle it within 10 seconds of its end (for example during a
  restart), the stake is refunded.
- The application is tested on the latest stable Google Chrome only.
- Prometheus is not published publicly through nginx (returns 404); Grafana
  proxies all PromQL queries server-side over the internal Docker network and
  requires a login. Kibana also requires authentication.
- The certificates are self-signed, so the browser shows a warning the first time.
- If Vault restarts independently without the init service, it enters a sealed state; Docker's healthcheck detects this (`unhealthy`) and prevents the backend from booting until `docker compose up -d vault_init` unseals it.

## Credits

- Candlestick chart: **TradingView Lightweight Charts™**, Copyright (c) 2025
  TradingView, Inc., https://www.tradingview.com/, used under the Apache
  License 2.0. The TradingView logo on the chart links to their website, as the
  license asks.
- Prices: Kraken (live prices and candles) and CoinGecko (price history).
