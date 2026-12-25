import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Cultivo, TareaMantenimiento } from '../types';
import { BookOpen, Trash2, Calendar, Clock, Edit2, Plus, X } from 'lucide-react';

interface Props {
  cultivos: Cultivo[];
  onCrearCultivo: (data: Omit<Cultivo, 'id'>) => void;
  onEditarCultivo: (id: string, data: Partial<Cultivo>) => void;
  onEliminarCultivo: (id: string) => void;
}

type MantenimientoFormItem = {
  tarea: string;
  tipo: 'recurrente' | 'puntual';
  frecuencia_semanas: number;
  semana_desde_inicio: number;
};

export const CultivosList: React.FC<Props> = ({ cultivos, onCrearCultivo, onEditarCultivo, onEliminarCultivo }) => {
  const [showModal, setShowModal] = useState(false);
  const [editingCultivo, setEditingCultivo] = useState<Cultivo | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Campos formulario edición
  const [nombre, setNombre] = useState<string>('');
  const [familia, setFamilia] = useState<string>('');
  const [modoInicio, setModoInicio] = useState<'semillero' | 'directa'>('semillero');
  const [semanasOptimas, setSemanasOptimas] = useState<string>('');
  const [duracionSemillero, setDuracionSemillero] = useState<number>(0);
  const [duracionCrecimiento, setDuracionCrecimiento] = useState<number>(0);
  const [duracionCosecha, setDuracionCosecha] = useState<number>(0);
  const [mantenimientos, setMantenimientos] = useState<MantenimientoFormItem[]>([]);

  const resetForm = () => {
    setNombre('');
    setFamilia('');
    setModoInicio('semillero');
    setSemanasOptimas('');
    setDuracionSemillero(0);
    setDuracionCrecimiento(0);
    setDuracionCosecha(0);
    setMantenimientos([]);
  };

  const openNewModal = () => {
    setEditingCultivo(null);
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (c: Cultivo) => {
    setEditingCultivo(c);
    setNombre(c.nombre);
    setFamilia(c.familia);
    setModoInicio(c.modo_inicio);
    setSemanasOptimas(c.semanas_optimas_siembra.join(', '));
    setDuracionSemillero(c.duracion_semillero);
    setDuracionCrecimiento(c.duracion_crecimiento);
    setDuracionCosecha(c.duracion_cosecha);
    const tareas = c.tareas_mantenimiento ?? c.mantenimiento_recurrentes ?? [];
    setMantenimientos(tareas.map(item => ({
      tarea: item.tarea,
      tipo: item.tipo,
      frecuencia_semanas: item.tipo === 'recurrente' ? item.frecuencia_semanas : 1,
      semana_desde_inicio: item.tipo === 'puntual' ? item.semana_desde_inicio : 1
    })));
    setShowModal(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSemanas = semanasOptimas
      .split(',')
      .map(s => parseInt(s.trim()))
      .filter(n => !isNaN(n) && n >= 1 && n <= 52);
    const parsedMantenimientos: TareaMantenimiento[] = mantenimientos
      .filter(item => item.tarea.trim())
      .map(item => item.tipo === 'puntual'
        ? { tarea: item.tarea.trim(), tipo: 'puntual', semana_desde_inicio: item.semana_desde_inicio }
        : { tarea: item.tarea.trim(), tipo: 'recurrente', frecuencia_semanas: item.frecuencia_semanas });

    const data = {
      nombre,
      familia,
      modo_inicio: modoInicio,
      semanas_optimas_siembra: parsedSemanas,
      duracion_semillero: duracionSemillero,
      duracion_crecimiento: duracionCrecimiento,
      duracion_cosecha: duracionCosecha,
      tareas_mantenimiento: parsedMantenimientos
    };

    if (editingCultivo) {
      onEditarCultivo(editingCultivo.id, data);
    } else {
      onCrearCultivo(data);
    }
    setShowModal(false);
    setEditingCultivo(null);
  };

  return (
    <div className="space-y-5 bg-slate-900/90 backdrop-blur-md p-6 rounded-2xl border border-slate-800 shadow-2xl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-purple-500/10 border border-purple-500/30 rounded-xl">
            <BookOpen className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">Catálogo de Cultivos Disponibles</h2>
            <p className="text-xs text-slate-400">Variedades registradas y sus parámetros agronómicos</p>
          </div>
        </div>
        <button
          type="button"
          onClick={openNewModal}
          className="w-full sm:w-auto px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-sm font-bold transition shadow-md"
        >
          Nuevo cultivo
        </button>
      </div>

      {cultivos.length === 0 ? (
        <div className="text-center py-16 text-slate-500 italic bg-slate-950/40 rounded-xl border border-dashed border-slate-800">
          No hay cultivos en el catálogo. Importa una plantilla YAML o JSON para añadir variedades.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cultivos.map(c => (
            <div
              key={c.id}
              className="p-5 rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 hover:border-slate-700 transition shadow-lg space-y-3.5 relative group"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white group-hover:text-emerald-400 transition">{c.nombre}</h3>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-semibold mt-1 inline-block">
                    {c.familia}
                  </span>
                </div>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => openEditModal(c)}
                    className="text-slate-500 hover:text-purple-400 p-1.5 rounded-lg hover:bg-slate-800 transition"
                    title="Editar variedad"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setConfirmDeleteId(c.id)}
                    className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-800 transition"
                    title="Eliminar cultivo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-xs text-slate-300 space-y-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                <div className="flex items-center space-x-1.5 text-slate-400 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Semanas óptimas de siembra:</span>
                </div>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {c.semanas_optimas_siembra.length > 0 ? (
                    c.semanas_optimas_siembra.map(w => (
                      <span key={w} className="px-2 py-0.5 bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 rounded-lg text-[11px] font-bold">
                        Sem {w}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-500 italic">No especificadas</span>
                  )}
                </div>

                <div className="flex items-center space-x-1.5 text-slate-400 font-medium pt-1">
                  <Clock className="w-3.5 h-3.5 text-sky-400" />
                  <span>Fases de duración:</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300 pt-0.5">
                  {c.modo_inicio === 'semillero' && (
                    <div className="bg-slate-900 px-2 py-1 rounded border border-slate-800">
                      Semillero: <strong className="text-emerald-400">{c.duracion_semillero} sem</strong>
                    </div>
                  )}
                  <div className="bg-slate-900 px-2 py-1 rounded border border-slate-800">
                    Crecimiento: <strong className="text-sky-400">{c.duracion_crecimiento} sem</strong>
                  </div>
                  <div className="bg-slate-900 px-2 py-1 rounded border border-slate-800">
                    Cosecha: <strong className="text-fuchsia-400">{c.duracion_cosecha} sem</strong>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Crear / Editar Cultivo */}
      {showModal && createPortal(
        <div className="fixed inset-0 w-screen h-screen bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-[100]" role="dialog" aria-modal="true" aria-label={editingCultivo ? 'Editar variedad agrícola' : 'Crear variedad agrícola'}>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
              <div className="p-1.5 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                <BookOpen className="w-5 h-5 text-purple-400" />
              </div>
              <span>{editingCultivo ? 'Editar Variedad Agrícola' : 'Crear Variedad Agrícola'}</span>
            </h3>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Nombre
                  </label>
                  <input
                    type="text"
                    value={nombre}
                    onChange={e => setNombre(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white text-sm focus:outline-none focus:border-purple-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Familia
                  </label>
                  <input
                    type="text"
                    value={familia}
                    onChange={e => setFamilia(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white text-sm focus:outline-none focus:border-purple-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Modo Inicio
                  </label>
                  <select
                    value={modoInicio}
                    onChange={e => setModoInicio(e.target.value as 'semillero' | 'directa')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white text-sm focus:outline-none focus:border-purple-500"
                  >
                    <option value="semillero">Semillero</option>
                    <option value="directa">Directa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Semanas Óptimas (1-52)
                  </label>
                  <input
                    type="text"
                    value={semanasOptimas}
                    onChange={e => setSemanasOptimas(e.target.value)}
                    placeholder="Ej. 9, 10, 11, 12"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                {modoInicio === 'semillero' && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Semillero (sem)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={duracionSemillero}
                      onChange={e => setDuracionSemillero(parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white text-sm focus:outline-none focus:border-purple-500"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Crecimiento (sem)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={duracionCrecimiento}
                    onChange={e => setDuracionCrecimiento(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Cosecha (sem)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={duracionCosecha}
                    onChange={e => setDuracionCosecha(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Tareas de mantenimiento
                  </label>
                  <button
                    type="button"
                    onClick={() => setMantenimientos(items => [...items, {
                      tarea: '',
                      tipo: 'recurrente',
                      frecuencia_semanas: 1,
                      semana_desde_inicio: 1
                    }])}
                    className="flex items-center gap-1 text-xs font-bold text-purple-400 hover:text-purple-300 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Añadir tarea
                  </button>
                </div>

                <div className="space-y-2">
                  {mantenimientos.map((item, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item.tarea}
                        onChange={e => setMantenimientos(items => items.map((current, itemIndex) => itemIndex === index ? { ...current, tarea: e.target.value } : current))}
                        placeholder="Ej. Tutorado y poda"
                        className="min-w-0 flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white text-sm focus:outline-none focus:border-purple-500"
                      />
                      <select
                        value={item.tipo}
                        onChange={e => setMantenimientos(items => items.map((current, itemIndex) => itemIndex === index
                          ? { ...current, tipo: e.target.value as MantenimientoFormItem['tipo'] }
                          : current))}
                        className="w-28 bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-white text-xs focus:outline-none focus:border-purple-500"
                        aria-label="Tipo de mantenimiento"
                      >
                        <option value="recurrente">Cada X sem</option>
                        <option value="puntual">Semana exacta</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={item.tipo === 'puntual' ? item.semana_desde_inicio : item.frecuencia_semanas}
                        onChange={e => setMantenimientos(items => items.map((current, itemIndex) => itemIndex === index
                          ? item.tipo === 'puntual'
                            ? { ...current, semana_desde_inicio: Math.max(1, Number(e.target.value) || 1) }
                            : { ...current, frecuencia_semanas: Math.max(1, Number(e.target.value) || 1) }
                          : current))}
                        className="w-20 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-purple-500"
                        aria-label={item.tipo === 'puntual' ? 'Semana desde el inicio' : 'Frecuencia en semanas'}
                      />
                      <button
                        type="button"
                        onClick={() => setMantenimientos(items => items.filter((_, itemIndex) => itemIndex !== index))}
                        className="p-2 text-slate-500 hover:text-rose-400 transition"
                        title="Eliminar mantenimiento"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {mantenimientos.length === 0 && (
                    <p className="text-xs text-slate-500 italic">No hay tareas de mantenimiento.</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingCultivo(null);
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition shadow-md"
                >
                  {editingCultivo ? 'Guardar Variedad' : 'Crear Variedad'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
      {/* Modal confirmación eliminar cultivo */}
      {confirmDeleteId && (() => {
        const c = cultivos.find(x => x.id === confirmDeleteId);
        return createPortal(
          <div className="fixed inset-0 w-screen h-screen bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-[100]" role="dialog" aria-modal="true">
            <div className="bg-slate-900 border border-rose-500/30 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-rose-500/10 border border-rose-500/30 rounded-xl">
                  <Trash2 className="w-5 h-5 text-rose-400" />
                </div>
                <h3 className="text-lg font-bold text-white">Eliminar cultivo</h3>
              </div>
              <p className="text-sm text-slate-300 mb-1">
                ¿Seguro que quieres eliminar{' '}
                <strong className="text-white">{c?.nombre}</strong>{' '}
                del catálogo?
              </p>
              <p className="text-xs text-slate-500 mb-6">
                Esta acción no se puede deshacer. Las plantaciones que usen esta variedad pueden verse afectadas.
              </p>
              <div className="flex items-center justify-end space-x-3">
                <button
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    onEliminarCultivo(confirmDeleteId);
                    setConfirmDeleteId(null);
                  }}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition shadow-md"
                >
                  Sí, eliminar
                </button>
              </div>
            </div>
          </div>,
          document.body
        );
      })()}
    </div>
  );
};
