#!/usr/bin/env bash
# One command: seed Firestore from the app's demo data, prove the demo account can
# read it, then publish the Firebase build to Cloudflare Pages.
#
#   ADMIN_PASS_FILE=/tmp/admin-pass.txt \
#   CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... \
#   ./scripts/seed-and-deploy.sh
#
# Stops at the first failure and never deploys before the read check passes.
set -euo pipefail
cd "$(dirname "$0")/.."

: "${ADMIN_PASS_FILE:?set ADMIN_PASS_FILE to a file holding the admin password}"
KEY=AIzaSyC3XACXOW1UtWXsOQqxor4s65sUXtJNR9w
PROJECT=eh-installers
DB=default
STORE=eh-installers

echo "1/5 seeding Firestore from the app seed data"
node scripts/seed-firestore.mjs --password-file "$ADMIN_PASS_FILE"

echo "2/5 checking the demo account can read the store"
# The demo password never lives in the repo: pass it in the environment.
[ -n "$DEMO_PASS" ] || { echo "DEMO_PASS is not set — the demo checks cannot run"; exit 1; }
DEMO_TOKEN=$(curl -s -X POST "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=$KEY" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"demo@ehinstallers.app\",\"password\":\"$DEMO_PASS\",\"returnSecureToken\":true}" | jq -r '.idToken // empty')
[ -n "$DEMO_TOKEN" ] || { echo "demo sign-in failed"; exit 1; }
CODE=$(curl -s -o /tmp/demo-read.json -w '%{http_code}' -H "Authorization: Bearer $DEMO_TOKEN" \
  "https://firestore.googleapis.com/v1/projects/$PROJECT/databases/$DB/documents/stores/$STORE/clients?key=$KEY")
COUNT=$(jq '.documents | length' /tmp/demo-read.json 2>/dev/null || echo 0)
echo "demo read: HTTP $CODE, $COUNT clients"
[ "$CODE" = "200" ] || { echo "demo cannot read the store yet — not deploying"; exit 1; }

echo "3/5 checking the demo account cannot write"
WCODE=$(curl -s -o /dev/null -w '%{http_code}' -X PATCH -H "Authorization: Bearer $DEMO_TOKEN" -H 'Content-Type: application/json' \
  -d '{"fields":{"t":{"stringValue":"x"}}}' \
  "https://firestore.googleapis.com/v1/projects/$PROJECT/databases/$DB/documents/stores/$STORE/clients/should-fail?key=$KEY")
echo "demo write attempt: HTTP $WCODE (403 expected)"
[ "$WCODE" = "403" ] || { echo "demo account can write — refusing to deploy"; exit 1; }

echo "4/5 building and deploying"
npx ng build
npx --yes wrangler@latest pages deploy dist/installers-crm/browser --project-name installers-crm --branch main --commit-dirty=true

echo "5/5 done — now verify the live site by hand or with scripts/verify-live.mjs"
