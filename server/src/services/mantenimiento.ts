export type TareaMantenimiento =
	| {
		tarea: string;
		tipo: 'recurrente';
		frecuencia_semanas: number;
	}
	| {
		tarea: string;
		tipo: 'puntual';
		semana_desde_inicio: number;
	};

export function normalizeTareasMantenimiento(input: unknown): TareaMantenimiento[] {
	if (!Array.isArray(input)) return [];

	const tareas: TareaMantenimiento[] = [];
	for (const item of input) {
		if (!item || typeof item.tarea !== 'string' || !item.tarea.trim()) continue;
		if (/^riego\b/i.test(item.tarea.trim())) continue;

		if (item.tipo === 'puntual' || (item.tipo !== 'recurrente' && Number.isFinite(Number(item.semana_desde_inicio)))) {
			const semana = Number(item.semana_desde_inicio);
			if (Number.isInteger(semana) && semana >= 1 && semana <= 52) {
				tareas.push({ tarea: item.tarea.trim(), tipo: 'puntual', semana_desde_inicio: semana });
			}
			continue;
		}

		const frecuencia = Number(item.frecuencia_semanas);
		if (Number.isInteger(frecuencia) && frecuencia > 0) {
			tareas.push({ tarea: item.tarea.trim(), tipo: 'recurrente', frecuencia_semanas: frecuencia });
		}
	}

	return tareas;
}
