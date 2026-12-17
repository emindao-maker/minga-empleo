#!/bin/bash
# Crea la base local de pruebas. Requiere PostgreSQL 15 o superior.
set -e; cd "$(dirname "$0")/.."
psql -U postgres -h /var/run/postgresql -qc "drop database if exists minga" -c "create database minga"
for f in pruebas/base-falsa.sql supabase/migrations/*.sql; do psql -U postgres -h /var/run/postgresql -d minga -v ON_ERROR_STOP=1 -qf "$f"; done
