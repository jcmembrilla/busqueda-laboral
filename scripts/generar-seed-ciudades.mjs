#!/usr/bin/env node
/**
 * Genera seed SQL de localidades argentinas desde Georef (datos.gob.ar).
 * Uso:
 *   node scripts/generar-seed-ciudades.mjs
 *
 * Salida:
 *   scripts/migrations/002-seed-ciudades.sql
 */
import fs from 'node:fs';
import path from 'node:path';

const API = 'https://apis.datos.gob.ar/georef/api/localidades';
const CAMPOS = 'nombre,provincia.nombre,centroide.lat,centroide.lon';
const MAX = 1000; // Georef permite paginar; 1000 por página es seguro
const OUT = path.join(process.cwd(), 'scripts', 'migrations', '002-seed-ciudades.sql');

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function escSql(value) {
  if (value === null || value === undefined) return 'NULL';
  const s = String(value).trim();
  if (!s) return 'NULL';
  return `'${s.replace(/'/g, "''")}'`;
}

function escNum(value) {
  if (value === null || value === undefined || value === '') return 'NULL';
  const n = Number(value);
  return Number.isFinite(n) ? String(n) : 'NULL';
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'busqueda-laboral-seed/1.0' },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${res.statusText} - ${url}\n${body.slice(0, 300)}`);
  }
  return res.json();
}

async function fetchAllLocalidades() {
  const all = [];
  let inicio = 0;
  let total = Infinity;

  while (inicio < total) {
    const url = new URL(API);
    url.searchParams.set('campos', CAMPOS);
    url.searchParams.set('max', String(MAX));
    url.searchParams.set('inicio', String(inicio));

    console.log(`Descargando localidades ${inicio}..${inicio + MAX - 1}...`);
    const data = await fetchJson(url.toString());
    const localidades = Array.isArray(data.localidades) ? data.localidades : [];
    total = Number(data.total ?? localidades.length);

    for (const loc of localidades) {
      const nombre = (loc?.nombre ?? '').toString().trim();
      const provincia = (loc?.provincia?.nombre ?? '').toString().trim();
      const lat = loc?.centroide?.lat;
      const lon = loc?.centroide?.lon;
      if (!nombre) continue;
      all.push({ nombre, provincia, lat, lng: lon });
    }

    inicio += MAX;
    if (localidades.length === 0) break;
    await sleep(150); // amable con la API
  }

  // Deduplicar por nombre+provincia (Georef puede traer variantes)
  const seen = new Set();
  const dedup = [];
  for (const item of all) {
    const key = `${item.nombre.toLowerCase()}|${item.provincia.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    dedup.push(item);
  }

  dedup.sort((a, b) => {
    const pa = a.provincia.localeCompare(b.provincia, 'es');
    if (pa !== 0) return pa;
    return a.nombre.localeCompare(b.nombre, 'es');
  });

  return { totalApi: total, dedup };
}

function buildSql(items) {
  const lines = [];
  lines.push('-- Seed de localidades argentinas (Georef / datos.gob.ar)');
  lines.push('-- Generado por: node scripts/generar-seed-ciudades.mjs');
  lines.push(`-- Fecha: ${new Date().toISOString().slice(0, 10)}`);
  lines.push(`-- Filas: ${items.length}`);
  lines.push('');
  lines.push('BEGIN;');
  lines.push('TRUNCATE public.ciudades RESTART IDENTITY;');
  lines.push('');
  lines.push('INSERT INTO public.ciudades (nombre, provincia, lat, lng) VALUES');

  const values = items.map((it, i) => {
    const row = `  (${escSql(it.nombre)}, ${escSql(it.provincia)}, ${escNum(it.lat)}, ${escNum(it.lng)})`;
    return row + (i === items.length - 1 ? ';' : ',');
  });
  lines.push(...values);
  lines.push('');
  lines.push('COMMIT;');
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const { totalApi, dedup } = await fetchAllLocalidades();
  console.log(`Total API: ${totalApi}`);
  console.log(`Localidades únicas (nombre+provincia): ${dedup.length}`);

  const sql = buildSql(dedup);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, sql, 'utf8');
  console.log(`SQL generado: ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
