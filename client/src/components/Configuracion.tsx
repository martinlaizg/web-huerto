import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Settings2, Upload } from 'lucide-react';
import { ImportadorCultivos } from './ImportadorCultivos';

interface Props {
  cultivos: number;
  plantaciones: number;
  tareas: number;
  semanasVisibles: number;
  onSemanasVisiblesChange: (value: number) => void;
  onExportar: () => void;
  onImportSuccess: () => void;
  onRestoreSuccess: () => void;
}

export const Configuracion: React.FC<Props> = ({ cultivos, plantaciones, tareas, semanasVisibles, onSemanasVisiblesChange, onExportar, onImportSuccess, onRestoreSuccess }) => {
  const [restaurando, setRestaurando] = useState(false);
  const [mensajeRestauracion, setMensajeRestauracion] = useState<string | null>(null);
  const [errorRestauracion, setErrorRestauracion] = useState<string | null>(null);

  const handleCopiaSeleccionada = (event: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = event.target.files?.[0];
    event.target.value = '';
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = async () => {
      try {
        const copia = JSON.parse(String(lector.result));
        if (!window.confirm('Restaurar esta copia reemplazará todos los cultivos, plantaciones y tareas actuales. ¿Quieres continuar?')) return;
        setRestaurando(true);
        setMensajeRestauracion(null);
        setErrorRestauracion(null);
        const respuesta = await fetch('/api/copias-seguridad/importar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(copia)
        });
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || 'No se pudo restaurar la copia.');
        setMensajeRestauracion(`Copia restaurada: ${datos.cultivos} cultivos, ${datos.plantaciones} plantaciones y ${datos.tareas} tareas.`);
        onRestoreSuccess();
      } catch (error: any) {
        setErrorRestauracion(error.message || 'El archivo no es un JSON válido.');
      } finally {
        setRestaurando(false);
      }
    };
    lector.readAsText(archivo);
  };

  return <div className="space-y-5">
    <ImportadorCultivos onImportSuccess={onImportSuccess} />

    <section className="bg-slate-900/90 backdrop-blur-md p-6 rounded-2xl border border-slate-800 shadow-2xl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-black text-white">Agenda semanal</h2>
          <p className="text-xs text-slate-400 mt-1">Número de semanas futuras que se muestran desde la semana seleccionada.</p>
        </div>
        <label className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span>Semanas visibles</span>
          <input
            type="number"
            min={1}
            max={12}
            value={semanasVisibles}
            onChange={e => {
              const value = Number(e.target.value);
              if (Number.isInteger(value)) onSemanasVisiblesChange(Math.min(12, Math.max(1, value)));
            }}
            className="w-20 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-emerald-500"
          />
        </label>
      </div>
    </section>

    <section className="bg-slate-900/90 backdrop-blur-md p-6 rounded-2xl border border-slate-800 shadow-2xl">
      <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
        <div className="p-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
          <Settings2 className="w-5 h-5 text-emerald-600" />
        </div>
        <div>
          <h2 className="text-xl font-black text-white">Configuración y datos</h2>
          <p className="text-xs text-slate-400">Importa variedades y guarda una copia de seguridad de tu huerto.</p>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-100">Exportar copia de seguridad</h3>
          <p className="mt-1 text-xs text-slate-400">Se descargará un JSON con {cultivos} cultivos, {plantaciones} plantaciones y {tareas} tareas.</p>
        </div>
        <button
          onClick={onExportar}
          className="shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm transition"
        >
          <Download className="w-4 h-4" />
          Exportar datos
        </button>
      </div>

      <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-950/20 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-100">Restaurar copia de seguridad</h3>
          <p className="mt-1 text-xs text-slate-400">Selecciona un JSON exportado por esta aplicación. Sustituirá los datos actuales.</p>
        </div>
        <label className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9a6a2f] hover:bg-[#805625] text-white text-xs font-bold shadow-sm transition cursor-pointer ${restaurando ? 'opacity-50 pointer-events-none' : ''}`}>
          <Upload className="w-4 h-4" />
          {restaurando ? 'Restaurando...' : 'Importar copia'}
          <input type="file" accept="application/json,.json" onChange={handleCopiaSeleccionada} className="hidden" disabled={restaurando} />
        </label>
      </div>

      {mensajeRestauracion && <div className="mt-4 p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-700 text-xs flex gap-2"><CheckCircle2 className="w-4 h-4 shrink-0" />{mensajeRestauracion}</div>}
      {errorRestauracion && <div className="mt-4 p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-700 text-xs flex gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{errorRestauracion}</div>}
    </section>

  </div>;
};
