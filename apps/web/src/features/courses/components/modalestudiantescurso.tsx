import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  Search,
  X,
  BookOpen,
  Award,
  Eye,
  CheckCircle2,
  Calendar,
  Shield,
  Loader2,
} from 'lucide-react';
import { academicoapi } from '../../../lib/apiacademica';
import type { curso, estudiante } from '../../../lib/esquemasapiacademica';
import { cursoetiqueta } from '../../../lib/cursoetiqueta';
import { Boton } from '../../../components/ui/boton';
import { Entrada } from '../../../components/ui/entrada';
import { ModalFichaAcademicaEstudiante } from '../../students/components/modalfichaacademicaestudiante';

interface Props {
  curso: curso;
  onCerrar: () => void;
  currentRole?: string;
}

export function ModalEstudiantesCurso({ curso, onCerrar, currentRole }: Props) {
  const [buscar, setBuscar] = useState('');
  const [estudianteFicha, setEstudianteFicha] = useState<estudiante | null>(null);

  const esDocente = currentRole === 'TEACHER';

  // Consulta de estudiantes del curso
  const estudiantesConsulta = useQuery({
    queryKey: ['course-students', curso.id],
    queryFn: () => academicoapi.listarestudiantes(undefined, 100, 0, curso.id),
  });

  const estudiantes: estudiante[] = estudiantesConsulta.data?.data || [];

  const filtrados = estudiantes.filter((e) => {
    const termino = buscar.toLowerCase().trim();
    if (!termino) return true;
    return (
      e.firstName.toLowerCase().includes(termino) ||
      e.lastName.toLowerCase().includes(termino) ||
      e.rude.toLowerCase().includes(termino)
    );
  });

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
        onClick={(e) => {
          if (e.target === e.currentTarget) onCerrar();
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-estudiantes-curso"
      >
        <div className="relative w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden my-auto flex flex-col max-h-[90vh]">
          {/* ENCABEZADO */}
          <div className="bg-slate-900 text-white p-5 sm:p-6 relative">
            <button
              type="button"
              onClick={onCerrar}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
              title="Cerrar modal (Esc)"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase bg-brand-500/20 text-brand-300 border border-brand-400/30">
                Curso y Paralelo Oficial
              </span>
              <span className="text-slate-500 text-xs">•</span>
              <span className="text-slate-300 text-xs font-medium">
                Turno {curso.shift === 'MORNING' ? 'Mañana' : curso.shift === 'AFTERNOON' ? 'Tarde' : 'Noche'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 id="titulo-estudiantes-curso" className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {cursoetiqueta(curso.name)} · Paralelo {curso.section}
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Nómina oficial de estudiantes · {estudiantes.length} inscritos de {curso.maxCapacity || 35} plazas
                </p>
              </div>

              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-mono font-bold text-lg text-brand-400 shrink-0">
                {curso.section}
              </div>
            </div>

            {/* Aviso informativo */}
            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-2 text-xs text-slate-300">
              <Shield className={`w-4 h-4 ${esDocente ? 'text-amber-400' : 'text-emerald-400'}`} />
              <span>
                {esDocente
                  ? 'Como profesor asignado, puedes pulsar sobre cualquier estudiante para ver su ficha académica con las notas de tus materias y sus asistencias.'
                  : 'Como directivo, puedes consultar la ficha académica integral de cada estudiante con todas sus materias y control de asistencia.'}
              </span>
            </div>
          </div>

          {/* BARRA DE BÚSQUEDA Y FILTRO */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Entrada
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
                placeholder="Buscar por nombre, apellido o RUDE..."
                className="pl-9 h-10 text-xs sm:text-sm bg-white"
              />
              {buscar && (
                <button
                  type="button"
                  onClick={() => setBuscar('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <span className="text-xs font-semibold text-slate-500 whitespace-nowrap hidden sm:inline">
              {filtrados.length} de {estudiantes.length} estudiantes
            </span>
          </div>

          {/* LISTA DE ESTUDIANTES */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-2">
            {estudiantesConsulta.isLoading ? (
              <div className="py-12 text-center text-slate-500 flex flex-col items-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
                <span className="text-sm font-medium">Cargando nómina oficial del curso...</span>
              </div>
            ) : estudiantesConsulta.isError ? (
              <div className="py-8 text-center text-rose-700 bg-rose-50 rounded-xl p-4 text-xs sm:text-sm">
                No se pudo cargar la lista de estudiantes para este curso. Vuelve a intentarlo.
              </div>
            ) : filtrados.length === 0 ? (
              <div className="py-12 text-center text-slate-500 bg-slate-50 rounded-xl p-6">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="font-semibold text-slate-700">No se encontraron estudiantes</p>
                <p className="text-xs text-slate-500 mt-1">
                  {buscar ? 'No hay coincidencias con la búsqueda.' : 'No hay estudiantes matriculados en este curso aún.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200/90 rounded-xl overflow-hidden bg-white shadow-2xs">
                {filtrados.map((estudiante, idx) => {
                  return (
                    <div
                      key={estudiante.id}
                      onClick={() => setEstudianteFicha(estudiante)}
                      className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-50/90 cursor-pointer transition-colors group"
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setEstudianteFicha(estudiante);
                        }
                      }}
                      title="Ver ficha académica del estudiante"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs font-mono font-bold text-slate-400 w-6 text-center shrink-0">
                          {idx + 1}
                        </span>

                        <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 border border-brand-200/80 font-bold text-xs flex items-center justify-center shrink-0 group-hover:bg-brand-600 group-hover:text-white transition-colors">
                          {estudiante.lastName?.[0] || 'E'}
                          {estudiante.firstName?.[0] || ''}
                        </div>

                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 text-sm group-hover:text-brand-700 transition-colors truncate">
                            {estudiante.lastName}, {estudiante.firstName}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono mt-0.5">
                            <span>RUDE: {estudiante.rude}</span>
                            <span>•</span>
                            <span className="text-emerald-700 font-medium">Activo</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 group-hover:bg-brand-50 text-slate-700 group-hover:text-brand-800 text-xs font-semibold border border-slate-200 group-hover:border-brand-200 transition-colors shadow-2xs">
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver Ficha Académica</span>
                        </span>
                        <span className="sm:hidden p-2 rounded-lg bg-slate-100 group-hover:bg-brand-50 text-slate-600 group-hover:text-brand-700">
                          <Eye className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* PIE */}
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>
              {esDocente ? 'Docente asignado al curso' : 'Dirección / Secretaría institucional'}
            </span>
            <Boton type="button" variant="outline" size="sm" onClick={onCerrar}>
              Cerrar Lista
            </Boton>
          </div>
        </div>
      </div>

      {/* MODAL DE FICHA ACADÉMICA DEL ESTUDIANTE */}
      {estudianteFicha && (
        <ModalFichaAcademicaEstudiante
          studentId={estudianteFicha.id}
          isOpen={Boolean(estudianteFicha)}
          onClose={() => setEstudianteFicha(null)}
          currentRole={currentRole}
          courseId={curso.id}
          initialStudent={{
            id: estudianteFicha.id,
            firstName: estudianteFicha.firstName,
            lastName: estudianteFicha.lastName,
            rude: estudianteFicha.rude,
            ci: estudianteFicha.ci,
            courseName: curso.name,
            section: curso.section,
            gradeLevel: curso.gradeLevel,
          }}
        />
      )}
    </>
  );
}
