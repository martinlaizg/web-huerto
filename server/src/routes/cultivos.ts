import { Router, Request, Response } from 'express';
import { db } from '../db';
import { cultivos } from '../db/schema';
import { parseCultivoTemplate } from '../services/yamlParser';
import { normalizeTareasMantenimiento } from '../services/mantenimiento';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';

const router = Router();

// GET /api/cultivos
router.get('/', (req: Request, res: Response) => {
  try {
    const list = db.select().from(cultivos).all();
    const formatted = list.map(c => {
      const tareas_mantenimiento = normalizeTareasMantenimiento(JSON.parse(
        c.tareas_mantenimiento || c.mantenimiento_recurrentes || '[]'
      ));
      return {
        ...c,
        semanas_optimas_siembra: JSON.parse(c.semanas_optimas_siembra || '[]'),
        tareas_mantenimiento,
        mantenimiento_recurrentes: tareas_mantenimiento
      };
    });
    res.json(formatted);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/cultivos
router.post('/', (req: Request, res: Response) => {
  try {
    const {
      nombre,
      familia,
      modo_inicio,
      semanas_optimas_siembra,
      duracion_semillero,
      duracion_crecimiento,
      duracion_cosecha,
      tareas_mantenimiento,
      mantenimiento_recurrentes
    } = req.body;

    if (typeof nombre !== 'string' || !nombre.trim() || typeof familia !== 'string' || !familia.trim()) {
      res.status(400).json({ error: 'Nombre y familia son obligatorios' });
      return;
    }

    const modoInicio = modo_inicio === 'directa' ? 'directa' : 'semillero';
    const semanasOptimas = Array.isArray(semanas_optimas_siembra)
      ? semanas_optimas_siembra.map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 52)
      : [];
    const mantenimientos = normalizeTareasMantenimiento(
      Array.isArray(tareas_mantenimiento) ? tareas_mantenimiento : mantenimiento_recurrentes
    );

    const cultivo = {
      id: randomUUID(),
      nombre: nombre.trim(),
      familia: familia.trim(),
      modo_inicio: modoInicio,
      semanas_optimas_siembra: JSON.stringify(semanasOptimas),
      duracion_semillero: modoInicio === 'semillero' ? Math.max(0, Number(duracion_semillero) || 0) : 0,
      duracion_crecimiento: Math.max(0, Number(duracion_crecimiento) || 0),
      duracion_cosecha: Math.max(0, Number(duracion_cosecha) || 0),
      tareas_mantenimiento: JSON.stringify(mantenimientos),
      mantenimiento_recurrentes: JSON.stringify(mantenimientos)
    };

    db.insert(cultivos).values(cultivo).run();

    res.status(201).json({
      ...cultivo,
      semanas_optimas_siembra: semanasOptimas,
      tareas_mantenimiento: mantenimientos,
      mantenimiento_recurrentes: mantenimientos
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/cultivos/import
router.post('/import', (req: Request, res: Response) => {
  try {
    const { template } = req.body;
    if (!template || typeof template !== 'string') {
      res.status(400).json({ error: 'Se requiere el contenido de la plantilla en el campo "template"' });
      return;
    }

    const parsed = parseCultivoTemplate(template);

    db.insert(cultivos).values({
      id: parsed.id,
      nombre: parsed.nombre,
      familia: parsed.familia,
      modo_inicio: parsed.modo_inicio,
      semanas_optimas_siembra: JSON.stringify(parsed.semanas_optimas_siembra),
      duracion_semillero: parsed.duracion_semillero,
      duracion_crecimiento: parsed.duracion_crecimiento,
      duracion_cosecha: parsed.duracion_cosecha,
      tareas_mantenimiento: JSON.stringify(parsed.tareas_mantenimiento),
      mantenimiento_recurrentes: JSON.stringify(parsed.tareas_mantenimiento)
    }).run();

    res.status(201).json({
      message: 'Cultivo importado con éxito',
      cultivo: {
        ...parsed,
        semanas_optimas_siembra: parsed.semanas_optimas_siembra
      }
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/cultivos/:id
router.put('/:id', (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { nombre, familia, modo_inicio, semanas_optimas_siembra, duracion_semillero, duracion_crecimiento, duracion_cosecha, tareas_mantenimiento: tareasMantenimientoInput, mantenimiento_recurrentes } = req.body;

    const existing = db.select().from(cultivos).where(eq(cultivos.id, id)).get();
    if (!existing) {
      res.status(404).json({ error: 'Cultivo no encontrado' });
      return;
    }

    const semanasOptimasStr = Array.isArray(semanas_optimas_siembra)
      ? JSON.stringify(semanas_optimas_siembra)
      : existing.semanas_optimas_siembra;
    const mantenimientosInput = Array.isArray(tareasMantenimientoInput)
      ? tareasMantenimientoInput
      : mantenimiento_recurrentes;
    const mantenimientosStr = Array.isArray(mantenimientosInput)
      ? JSON.stringify(normalizeTareasMantenimiento(mantenimientosInput))
      : existing.tareas_mantenimiento;

    db.update(cultivos)
      .set({
        nombre: nombre || existing.nombre,
        familia: familia || existing.familia,
        modo_inicio: modo_inicio || existing.modo_inicio,
        semanas_optimas_siembra: semanasOptimasStr,
        duracion_semillero: typeof duracion_semillero === 'number' ? duracion_semillero : existing.duracion_semillero,
        duracion_crecimiento: typeof duracion_crecimiento === 'number' ? duracion_crecimiento : existing.duracion_crecimiento,
        duracion_cosecha: typeof duracion_cosecha === 'number' ? duracion_cosecha : existing.duracion_cosecha,
        tareas_mantenimiento: mantenimientosStr,
        mantenimiento_recurrentes: mantenimientosStr
      })
      .where(eq(cultivos.id, id))
      .run();

    const updated = db.select().from(cultivos).where(eq(cultivos.id, id)).get();
    const tareas_mantenimiento = normalizeTareasMantenimiento(JSON.parse(
      updated?.tareas_mantenimiento || updated?.mantenimiento_recurrentes || '[]'
    ));
    res.json({
      ...updated,
      semanas_optimas_siembra: JSON.parse(updated?.semanas_optimas_siembra || '[]'),
      tareas_mantenimiento,
      mantenimiento_recurrentes: tareas_mantenimiento
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/cultivos/:id
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    db.delete(cultivos).where(eq(cultivos.id, id)).run();
    res.json({ message: 'Cultivo eliminado' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
