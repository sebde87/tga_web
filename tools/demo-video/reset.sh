#!/bin/bash
# Frische Datenbank, Backend neu starten, Demo-Firma anlegen und Firmendaten setzen
set -e
pkill -f "uvicorn main:app" || true; sleep 1
sudo -u postgres psql -q -c "DROP DATABASE IF EXISTS techkalk;" -c "CREATE DATABASE techkalk;"
cd /home/user/TGA_Offering/backend
/home/user/venv/bin/python bootstrap_db.py >/dev/null && /home/user/venv/bin/alembic upgrade head 2>/dev/null
(nohup /home/user/venv/bin/uvicorn main:app --port 8000 > /tmp/backend.log 2>&1 &)
for i in $(seq 30); do curl -s -o /dev/null localhost:8000/docs && break; sleep 1; done
TOKEN=$(curl -s -X POST localhost:8000/api/v1/auth/demo | python3 -c "import sys,json;print(json.load(sys.stdin)['access_token'])")
curl -s -X PATCH localhost:8000/api/v1/company -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"address":"Musterstraße 1","phone":"0123 456789","email":"info@example.com","postal_code":"","city":""}' >/dev/null
echo ok
