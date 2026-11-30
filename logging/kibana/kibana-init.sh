#!/bin/sh
# Loads the 42Bet data views and the "42Bet logs" dashboard into Kibana
# (saved-objects.ndjson, exported from Kibana), so they exist on a fresh
# install, like the provisioned Grafana dashboard. The objects keep fixed ids
# and the import uses overwrite=true, so running it again is safe.
set -e
KIBANA=http://kibana:5601/kibana

curl -sf -u "elastic:$ELASTIC_PASSWORD" -H 'kbn-xsrf: true' \
  --form file=@/scripts/saved-objects.ndjson \
  "$KIBANA/api/saved_objects/_import?overwrite=true" > /tmp/import.json
cat /tmp/import.json; echo
grep -q '"success":true' /tmp/import.json

# Discover opens on the application logs.
curl -sf -u "elastic:$ELASTIC_PASSWORD" -H 'kbn-xsrf: true' -H 'Content-Type: application/json' \
  -X POST "$KIBANA/api/data_views/default" \
  -d '{"data_view_id": "42bet-logs", "force": true}'
echo
echo "[*] Kibana: data views and the 42Bet logs dashboard are loaded"
