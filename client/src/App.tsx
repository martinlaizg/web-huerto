import React, { useState, useEffect } from 'react';
import { Cultivo, Plantacion, HitoTarea } from './types';
import { AgendaSemanal } from './components/AgendaSemanal';
import { Gantt52 } from './components/Gantt52';
import { PlantacionesList } from './components/PlantacionesList';
import { CultivosList } from './components/CultivosList';
import { Configuracion } from './components/Configuracion';
import { Calendar, Sprout, BarChart3, BookOpen, Settings2, Menu, X } from 'lucide-react';

export function getISOWeek(date: Date): { week: number; year: number } {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return { week: weekNo, year: d.getUTCFullYear() };
}

export function getMondayOfWeek(week: number, year: number): Date {
  const simple = new Date(year, 0, 4);
  const dayOfWeek = simple.getDay() || 7;
  const isoMondayStart = new Date(simple);
  isoMondayStart.setDate(simple.getDate() - (dayOfWeek - 1));
  isoMondayStart.setDate(isoMondayStart.getDate() + (week - 1) * 7);
  return isoMondayStart;
}

export function formatShortDate(date: Date): string {
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${date.getDate()} ${meses[date.getMonth()]}`;
}

type Tab = 'agenda' | 'gantt' | 'plantaciones' | 'cultivos' | 'configuracion';

const tabRoutes: Record<string, Tab> = {
  '/agenda': 'agenda',
  '/gantt': 'gantt',
  '/plantaciones': 'plantaciones',
  '/cultivos': 'cultivos',
  '/configuracion': 'configuracion'
};

const getTabFromPath = (pathname: string): Tab => {
  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  return tabRoutes[normalizedPath] ?? 'agenda';
};

export function App() {
  const [tab, setTab] = useState<Tab>(() => getTabFromPath(window.location.pathname));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const now = new Date();
  const currentISO = getISOWeek(now);

  const [semanaActual, setSemanaActual] = useState<number>(currentISO.week);
  const [anioActual, setAnioActual] = useState<number>(currentISO.year);
  const [semanasVisibles, setSemanasVisibles] = useState<number>(() => {
    const stored = Number(localStorage.getItem('huerto-semanas-agenda'));
    return Number.isInteger(stored) && stored >= 1 && stored <= 12 ? stored : 4;
  });

  const [cultivos, setCultivos] = useState<Cultivo[]>([]);
  const [plantaciones, setPlantaciones] = useState<Plantacion[]>([]);
  const [tareas, setTareas] = useState<HitoTarea[]>([]);

  const navigateTo = (nextTab: Tab) => {
    const nextPath = `/${nextTab}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setTab(nextTab);
    setMobileMenuOpen(false);
  };

  const fetchCultivos = async () => {
    try {
      const res = await fetch('/api/cultivos');
      const data = await res.json();
      setCultivos(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchPlantaciones = async () => {
    try {
      const res = await fetch('/api/plantaciones');
      const data = await res.json();
      setPlantaciones(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTareas = async () => {
    try {
      const res = await fetch('/api/tareas');
      const data = await res.json();
      setTareas(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchCultivos();
    fetchPlantaciones();
    fetchTareas();
  }, []);

  useEffect(() => {
    const syncRoute = () => setTab(getTabFromPath(window.location.pathname));
    const route = getTabFromPath(window.location.pathname);
    const routePath = `/${route}`;
    if (window.location.pathname !== routePath) {
      window.history.replaceState({}, '', routePath);
    }
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);

  useEffect(() => {
    localStorage.setItem('huerto-semanas-agenda', String(semanasVisibles));
  }, [semanasVisibles]);

  const handleToggleCompletado = async (id: string, completado: boolean) => {
    try {
      await fetch(`/api/tareas/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completado })
      });
      fetchTareas();
    } catch (e) {
      console.error(e);
    }
  };

  const handleMoveTarea = async (id: string, nuevaSemana: number, nuevoAnio: number, cascada: boolean) => {
    try {
      await fetch(`/api/tareas/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          semana_objetivo: nuevaSemana,
          anio_objetivo: nuevoAnio,
          cascada
        })
      });
      fetchTareas();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCrearPlantacion = async (cultivoId: string, anio: number, semanaInicio: number) => {
    try {
      await fetch('/api/plantaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cultivo_id: cultivoId, anio, semana_inicio: semanaInicio })
      });
      fetchPlantaciones();
      fetchTareas();
      navigateTo('agenda');
    } catch (e) {
      console.error(e);
    }
  };

  const handleEditarPlantacion = async (id: string, cultivoId: string, anio: number, semanaInicio: number, estado: string) => {
    try {
      await fetch(`/api/plantaciones/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cultivo_id: cultivoId, anio, semana_inicio: semanaInicio, estado })
      });
      fetchPlantaciones();
      fetchTareas();
    } catch (e) {
      console.error(e);
    }
  };

  const handleEliminarPlantacion = async (id: string) => {
    try {
      await fetch(`/api/plantaciones/${id}`, { method: 'DELETE' });
      fetchPlantaciones();
      fetchTareas();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCrearCultivo = async (data: Omit<Cultivo, 'id'>) => {
    try {
      await fetch('/api/cultivos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      fetchCultivos();
    } catch (e) {
      console.error(e);
    }
  };

  const handleEditarCultivo = async (id: string, data: Partial<Cultivo>) => {
    try {
      await fetch(`/api/cultivos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      fetchCultivos();
      fetchPlantaciones();
    } catch (e) {
      console.error(e);
    }
  };

  const handleEliminarCultivo = async (id: string) => {
    try {
      await fetch(`/api/cultivos/${id}`, { method: 'DELETE' });
      fetchCultivos();
    } catch (e) {
      console.error(e);
    }
  };

  const handleExportarDatos = () => {
    const fechaExportacion = new Date();
    const exportacion = {
      formato: 'huerto-autoconsumo',
      version: 1,
      exportado_en: fechaExportacion.toISOString(),
      catalogo: cultivos,
      plantaciones,
      tareas
    };
    const archivo = new Blob([JSON.stringify(exportacion, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement('a');
    const fechaArchivo = fechaExportacion.toISOString().slice(0, 10);
    enlace.href = url;
    enlace.download = `huerto-autoconsumo-${fechaArchivo}.json`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen text-stone-800 font-sans pb-16 selection:bg-lime-300 selection:text-stone-900">
      {/* Header Bar */}
      <header className="bg-[#fffdf7]/90 backdrop-blur-md border-b border-[#ded3bd] sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4 flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4">
          <div className="w-full md:w-auto flex items-center gap-3 min-w-0">
            <div className="shrink-0 p-1 bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/30 rounded-2xl shadow-inner">
              <img src="/huerto-icon.svg" alt="" className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#294733] leading-tight">
                  Huerto <span className="bg-gradient-to-r from-emerald-700 to-lime-600 bg-clip-text text-transparent">Autoconsumo</span>
                </h1>
                <span className="hidden lg:inline-flex text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-lime-100 text-lime-800 border border-lime-700/20 tracking-wider whitespace-nowrap">
                  cuaderno de cultivo
                </span>
              </div>
              <p className="hidden sm:block text-xs text-stone-500 font-medium leading-4 mt-1">Planificación de siembras, cuidados y cosechas por semanas</p>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(open => !open)}
              className="md:hidden shrink-0 p-2.5 rounded-xl border border-[#ded3bd] bg-[#f5efdf] text-emerald-800 hover:bg-[#ebe0c9] transition"
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          <div className="w-full md:w-auto flex items-center">
            <div className="flex items-center justify-center gap-2 w-full md:w-auto bg-[#f5efdf] px-3 sm:px-4 py-2 rounded-xl border border-[#dfd2b7] text-xs shadow-sm">
              <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="text-stone-500 font-medium">Hoy:</span>
              <span className="font-bold text-emerald-800 text-sm whitespace-nowrap">
                Semana {currentISO.week} ({currentISO.year})
              </span>
              <span className="text-stone-500 text-[11px] font-medium border-l border-[#d9cdb5] pl-2 whitespace-nowrap">
                Lun {formatShortDate(getMondayOfWeek(currentISO.week, currentISO.year))}
              </span>
            </div>
          </div>
        </div>
        <nav className={`max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pb-3 ${mobileMenuOpen ? 'block' : 'hidden'} md:block md:overflow-x-auto md:scrollbar-none`}>
          <div className="flex flex-col md:flex-row flex-nowrap gap-2 p-1.5 w-full md:w-max md:min-w-full bg-[#f5efdf] rounded-2xl border border-[#ded3bd] shadow-sm">
            <a href="/agenda" onClick={e => { e.preventDefault(); navigateTo('agenda'); }} className={`shrink-0 flex items-center space-x-2.5 px-3 sm:px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 whitespace-nowrap ${tab === 'agenda' ? 'bg-emerald-700 text-white shadow-md shadow-emerald-950/20' : 'text-stone-500 hover:text-emerald-900 hover:bg-lime-50'}`}>
              <Calendar className="w-4 h-4 shrink-0" /><span>Agenda Semanal</span>
            </a>
            <a href="/gantt" onClick={e => { e.preventDefault(); navigateTo('gantt'); }} className={`shrink-0 flex items-center space-x-2.5 px-3 sm:px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 whitespace-nowrap ${tab === 'gantt' ? 'bg-[#517b5b] text-white shadow-md shadow-emerald-950/20' : 'text-stone-500 hover:text-emerald-900 hover:bg-lime-50'}`}>
              <BarChart3 className="w-4 h-4 shrink-0" /><span>Gantt 52 Semanas</span>
            </a>
            <a href="/plantaciones" onClick={e => { e.preventDefault(); navigateTo('plantaciones'); }} className={`shrink-0 flex items-center space-x-2.5 px-3 sm:px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 whitespace-nowrap ${tab === 'plantaciones' ? 'bg-emerald-700 text-white shadow-md shadow-emerald-950/20' : 'text-stone-500 hover:text-emerald-900 hover:bg-lime-50'}`}>
              <Sprout className="w-4 h-4 shrink-0" /><span>Plantaciones ({plantaciones.length})</span>
            </a>
            <a href="/cultivos" onClick={e => { e.preventDefault(); navigateTo('cultivos'); }} className={`shrink-0 flex items-center space-x-2.5 px-3 sm:px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 whitespace-nowrap ${tab === 'cultivos' ? 'bg-[#55705b] text-white shadow-md' : 'text-stone-500 hover:text-emerald-900 hover:bg-lime-50'}`}>
              <BookOpen className="w-4 h-4 shrink-0" /><span>Catálogo ({cultivos.length})</span>
            </a>
            <a href="/configuracion" onClick={e => { e.preventDefault(); navigateTo('configuracion'); }} className={`shrink-0 flex items-center space-x-2.5 px-3 sm:px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 whitespace-nowrap ${tab === 'configuracion' ? 'bg-[#55705b] text-white shadow-md' : 'text-stone-500 hover:text-emerald-900 hover:bg-lime-50'}`}>
              <Settings2 className="w-4 h-4 shrink-0" /><span>Configuración</span>
            </a>
          </div>
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {tab === 'agenda' && (
          <AgendaSemanal
            tareas={tareas}
            semana={semanaActual}
            anio={anioActual}
            semanasVisibles={semanasVisibles}
            onSemanaChange={(w, y) => {
              setSemanaActual(w);
              setAnioActual(y);
            }}
            onToggleCompletado={handleToggleCompletado}
            onMoveTarea={handleMoveTarea}
          />
        )}

        {tab === 'gantt' && (
          <Gantt52
            plantaciones={plantaciones}
            tareas={tareas}
            anioActual={currentISO.year}
            semanaActual={currentISO.week}
          />
        )}

        {tab === 'plantaciones' && (
          <PlantacionesList
            plantaciones={plantaciones}
            cultivos={cultivos}
            semanaActual={currentISO.week}
            anioActual={currentISO.year}
            onCrearPlantacion={handleCrearPlantacion}
            onEditarPlantacion={handleEditarPlantacion}
            onEliminarPlantacion={handleEliminarPlantacion}
          />
        )}

        {tab === 'cultivos' && (
          <CultivosList
            cultivos={cultivos}
            onCrearCultivo={handleCrearCultivo}
            onEditarCultivo={handleEditarCultivo}
            onEliminarCultivo={handleEliminarCultivo}
          />
        )}

        {tab === 'configuracion' && (
          <Configuracion
            cultivos={cultivos.length}
            plantaciones={plantaciones.length}
            tareas={tareas.length}
            semanasVisibles={semanasVisibles}
            onSemanasVisiblesChange={setSemanasVisibles}
            onExportar={handleExportarDatos}
            onImportSuccess={fetchCultivos}
            onRestoreSuccess={() => {
              fetchCultivos();
              fetchPlantaciones();
              fetchTareas();
            }}
          />
        )}
      </main>
    </div>
  );
}

export default App;
