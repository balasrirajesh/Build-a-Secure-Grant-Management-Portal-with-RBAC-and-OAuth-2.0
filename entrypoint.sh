#!/bin/sh
set -e

echo "========================================="
echo "  Grant Management Portal — Startup"
echo "========================================="

echo "[1/2] Seeding database (roles + admin user)..."
node scripts/seed.js

echo "[2/2] Starting application server..."
exec node src/server.js
