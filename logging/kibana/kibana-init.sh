#!/bin/sh
set -e

: "${ELASTIC_PASSWORD:?ELASTIC_PASSWORD is not set}"

KIBANA_URL="http://kibana:5601/kibana"

echo "[*] Importing Kibana saved objects (data views, visualizations, searches, dashboard)..."
RESPONSE=$(curl -sS -X POST -u "elastic:${ELASTIC_PASSWORD}" \
  -H "kbn-xsrf: true" \
  -F "file=@/scripts/saved-objects.ndjson" \
  "${KIBANA_URL}/api/saved_objects/_import?overwrite=true")

echo "${RESPONSE}"
echo "${RESPONSE}" | grep -q '"success":true'

echo "[*] Setting 42bet-logs as the default data view..."
curl -sf -X POST -u "elastic:${ELASTIC_PASSWORD}" \
  -H "kbn-xsrf: true" \
  -H "Content-Type: application/json" \
  -d '{"data_view_id":"42bet-logs","force":true}' \
  "${KIBANA_URL}/api/data_views/default" >/dev/null

echo "[*] Kibana dashboards and data views initialized successfully."
