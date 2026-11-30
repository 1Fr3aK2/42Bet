# CLI Test Guide — Security, Infrastructure & DevOps

Ready-to-run terminal commands to verify and demonstrate **WAF/ModSecurity**, **HashiCorp Vault**, **Nginx/TLS**, **Rate Limiting**, **Database Least Privilege**, **Health/Backups**, **ELK/ILM**, and the **Public Admin API**.

---

## 1. Container Status and Privilege Hardening

```bash
# All long-running services should be up/healthy; one-shot init containers Exited (0)
docker compose ps -a

# Verify no-new-privileges:true is enforced across all services
docker compose config | grep -c "no-new-privileges:true"

# Verify HTTP (port 80) redirects to HTTPS (port 443)
curl -i http://localhost/
```

**Expected:** `301 Moved Permanently` pointing to `https://localhost/`.

---

## 2. ModSecurity WAF (OWASP CRS Paranoia Level 2)

```bash
# 1. SQL Injection -> 403 Forbidden
curl -sk -o /dev/null -w "SQLi: %{http_code}\n" "https://localhost/?id=1%27%20OR%201%3D1--"

# 2. XSS -> 403 Forbidden
curl -sk -o /dev/null -w "XSS: %{http_code}\n" "https://localhost/?q=%3Cscript%3Ealert(1)%3C/script%3E"

# 3. Local File Inclusion (LFI) -> 403 Forbidden
curl -sk -o /dev/null -w "LFI: %{http_code}\n" "https://localhost/?file=../../../../etc/passwd"

# 4. Command Injection -> 403 Forbidden
curl -sk -o /dev/null -w "RCE: %{http_code}\n" "https://localhost/?cmd=;cat+/etc/passwd"

# 5. Legitimate request -> 200 OK
curl -sk -o /dev/null -w "Normal: %{http_code}\n" "https://localhost/health"

# Inspect blocked requests logged by ModSecurity
docker exec nginx tail -n 5 /var/log/modsecurity/audit.log
```

**Expected:** attack payloads return `403`, `/health` returns `200`, and blocked events are recorded as JSON in `audit.log` (and shipped to Kibana under `waf-audit-*`).

---

## 3. Security Headers & Version Suppression

```bash
curl -skI https://localhost/ | grep -iE "strict-transport|x-frame|x-content-type|content-security-policy|referrer-policy|server:"
```

**Expected:** `Server: nginx` (no version number), `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy`, and `Referrer-Policy`.

---

## 4. Rate Limiting (Nginx)

```bash
# Test /health (10r/s, burst 20) — fire 35 requests in parallel to overflow the burst
printf 'https://localhost/health\n%.0s' $(seq 1 35) | \
  xargs -P 35 -I{} curl -sk -o /dev/null -w "%{http_code} " {}
echo ""

# Test /auth/login (10r/m) — exceeding the limit returns 429 Too Many Requests
for i in $(seq 1 10); do
  curl -sk -o /dev/null -w "%{http_code} " -X POST https://localhost/auth/login \
    -H "Content-Type: application/json" -d '{"username":"x","password":"y"}'
done
echo ""
```

**Expected:** initial `200`/`401` responses followed by `429` once the rate limit is exceeded.

---

## 5. HashiCorp Vault (TLS, Unsealed, Root Token Revoked, AppRole)

```bash
# Vault status (Initialized: true, Sealed: false)
docker compose exec vault vault status

# Confirm secrets are NOT exposed in backend container environment variables
docker compose exec backend env | grep -iE "JWT_SECRET|ADMIN_PASSWORD|APP_DB_PASSWORD|REDIS_PASSWORD|ES_MONITOR_PASSWORD" || echo "OK: no secrets in backend env"

# Confirm initial root token was revoked after bootstrap
docker logs vault_init | tail -n 5
```

**Expected:** `Sealed: false`, no secrets printed by `backend env`, and `vault_init` logs `Bootstrap already completed` or `Root token successfully revoked`.

---

## 6. PostgreSQL Least Privilege (`app_user`)

```bash
# Confirm the runtime app_user cannot execute DDL statements (e.g., CREATE TABLE)
docker compose exec postgres sh -c \
  'PGPASSWORD="$APP_DB_PASSWORD" psql -U "$APP_DB_USER" -d "$POSTGRES_DB" -c "CREATE TABLE test_priv(id int);"'
```

**Expected:** `ERROR: permission denied for schema public`.

---

## 7. Health Check, Prometheus Isolation, Backups & ILM

```bash
# Public health check (grouped topology: core & monitoring)
curl -sk https://localhost/health | python3 -m json.tool

# Confirm Prometheus is NOT publicly exposed (must return 404)
curl -sk -o /dev/null -w "Prometheus public: %{http_code}\n" https://localhost/prometheus/

# Automated PostgreSQL backups persisted on host
ls -lh backups/postgres/

# Kibana saved-objects provisioning log (7 objects imported)
docker logs kibana_dashboards_init

# Elasticsearch ILM policy status (14-day retention)
docker compose exec elasticsearch sh -c \
  'curl -s -u "elastic:$ELASTIC_PASSWORD" "http://localhost:9200/42bet-logs-*/_ilm/explain?pretty" | head -n 25'
```

---

## 8. Public Admin API (API Key + Swagger)

```bash
# Without API key -> 401/403
curl -sk -o /dev/null -w "Without key: %{http_code}\n" https://localhost/api/admin/users

# With API key -> 200 OK (replace <ADMIN_API_KEY> with the value from .env)
curl -sk -H "X-API-Key: <ADMIN_API_KEY>" https://localhost/api/admin/users | head -c 300
echo ""
```
