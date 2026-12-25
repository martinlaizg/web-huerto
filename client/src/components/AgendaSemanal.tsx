import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { HitoTarea } from '../types';
import { getMondayOfWeek, getISOWeek, formatShortDate } from '../App';
import { CheckSquare, Square, Calendar, ArrowRight, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  tareas: HitoTarea[];
  semana: number;
  anio: number;
  semanasVisibles: number;
  onSemanaChange: (semana: number, anio: number) => void;
  onToggleCompletado: (id: string, completado: boolean) => void;
  onMoveTarea: (id: string, nuevaSemana: number, nuevoAnio: number, cascada: boolean) => void;
}

export const AgendaSemanal: React.FC<Props> = ({
  tareas,
  semana,
  anio,
  semanasVisibles,
  onSemanaChange,
  onToggleCompletado,
  onMoveTarea
}) => {
  const [movingTaskId, setMovingTaskId] = useState<string | null>(null);
  const [targetWeek, setTargetWeek] = useState<number>(semana);
  const [targetYear, setTargetYear] = useState<number>(anio);
  const [useCascada, setUseCascada] = useState<boolean>(true);

  const prevWeek = () => {
    if (semana === 1) onSemanaChange(52, anio - 1);
    else onSemanaChange(semana - 1, anio);
  };

  const nextWeek = () => {
    if (semana === 52) onSemanaChange(1, anio + 1);
    else onSemanaChange(semana + 1, anio);
  };

  const goToCurrentWeek = () => {
    const current = getISOWeek(new Date());
    onSemanaChange(current.week, current.year);
  };

  const semanasAgenda = Array.from({ length: semanasVisibles }, (_, index) => {
    const total = (anio * 52) + (semana - 1) + index;
    return {
      anio: Math.floor(total / 52),
      semana: (total % 52) + 1
    };
  });

  const getTareasSemana = (week: number, year: number) => tareas.filter(
    t => t.semana_objetivo === week && t.anio_objetivo === year
  );

  const handleMoveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (movingTaskId) {
      onMoveTarea(movingTaskId, targetWeek, targetYear, useCascada);
      setMovingTaskId(null);
    }
  };

  const renderCategoryBlock = (
    title: string,
    items: HitoTarea[],
    badgeColor: string,
    borderColor: string
  ) => {
    if (items.length === 0) return null;

    return (
      <div className={`border-l-2 ${borderColor} pl-3`}>
        <div className="flex items-center gap-2 mb-1">
          <span className={`w-2.5 h-2.5 rounded-full ${badgeColor}`}></span>
          <h3 className="font-bold text-slate-100 text-sm">{title}</h3>
          <span className="text-[11px] text-slate-500">{items.length}</span>
        </div>

        <div className="divide-y divide-slate-800">
          {items.map(tarea => (
            <div
              key={tarea.id}
              className={`flex items-center gap-2 py-2 ${tarea.completado ? 'opacity-50' : ''}`}
            >
              <button
                onClick={() => onToggleCompletado(tarea.id, !tarea.completado)}
                className="shrink-0 text-emerald-400 hover:text-emerald-300 transition focus:outline-none"
                title={tarea.completado ? 'Marcar como pendiente' : 'Marcar como completada'}
              >
                {tarea.completado ? (
                  <CheckSquare className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Square className="w-4 h-4 text-slate-500" />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <div className={`text-sm font-semibold text-slate-100 leading-tight ${tarea.completado ? 'line-through' : ''}`}>
                  {tarea.descripcion}
                </div>
                {tarea.cultivo_nombre && (
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                    <span className="font-medium text-emerald-700">{tarea.cultivo_nombre}</span>
                    <span>•</span>
                    <span className="text-slate-500">{tarea.cultivo_familia}</span>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  setMovingTaskId(tarea.id);
                  setTargetWeek(tarea.semana_objetivo);
                  setTargetYear(tarea.anio_objetivo);
                }}
                className="shrink-0 p-1.5 text-slate-500 hover:text-sky-400 transition"
                title="Reajustar semana de la tarea"
              >
                <Calendar className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const mondayDate = getMondayOfWeek(semana, anio);
  const ultimaSemana = semanasAgenda[semanasAgenda.length - 1];
  const sundayDate = new Date(getMondayOfWeek(ultimaSemana.semana, ultimaSemana.anio));
  sundayDate.setDate(sundayDate.getDate() + 6);

  return (
    <div className="space-y-6">
      {/* Header semana selector */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between bg-[#fffdf7] p-3 sm:p-5 rounded-2xl border border-[#ded3bd] shadow-sm gap-3 sm:gap-4">
        <div className="flex items-center gap-3">
          <div className="shrink-0 p-2 sm:p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
            <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-black text-[#314234] leading-tight">
              Agenda de <span className="text-emerald-700">{semanasVisibles} semanas</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-emerald-700 font-medium mt-1 leading-tight">
              Semana {semana} ({anio}) al {ultimaSemana.semana} ({ultimaSemana.anio})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] sm:flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={prevWeek}
            className="h-10 sm:h-auto p-2.5 rounded-xl bg-[#f5efdf] hover:bg-[#ebe0c9] text-[#415340] border border-[#ded3bd] transition flex items-center justify-center"
            title="Semana anterior"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="h-10 sm:h-auto px-3 sm:px-4 py-1.5 sm:py-2 bg-[#f5efdf] rounded-xl text-xs font-bold border border-[#ded3bd] text-[#415340] text-center flex flex-col justify-center">
            <div>Semana {semana} / 52</div>
            <div className="text-[10px] text-emerald-700 font-medium">Inicia Lun {formatShortDate(mondayDate)}</div>
          </div>
          <button
            onClick={nextWeek}
            className="h-10 sm:h-auto p-2.5 rounded-xl bg-[#f5efdf] hover:bg-[#ebe0c9] text-[#415340] border border-[#ded3bd] transition flex items-center justify-center"
            title="Semana siguiente"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button
            onClick={goToCurrentWeek}
            className="col-span-3 sm:col-span-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white border border-emerald-800 text-xs font-bold transition whitespace-nowrap"
            title="Volver a la semana actual"
          >
            <Calendar className="w-4 h-4" />
            <span>Semana actual</span>
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {semanasAgenda.map(item => {
          const tareasSemana = getTareasSemana(item.semana, item.anio);
          const weekMonday = getMondayOfWeek(item.semana, item.anio);
          const weekSunday = new Date(weekMonday);
          weekSunday.setDate(weekSunday.getDate() + 6);

          return (
            <section key={`${item.anio}-${item.semana}`} className="space-y-3">
              <div className="border-b border-[#ded3bd] pb-2">
                <h3 className="flex flex-wrap items-baseline gap-x-2 text-lg font-black text-[#314234]">
                  <span>Semana {item.semana} <span className="text-emerald-700">({item.anio})</span></span>
                  <span className="text-xs text-emerald-700 font-medium">
                    {formatShortDate(weekMonday)} - {formatShortDate(weekSunday)}
                  </span>
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                {renderCategoryBlock('Siembra / Semillero', tareasSemana.filter(t => t.tipo_accion === 'siembra'), 'bg-emerald-500', 'border-emerald-500/50')}
                {renderCategoryBlock('Trasplante / Aclareo', tareasSemana.filter(t => t.tipo_accion === 'trasplante'), 'bg-sky-500', 'border-sky-500/50')}
                {renderCategoryBlock('Mantenimiento', tareasSemana.filter(t => t.tipo_accion === 'mantenimiento'), 'bg-amber-500', 'border-amber-500/50')}
                {renderCategoryBlock('Cosecha', tareasSemana.filter(t => t.tipo_accion === 'cosecha'), 'bg-fuchsia-500', 'border-fuchsia-500/50')}
              </div>
            </section>
          );
        })}
      </div>

      {/* Modal para mover tarea con recálculo dinámico en cascada */}
      {movingTaskId && createPortal(
        <div className="fixed inset-0 w-screen h-screen bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-[100]" role="dialog" aria-modal="true">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
              <RefreshCw className="w-5 h-5 text-sky-400" />
              <span>Reajuste Dinámico de Semana</span>
            </h3>

            <form onSubmit={handleMoveSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                  Nueva Semana (1-52)
                </label>
                <input
                  type="number"
                  min="1"
                  max="52"
                  value={targetWeek}
                  onChange={e => setTargetWeek(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                  Año
                </label>
                <input
                  type="number"
                  value={targetYear}
                  onChange={e => setTargetYear(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  required
                />
              </div>

              <div className="flex items-center space-x-3 bg-slate-900/60 p-3 rounded-lg border border-slate-700">
                <input
                  type="checkbox"
                  id="cascada"
                  checked={useCascada}
                  onChange={e => setUseCascada(e.target.checked)}
                  className="w-4 h-4 text-sky-500 rounded focus:ring-sky-400 bg-slate-800 border-slate-600"
                />
                <label htmlFor="cascada" className="text-sm text-slate-200 cursor-pointer">
                  <strong>Recálculo en cascada:</strong> desplazar tareas futuras de esta plantación manteniendo el desfase.
                </label>
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setMovingTaskId(null)}
                  className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm font-medium transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium transition flex items-center space-x-1"
                >
                  <span>Confirmar Cambios</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
