# Kibana: data views and dashboard

`kibana_dashboards_init` (in `docker-compose.yml`) runs `kibana-init.sh` once
Kibana is healthy. It imports `saved-objects.ndjson` through Kibana's saved
objects API, so a fresh install already has:

| Object | What it shows |
|---|---|
| Data view **42Bet application logs** (`42bet-logs-*`), the default in Discover | the logs of every container of the project, sent by Filebeat to Logstash |
| Data view **42Bet WAF audit log** (`waf-audit-*`) | the requests recorded by ModSecurity: refused ones (4xx) and attacks blocked by the WAF (403) |
| Dashboard **42Bet logs** | log lines per container over time, refused requests by HTTP status, the latest application logs and the WAF events |

Open it at https://localhost/kibana, log in as `elastic` (password
`ELASTIC_PASSWORD` in `.env`), then Dashboards → **42Bet logs**.

The objects have fixed ids and the import uses `overwrite=true`, so running it
again replaces them instead of adding copies. To change the dashboard, edit it
in Kibana, then export it again over this file:

```bash
docker exec -e PW="$ELASTIC_PASSWORD" kibana sh -c 'curl -s -u "elastic:$PW" \
  -H "kbn-xsrf: true" -H "Content-Type: application/json" \
  -X POST http://localhost:5601/kibana/api/saved_objects/_export \
  -d "{\"objects\":[{\"type\":\"dashboard\",\"id\":\"42bet-logs-dashboard\"}],\"includeReferencesDeep\":true,\"excludeExportDetails\":true}"' \
  > logging/kibana/saved-objects.ndjson
```
