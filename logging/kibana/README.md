# Kibana Provisioning (`logging/kibana`)

Unlike Grafana, Kibana does not load dashboards from a local directory at startup. Instead, the one-shot `kibana_dashboards_init` service waits until `kibana` is healthy and runs [`kibana-init.sh`](./kibana-init.sh) against Kibana's Saved Objects API.

## What gets loaded

[`saved-objects.ndjson`](./saved-objects.ndjson) provisions 7 saved objects with fixed IDs (imported with `overwrite=true`, so re-running is idempotent):

| Object | ID | Description |
| --- | --- | --- |
| Data view | `42bet-logs` | `42bet-logs-*` (`@timestamp`, set as the default data view in Discover) |
| Data view | `42bet-waf-audit` | `waf-audit-*` (`@timestamp`, ModSecurity WAF audit logs) |
| Visualization | `42bet-log-lines-per-container` | **Log lines per container** (horizontal bar chart by `container.name.keyword`) |
| Visualization | `42bet-refused-requests-by-status` | **Refused requests by HTTP status** (histogram by `http_code`) |
| Saved search | `42bet-latest-app-logs` | **Latest application logs** (`container.name`, `message`) |
| Saved search | `42bet-waf-events` | **WAF events** (`source_ip`, `http_method`, `uri`, `http_code`, `rule_id`) |
| Dashboard | `42bet-logs-dashboard` | **42Bet logs** combining the two charts and two saved searches |

## How to open it

1. Open Kibana via Nginx at `https://<host>/kibana/` and log in as `elastic` (with `ELASTIC_PASSWORD` from `.env`).
2. **Discover** opens directly on the default `42Bet application logs` (`42bet-logs-*`) data view.
3. Open **Analytics → Dashboard → 42Bet logs** to view container log volume, WAF status codes, and recent events.

To verify the init container ran successfully:

```bash
docker logs kibana_dashboards_init
```

Expected output includes `"successCount":7,"success":true`.

## Updating and re-exporting objects

After editing the dashboard or visualizations in the Kibana UI, export the updated objects back into `logging/kibana/saved-objects.ndjson`:

```bash
curl -sf -X POST -u "elastic:${ELASTIC_PASSWORD}" \
  -H "kbn-xsrf: true" \
  -H "Content-Type: application/json" \
  -d '{"objects":[
    {"type":"index-pattern","id":"42bet-logs"},
    {"type":"index-pattern","id":"42bet-waf-audit"},
    {"type":"visualization","id":"42bet-log-lines-per-container"},
    {"type":"visualization","id":"42bet-refused-requests-by-status"},
    {"type":"search","id":"42bet-latest-app-logs"},
    {"type":"search","id":"42bet-waf-events"},
    {"type":"dashboard","id":"42bet-logs-dashboard"}
  ],"includeReferencesDeep":true}' \
  "https://localhost/kibana/api/saved_objects/_export" -k > logging/kibana/saved-objects.ndjson
```
