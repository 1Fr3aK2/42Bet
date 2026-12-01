# Web UI Test Guide — Observability, Status & Admin API

Browser verification steps (**Google Chrome**) to demonstrate **Status Page**, **Grafana**, **Kibana/ELK**, and **Swagger UI**.

---

## 1. Static Status Page (`/status`)

1. Open `https://localhost/status`.
2. Confirm the page loads with zero errors in Chrome DevTools (F12 → Console) and displays the **Core** and **Monitoring** service groups.

---

## 2. Grafana (`https://localhost/grafana/`)

1. Open `https://localhost/grafana/` (confirm anonymous access is disabled and login is required).
2. Sign in with `GF_SECURITY_ADMIN_USER` and `GF_SECURITY_ADMIN_PASSWORD` from `.env`.
3. Go to **Connections → Data sources → Prometheus** and click **Save & test** (should succeed).
4. Open **Dashboards → Infra Status**:
   - Confirm panels render live metrics (Backend HTTP requests/latency, Nginx active connections, PostgreSQL, Redis).
   - Confirm **Grafana Live WebSocket** connects without `400`/`403` errors in the browser Network/Console tabs.
5. Open **Alerting → Alert rules** to verify the `up == 0` alert rules are loaded.

---

## 3. Kibana / ELK (`https://localhost/kibana/`)

1. Open `https://localhost/kibana/` and log in as `elastic` (using `ELASTIC_PASSWORD` from `.env`).
2. **Discover (`42Bet application logs`):**
   - Confirm `42Bet application logs` (`42bet-logs-*`) opens automatically as the default data view.
   - Confirm logs from **all containers** (`backend`, `frontend`, `nginx`, `postgres`, etc.) are present under `container.name`.
   - Open the **Field statistics** tab and confirm it loads without a `403` error.
3. **Discover (`42Bet WAF audit`):**
   - Switch the data view selector (top-left) to **`42Bet WAF audit`** (`waf-audit-*`).
   - Trigger a test attack (e.g., `https://localhost/?cmd=;cat+/etc/passwd`) and click **Refresh**.
   - Confirm the `403` event appears with `rule_id`, `uri`, `http_code`, `source_ip`, and `anomaly_score`.
   - Open the **Field statistics** tab and confirm it loads without a `403` error.
4. **Dashboard (`42Bet logs`):**
   - Open **Analytics → Dashboard → 42Bet logs**.
   - Confirm all 4 panels render properly:
     - *Log lines per container*
     - *Refused requests by HTTP status*
     - *Latest application logs*
     - *WAF events*

---

## 4. Swagger UI — Public Admin API (`https://localhost/api/admin/docs`)

1. Open `https://localhost/api/admin/docs`.
2. Confirm the Swagger UI renders with the **Authorize** button.
3. Click **Authorize**, enter `ADMIN_API_KEY` from `.env`, and confirm.
4. Expand `GET /api/admin/users` → **Try it out** → **Execute** and confirm a `200 OK` response.
