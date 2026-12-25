import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import yaml from 'js-yaml';
import { normalizeTareasMantenimiento } from '../services/mantenimiento';

const dataDir = path.resolve(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'huerto.db');
const sqlite = new Database(dbPath);

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS cultivos (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    familia TEXT NOT NULL,
    modo_inicio TEXT NOT NULL,
    semanas_optimas_siembra TEXT NOT NULL,
    duracion_semillero INTEGER NOT NULL DEFAULT 0,
    duracion_crecimiento INTEGER NOT NULL DEFAULT 0,
    duracion_cosecha INTEGER NOT NULL DEFAULT 0,
    tareas_mantenimiento TEXT NOT NULL DEFAULT '[]',
    mantenimiento_recurrentes TEXT NOT NULL DEFAULT '[]'
  );

  CREATE TABLE IF NOT EXISTS plantaciones (
    id TEXT PRIMARY KEY,
    cultivo_id TEXT NOT NULL REFERENCES cultivos(id) ON DELETE CASCADE,
    anio INTEGER NOT NULL,
    semana_inicio INTEGER NOT NULL,
    estado TEXT NOT NULL DEFAULT 'activa'
  );

  CREATE TABLE IF NOT EXISTS hitos_tareas (
    id TEXT PRIMARY KEY,
    plantacion_id TEXT NOT NULL REFERENCES plantaciones(id) ON DELETE CASCADE,
    semana_objetivo INTEGER NOT NULL,
    anio_objetivo INTEGER NOT NULL,
    tipo_accion TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    completado INTEGER NOT NULL DEFAULT 0
  );
`);

const columnasCultivos = sqlite.prepare("PRAGMA table_info(cultivos)").all() as Array<{ name: string }>;
if (!columnasCultivos.some(columna => columna.name === 'mantenimiento_recurrentes')) {
  sqlite.exec("ALTER TABLE cultivos ADD COLUMN mantenimiento_recurrentes TEXT NOT NULL DEFAULT '[]'");
  if (columnasCultivos.some(columna => columna.name === 'raw_template')) {
    const registros = sqlite.prepare('SELECT id, raw_template FROM cultivos').all() as Array<{ id: string; raw_template: string }>;
    const actualizar = sqlite.prepare('UPDATE cultivos SET mantenimiento_recurrentes = ? WHERE id = ?');
    for (const registro of registros) {
      try {
        const contenido: any = yaml.load(registro.raw_template) || {};
        const cultivo = contenido.cultivo || contenido;
        actualizar.run(JSON.stringify(Array.isArray(cultivo.mantenimiento_recurrentes) ? cultivo.mantenimiento_recurrentes : []), registro.id);
      } catch {
        actualizar.run('[]', registro.id);
      }
    }
  }
}

const columnasCultivosActuales = sqlite.prepare("PRAGMA table_info(cultivos)").all() as Array<{ name: string }>;
if (!columnasCultivosActuales.some(columna => columna.name === 'tareas_mantenimiento')) {
  sqlite.exec("ALTER TABLE cultivos ADD COLUMN tareas_mantenimiento TEXT NOT NULL DEFAULT '[]'");
}

const registrosCultivos = sqlite.prepare('SELECT id, mantenimiento_recurrentes, tareas_mantenimiento FROM cultivos').all() as Array<{
  id: string;
  mantenimiento_recurrentes: string;
  tareas_mantenimiento: string;
}>;
const actualizarTareas = sqlite.prepare('UPDATE cultivos SET tareas_mantenimiento = ? WHERE id = ?');
for (const registro of registrosCultivos) {
  try {
    const tareasActuales = JSON.parse(registro.tareas_mantenimiento || '[]');
    if (Array.isArray(tareasActuales) && tareasActuales.length > 0) continue;

    const tareas = normalizeTareasMantenimiento(JSON.parse(registro.mantenimiento_recurrentes || '[]'));
    actualizarTareas.run(JSON.stringify(tareas), registro.id);
  } catch {
    actualizarTareas.run('[]', registro.id);
  }
}

// Las instalaciones previas guardaban la plantilla completa. Tras migrarla, ya no se necesita.
if (columnasCultivos.some(columna => columna.name === 'raw_template')) {
  try {
    sqlite.exec('ALTER TABLE cultivos DROP COLUMN raw_template');
  } catch {
    // En versiones antiguas de SQLite puede quedar la columna física, pero ya no se lee ni escribe.
  }
}

// Limpia hitos heredados de riego: el riego no forma parte de la planificación automática.
sqlite.prepare("DELETE FROM hitos_tareas WHERE tipo_accion = 'mantenimiento' AND lower(descripcion) LIKE 'riego%'").run();

export const db = drizzle(sqlite);
export { sqlite };
