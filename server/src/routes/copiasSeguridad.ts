import { Request, Response, Router } from 'express';
import { sqlite } from '../db';
import { normalizeTareasMantenimiento } from '../services/mantenimiento';

const router = Router();

type CopiaSeguridad = {
  formato: string;
  version: number;
  catalogo: any[];
  plantaciones: any[];
  tareas: any[];
};

router.post('/importar', (req: Request, res: Response) => {
  try {
    const copia = req.body as CopiaSeguridad;
    if (copia?.formato !== 'huerto-autoconsumo' || copia.version !== 1 ||
      !Array.isArray(copia.catalogo) || !Array.isArray(copia.plantaciones) || !Array.isArray(copia.tareas)) {
      res.status(400).json({ error: 'La copia no tiene un formato válido de Huerto Autoconsumo.' });
      return;
    }

    const idsCultivos = new Set(copia.catalogo.map(c => c?.id));
    const idsPlantaciones = new Set(copia.plantaciones.map(p => p?.id));
    const datosValidos = copia.catalogo.every(c => c?.id && c.nombre && c.familia && c.modo_inicio && Array.isArray(c.semanas_optimas_siembra)) &&
      copia.plantaciones.every(p => p?.id && idsCultivos.has(p.cultivo_id) && Number.isInteger(p.anio) && Number.isInteger(p.semana_inicio)) &&
      copia.tareas.every(t => t?.id && idsPlantaciones.has(t.plantacion_id) && Number.isInteger(t.anio_objetivo) && Number.isInteger(t.semana_objetivo) && t.tipo_accion && t.descripcion);

    if (!datosValidos) {
      res.status(400).json({ error: 'La copia contiene registros incompletos o referencias no válidas.' });
      return;
    }

    sqlite.transaction(() => {
      sqlite.prepare('DELETE FROM hitos_tareas').run();
      sqlite.prepare('DELETE FROM plantaciones').run();
      sqlite.prepare('DELETE FROM cultivos').run();

      const insertarCultivo = sqlite.prepare(`INSERT INTO cultivos
        (id, nombre, familia, modo_inicio, semanas_optimas_siembra, duracion_semillero, duracion_crecimiento, duracion_cosecha, tareas_mantenimiento, mantenimiento_recurrentes)
        VALUES (@id, @nombre, @familia, @modo_inicio, @semanas_optimas_siembra, @duracion_semillero, @duracion_crecimiento, @duracion_cosecha, @tareas_mantenimiento, @mantenimiento_recurrentes)`);
      for (const cultivo of copia.catalogo) {
        const tareas_mantenimiento = JSON.stringify(normalizeTareasMantenimiento(
          Array.isArray(cultivo.tareas_mantenimiento)
            ? cultivo.tareas_mantenimiento
            : cultivo.mantenimiento_recurrentes
        ));
        insertarCultivo.run({
          ...cultivo,
          semanas_optimas_siembra: JSON.stringify(cultivo.semanas_optimas_siembra),
          tareas_mantenimiento,
          mantenimiento_recurrentes: tareas_mantenimiento
        });
      }

      const insertarPlantacion = sqlite.prepare('INSERT INTO plantaciones (id, cultivo_id, anio, semana_inicio, estado) VALUES (@id, @cultivo_id, @anio, @semana_inicio, @estado)');
      for (const plantacion of copia.plantaciones) insertarPlantacion.run({ ...plantacion, estado: plantacion.estado || 'activa' });

      const insertarTarea = sqlite.prepare('INSERT INTO hitos_tareas (id, plantacion_id, semana_objetivo, anio_objetivo, tipo_accion, descripcion, completado) VALUES (@id, @plantacion_id, @semana_objetivo, @anio_objetivo, @tipo_accion, @descripcion, @completado)');
      for (const tarea of copia.tareas) insertarTarea.run({ ...tarea, completado: tarea.completado ? 1 : 0 });
    })();

    res.json({ message: 'Copia de seguridad restaurada.', cultivos: copia.catalogo.length, plantaciones: copia.plantaciones.length, tareas: copia.tareas.length });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'No se pudo restaurar la copia.' });
  }
});

export default router;
