import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  AlertTriangle,
  X,
  Users,
  GraduationCap,
  Clock,
  Shield,
  FileText,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  Percent,
} from 'lucide-react';
import { academicoapi } from '../../../lib/apiacademica';
import type { calificacion, asistencia } from '../../../lib/esquemasapiacademica';
import { cursoetiqueta } from '../../../lib/cursoetiqueta';
import { Boton } from '../../../components/ui/boton';

export interface EstudianteResumenProps {
  id: string;
  firstName: string;
  lastName: string;
  rude?: string;
  ci?: string;
  courseName?: string;
  section?: string;
  gradeLevel?: number;
}

interface Props {
  studentId: string;
  isOpen: boolean;
  onClose: () => void;
  currentRole?: string;
  courseId?: string;
  initialStudent?: EstudianteResumenProps;
}

type PestanaFicha = 'calificaciones' | 'asistencia' | 'alertas' | 'expediente';

export function ModalFichaAcademicaEstudiante({
  studentId,
  isOpen,
  onClose,
  currentRole,
  courseId,
  initialStudent,
}: Props) {
  const [pestanaActiva, setPestanaActiva] = useState<PestanaFicha>('calificaciones');

  const esDocente = currentRole === 'TEACHER';
  const esDirectora = ['ADMINISTRATIVE', 'SECRETARY'].includes(currentRole ?? '');

  // 1. Consulta del estudiante
  const estudianteConsulta = useQuery({
    queryKey: ['student-detail', studentId],
    queryFn: () => academicoapi.obtenerestudiante(studentId),
    enabled: isOpen && Boolean(studentId),
  });

  // 2. Consulta de calificaciones del estudiante
  const calificacionesConsulta = useQuery({
    queryKey: ['student-grades', studentId, courseId],
    queryFn: () => academicoapi.listarcalificaciones({ studentId, courseId, limit: 100 }),
    enabled: isOpen && Boolean(studentId),
  });

  // 3. Consulta de asistencias del estudiante
  const asistenciasConsulta = useQuery({
    queryKey: ['student-attendance', studentId, courseId],
    queryFn: () => academicoapi.listarasistencia({ studentId, courseId, limit: 150 }),
    enabled: isOpen && Boolean(studentId),
  });

  // 4. Consulta de alertas
  const alertasConsulta = useQuery({
    queryKey: ['student-alerts', studentId],
    queryFn: () => academicoapi.listaralertas(),
    enabled: isOpen && Boolean(studentId),
  });

  if (!isOpen) return null;

  const estudiante = estudianteConsulta.data;
  const nombreEstudiante = estudiante
    ? `${estudiante.lastName} ${estudiante.firstName}`
    : initialStudent
    ? `${initialStudent.lastName} ${initialStudent.firstName}`
    : 'Cargando estudiante...';

  const rude = estudiante?.rude || initialStudent?.rude || 'Sin RUDE';
  const matriculaActiva = estudiante?.enrollments?.find((e) => e.status === 'ACTIVE') || estudiante?.enrollments?.[0];
  const cursoNombre = matriculaActiva?.course?.name || initialStudent?.courseName || 'Curso no asignado';
  const cursoSeccion = matriculaActiva?.course?.section || initialStudent?.section || '';
  const gestionNombre = matriculaActiva?.academicYear?.name || 'Gestión 2026';

  // Procesamiento de Calificaciones
  const calificaciones: calificacion[] = calificacionesConsulta.data?.data || [];
  
  // Agrupar calificaciones por materia
  const materiasMap = new Map<
    string,
    {
      subjectId: string;
      subjectName: string;
      subjectCode: string;
      area?: string | null;
      periodos: Map<number, number>;
      remarks: string[];
    }
  >();

  for (const cal of calificaciones) {
    const subId = cal.subjectId;
    if (!materiasMap.has(subId)) {
      materiasMap.set(subId, {
        subjectId: subId,
        subjectName: cal.subject.name,
        subjectCode: cal.subject.code,
        area: cal.subject.area,
        periodos: new Map<number, number>(),
        remarks: [],
      });
    }
    const mat = materiasMap.get(subId)!;
    mat.periodos.set(cal.period.number, cal.value);
    if (cal.remarks) mat.remarks.push(cal.remarks);
  }

  const materiasArray = Array.from(materiasMap.values());
  const notasValidas = calificaciones.map((c) => c.value);
  const promedioGeneral =
    notasValidas.length > 0
      ? Math.round(notasValidas.reduce((a, b) => a + b, 0) / notasValidas.length)
      : null;

  // Procesamiento de Asistencia
  const asistencias: asistencia[] = asistenciasConsulta.data?.data || [];
  const totalClases = asistencias.length;
  const presentes = asistencias.filter((a) => a.status === 'PRESENT').length;
  const atrasos = asistencias.filter((a) => a.status === 'LATE').length;
  const faltas = asistencias.filter((a) => a.status === 'ABSENT').length;
  const justificadas = asistencias.filter((a) => a.status === 'JUSTIFIED').length;
  const porcentajeAsistencia =
    totalClases > 0 ? Math.round(((presentes + justificadas) / totalClases) * 100) : 100;

  // Procesamiento de Alertas
  const todasAlertas = alertasConsulta.data?.data || [];
  // Filtrar si metadata contiene el studentId o alerta vinculada
  const alertasEstudiante = todasAlertas.filter((alerta) => {
    const meta = alerta.metadata as { studentId?: string } | null;
    return meta?.studentId === studentId || alerta.title.toLowerCase().includes(estudiante?.lastName.toLowerCase() || '');
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-ficha-estudiante"
    >
      <div className="relative w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden my-auto flex flex-col max-h-[92vh]">
        {/* ENCABEZADO INSTITUCIONAL */}
        <div className="bg-slate-900 text-white p-5 sm:p-6 relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
            title="Cerrar ficha (Esc)"
            aria-label="Cerrar ficha"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-brand-600 text-white font-black text-xl flex items-center justify-center shadow-md shrink-0 border border-brand-500/40">
              {estudiante?.lastName?.[0] || initialStudent?.lastName?.[0] || 'E'}
              {estudiante?.firstName?.[0] || initialStudent?.firstName?.[0] || ''}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase bg-brand-500/20 text-brand-300 border border-brand-400/30">
                  {cursoetiqueta(cursoNombre)} {cursoSeccion && `· Paralelo ${cursoSeccion}`}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-slate-800 text-slate-300 border border-slate-700">
                  RUDE: {rude}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 inline" /> Matriculado Activo
                </span>
              </div>

              <h1 id="titulo-ficha-estudiante" className="text-xl sm:text-2xl font-bold tracking-tight text-white truncate">
                {nombreEstudiante}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-1">
                <span>{gestionNombre}</span>
                <span>•</span>
                <span>Registro Oficial de la Unidad Educativa</span>
              </div>
            </div>
          </div>

          {/* BANNER DE PRIVACIDAD / ROL */}
          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <Shield className={`w-4 h-4 ${esDocente ? 'text-amber-400' : 'text-emerald-400'}`} />
              <span>
                {esDocente
                  ? 'Ficha Académica de Aula (Docente): Visualizando únicamente notas de tus materias asignadas y asistencias de curso.'
                  : 'Ficha Académica General (Dirección): Visualización integral de todas las materias, calificaciones y asistencias del estudiante.'}
              </span>
            </div>
            {esDocente && (
              <span className="hidden md:inline text-[11px] text-amber-300/80 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-800/40">
                Datos personales bajo custodia de Dirección
              </span>
            )}
          </div>
        </div>

        {/* NAVEGACIÓN POR PESTAÑAS */}
        <div className="flex border-b border-slate-200 bg-slate-50/70 px-4 sm:px-6 gap-2 sm:gap-4 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setPestanaActiva('calificaciones')}
            className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors whitespace-nowrap ${
              pestanaActiva === 'calificaciones'
                ? 'border-brand-600 text-brand-700 bg-white shadow-2xs rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Calificaciones {materiasArray.length > 0 && `(${materiasArray.length})`}</span>
          </button>

          <button
            type="button"
            onClick={() => setPestanaActiva('asistencia')}
            className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors whitespace-nowrap ${
              pestanaActiva === 'asistencia'
                ? 'border-brand-600 text-brand-700 bg-white shadow-2xs rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Asistencias {totalClases > 0 && `(${porcentajeAsistencia}%)`}</span>
          </button>

          <button
            type="button"
            onClick={() => setPestanaActiva('alertas')}
            className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors whitespace-nowrap ${
              pestanaActiva === 'alertas'
                ? 'border-brand-600 text-brand-700 bg-white shadow-2xs rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Alertas Tempranas {alertasEstudiante.length > 0 && `(${alertasEstudiante.length})`}</span>
          </button>

          <button
            type="button"
            onClick={() => setPestanaActiva('expediente')}
            className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors whitespace-nowrap ${
              pestanaActiva === 'expediente'
                ? 'border-brand-600 text-brand-700 bg-white shadow-2xs rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Ficha Institucional</span>
          </button>
        </div>

        {/* CONTENIDO DEL MODAL */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {/* ================= PESTAÑA: CALIFICACIONES ================= */}
          {pestanaActiva === 'calificaciones' && (
            <div className="space-y-5">
              {/* Resumen de Desempeño */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {esDocente ? 'Materias a tu cargo' : 'Materias registradas'}
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{materiasArray.length}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {esDocente ? 'Asignadas en este curso' : 'Plan de estudios general'}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-700">
                    <BookOpen className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {esDocente ? 'Promedio en tus materias' : 'Promedio general'}
                    </p>
                    <p
                      className={`text-2xl font-extrabold mt-1 font-mono ${
                        promedioGeneral === null
                          ? 'text-slate-400'
                          : promedioGeneral >= 51
                          ? 'text-emerald-700'
                          : 'text-rose-600'
                      }`}
                    >
                      {promedioGeneral !== null ? `${promedioGeneral} / 100` : 'S/N'}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {promedioGeneral !== null && promedioGeneral >= 51 ? 'Aprobación regular' : 'Requiere seguimiento'}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Estado Académico</p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${
                          promedioGeneral === null || promedioGeneral >= 51
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {promedioGeneral === null
                          ? 'En evaluación'
                          : promedioGeneral >= 51
                          ? 'Promovible / Aprobado'
                          : 'En Riesgo Académico'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">Escala oficial de 1 a 100 puntos</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Aviso explicativo para el profesor */}
              {esDocente && (
                <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3.5 flex items-start gap-3 text-xs text-amber-900">
                  <Shield className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Regla de Privacidad Docente activa:</p>
                    <p className="text-amber-800 mt-0.5">
                      Como profesor del curso, el sistema te muestra exclusivamente las materias que impartes y administras con este estudiante.
                      Las calificaciones de otras áreas pedagógicas están reservadas para sus respectivos docentes y la Dirección.
                    </p>
                  </div>
                </div>
              )}

              {/* Listado de Materias y Calificaciones */}
              {calificacionesConsulta.isLoading ? (
                <div className="p-8 text-center text-slate-500 text-sm">
                  Cargando calificaciones oficiales del estudiante...
                </div>
              ) : materiasArray.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500">
                  <Award className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="font-semibold text-slate-700">Sin calificaciones registradas</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {esDocente
                      ? 'Aún no has registrado notas para este estudiante en tus materias asignadas.'
                      : 'El estudiante no cuenta con calificaciones en los períodos de la gestión actual.'}
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-100/80 border-b border-slate-200 text-slate-700 uppercase font-bold text-[11px] tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Materia / Asignatura</th>
                        <th className="py-3 px-3 text-center">1º Trimestre</th>
                        <th className="py-3 px-3 text-center">2º Trimestre</th>
                        <th className="py-3 px-3 text-center">3º Trimestre</th>
                        <th className="py-3 px-4 text-center font-bold bg-slate-200/50">Promedio Anual</th>
                        <th className="py-3 px-4 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {materiasArray.map((mat) => {
                        const n1 = mat.periodos.get(1);
                        const n2 = mat.periodos.get(2);
                        const n3 = mat.periodos.get(3);
                        const periodosCargados = [n1, n2, n3].filter((n) => n !== undefined) as number[];
                        const promMateria =
                          periodosCargados.length > 0
                            ? Math.round(periodosCargados.reduce((a, b) => a + b, 0) / periodosCargados.length)
                            : null;

                        const estaAprobado = promMateria !== null && promMateria >= 51;

                        return (
                          <tr key={mat.subjectId} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3.5 px-4 font-medium text-slate-900">
                              <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-brand-600 shrink-0" />
                                <div>
                                  <p className="font-bold text-slate-900">{mat.subjectName}</p>
                                  <p className="text-[11px] text-slate-500 font-mono">
                                    Cód: {mat.subjectCode} {mat.area ? `· ${mat.area}` : ''}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-3 text-center font-mono">
                              {n1 !== undefined ? (
                                <span className={`font-bold ${n1 < 51 ? 'text-rose-600' : 'text-slate-800'}`}>{n1}</span>
                              ) : (
                                <span className="text-slate-300 font-normal">—</span>
                              )}
                            </td>

                            <td className="py-3.5 px-3 text-center font-mono">
                              {n2 !== undefined ? (
                                <span className={`font-bold ${n2 < 51 ? 'text-rose-600' : 'text-slate-800'}`}>{n2}</span>
                              ) : (
                                <span className="text-slate-300 font-normal">—</span>
                              )}
                            </td>

                            <td className="py-3.5 px-3 text-center font-mono">
                              {n3 !== undefined ? (
                                <span className={`font-bold ${n3 < 51 ? 'text-rose-600' : 'text-slate-800'}`}>{n3}</span>
                              ) : (
                                <span className="text-slate-300 font-normal">—</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-center font-mono font-extrabold text-sm bg-slate-50/60">
                              {promMateria !== null ? (
                                <span className={promMateria < 51 ? 'text-rose-600' : 'text-emerald-700'}>
                                  {promMateria}
                                </span>
                              ) : (
                                <span className="text-slate-400 font-normal text-xs">Pendiente</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              {promMateria !== null ? (
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                    estaAprobado
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                      : 'bg-rose-100 text-rose-800 border border-rose-200'
                                  }`}
                                >
                                  {estaAprobado ? 'Aprobado' : 'En riesgo (<51)'}
                                </span>
                              ) : (
                                <span className="text-slate-400 text-xs">Sin cerrar</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ================= PESTAÑA: ASISTENCIAS ================= */}
          {pestanaActiva === 'asistencia' && (
            <div className="space-y-5">
              {/* Tarjetas de Métricas de Asistencia */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-center">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Clases</p>
                  <p className="text-2xl font-black text-slate-900 mt-1 font-mono">{totalClases}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Registros</p>
                </div>

                <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 text-center">
                  <p className="text-[11px] font-semibold text-emerald-800 uppercase">Presentes</p>
                  <p className="text-2xl font-black text-emerald-700 mt-1 font-mono">{presentes}</p>
                  <p className="text-[11px] text-emerald-600 mt-0.5">
                    {totalClases > 0 ? `${Math.round((presentes / totalClases) * 100)}%` : '0%'}
                  </p>
                </div>

                <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3.5 text-center">
                  <p className="text-[11px] font-semibold text-amber-800 uppercase">Atrasos</p>
                  <p className="text-2xl font-black text-amber-700 mt-1 font-mono">{atrasos}</p>
                  <p className="text-[11px] text-amber-600 mt-0.5">
                    {totalClases > 0 ? `${Math.round((atrasos / totalClases) * 100)}%` : '0%'}
                  </p>
                </div>

                <div className="bg-rose-50/80 border border-rose-200 rounded-xl p-3.5 text-center">
                  <p className="text-[11px] font-semibold text-rose-800 uppercase">Faltas</p>
                  <p className="text-2xl font-black text-rose-700 mt-1 font-mono">{faltas}</p>
                  <p className="text-[11px] text-rose-600 mt-0.5">
                    {totalClases > 0 ? `${Math.round((faltas / totalClases) * 100)}%` : '0%'}
                  </p>
                </div>

                <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-3.5 text-center col-span-2 sm:col-span-1">
                  <p className="text-[11px] font-semibold text-blue-800 uppercase">Justificadas</p>
                  <p className="text-2xl font-black text-blue-700 mt-1 font-mono">{justificadas}</p>
                  <p className="text-[11px] text-blue-600 mt-0.5">Con respaldo</p>
                </div>
              </div>

              {/* Barra de progreso de asistencia */}
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span>Porcentaje de Asistencia Regular Efectiva</span>
                  <span className="font-mono text-sm text-slate-900">{porcentajeAsistencia}%</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      porcentajeAsistencia >= 85
                        ? 'bg-emerald-500'
                        : porcentajeAsistencia >= 75
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${porcentajeAsistencia}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  El Ministerio de Educación establece un mínimo del 80% de asistencia para la promoción regular.
                </p>
              </div>

              {/* Registro detallado de asistencias */}
              {asistenciasConsulta.isLoading ? (
                <div className="p-8 text-center text-slate-500 text-sm">Cargando asistencias...</div>
              ) : asistencias.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500">
                  <CalendarCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="font-semibold text-slate-700">Sin asistencias registradas</p>
                  <p className="text-xs text-slate-500 mt-1">No hay control de asistencia cargado para este estudiante.</p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                  <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-700 uppercase">Historial de Clases Recientes</h3>
                    <span className="text-xs text-slate-500">{asistencias.length} registros</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {asistencias.map((asist) => {
                      const fecha = new Date(asist.date).toLocaleDateString('es-BO', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      });

                      const statusConfig: Record<string, { label: string; badge: string }> = {
                        PRESENT: { label: 'Presente', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
                        LATE: { label: 'Atraso', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
                        ABSENT: { label: 'Falta', badge: 'bg-rose-100 text-rose-800 border-rose-200' },
                        JUSTIFIED: { label: 'Justificada', badge: 'bg-blue-100 text-blue-800 border-blue-200' },
                      };

                      const cfg = statusConfig[asist.status] || {
                        label: asist.status,
                        badge: 'bg-slate-100 text-slate-700 border-slate-200',
                      };

                      return (
                        <div key={asist.id} className="p-3 flex items-center justify-between hover:bg-slate-50">
                          <div className="flex items-center gap-3">
                            <span className="font-medium text-slate-900 capitalize">{fecha}</span>
                            {asist.justification && (
                              <span className="text-[11px] text-slate-500 italic max-w-xs truncate">
                                "{asist.justification}"
                              </span>
                            )}
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] border ${cfg.badge}`}>
                            {cfg.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= PESTAÑA: ALERTAS ================= */}
          {pestanaActiva === 'alertas' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Alertas Tempranas del Estudiante</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Detección preventiva de riesgos académicos y ausentismo escolar.
                  </p>
                </div>
              </div>

              {alertasEstudiante.length === 0 ? (
                <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-8 text-center text-emerald-800">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                  <p className="font-bold text-emerald-900">Sin Alertas Activas</p>
                  <p className="text-xs text-emerald-700 mt-1 max-w-md mx-auto">
                    El estudiante mantiene un rendimiento regular y su asistencia se encuentra dentro de los parámetros aceptables.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {alertasEstudiante.map((alerta) => (
                    <div
                      key={alerta.id}
                      className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3 shadow-2xs hover:border-slate-300 transition-colors"
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          alerta.severity === 'DANGER'
                            ? 'bg-rose-100 text-rose-700'
                            : alerta.severity === 'WARNING'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        <AlertTriangle className="w-5 h-5" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-bold text-slate-900 text-sm">{alerta.title}</h4>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              alerta.status === 'OPEN'
                                ? 'bg-amber-100 text-amber-800'
                                : alerta.status === 'IN_PROGRESS'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {alerta.status === 'OPEN' ? 'Abierta' : alerta.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{alerta.message}</p>
                        <p className="text-[11px] text-slate-400 mt-2">
                          Registrada el {new Date(alerta.createdAt).toLocaleDateString('es-BO')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= PESTAÑA: EXPEDIENTE INSTITUCIONAL ================= */}
          {pestanaActiva === 'expediente' && (
            <div className="space-y-5">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-brand-600" />
                  Datos de Matrícula y Escolaridad
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 block">Año de Escolaridad y Paralelo:</span>
                    <span className="font-bold text-slate-900 mt-0.5 block">{cursoetiqueta(cursoNombre)} - Sección {cursoSeccion}</span>
                  </div>

                  <div>
                    <span className="text-slate-500 block">Código RUDE Oficial:</span>
                    <span className="font-mono font-bold text-slate-900 mt-0.5 block">{rude}</span>
                  </div>

                  <div>
                    <span className="text-slate-500 block">Gestión Académica Activa:</span>
                    <span className="font-medium text-slate-800 mt-0.5 block">{gestionNombre}</span>
                  </div>

                  <div>
                    <span className="text-slate-500 block">Estado de la Matrícula:</span>
                    <span className="font-semibold text-emerald-700 mt-0.5 block">Regular Activa en SIE</span>
                  </div>
                </div>
              </div>

              {/* SECCIÓN DE DATOS PERSONALES / PRIVACIDAD */}
              {esDocente ? (
                <div className="bg-slate-100/80 border border-slate-300/80 rounded-xl p-5 text-slate-700 space-y-2">
                  <div className="flex items-center gap-2 text-slate-900 font-bold text-xs uppercase tracking-wide">
                    <Shield className="w-4 h-4 text-slate-600" />
                    Custodia Administrativa de Datos Personales
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Conforme a la normativa educativa boliviana sobre protección del menor, los datos personales privados (como teléfono celular de los padres, dirección exacta de domicilio y certificados de filiación) son administrados de forma exclusiva por la Dirección y Secretaría de la Unidad Educativa.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Si requieres citar al padre/madre o tutor por temas pedagógicos, puedes canalizar la citación oficial mediante Dirección o Comunicados.
                  </p>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                      Datos de Filiación y Registro (Solo Dirección)
                    </h3>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Acceso Autorizado
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-700">
                    <div>
                      <span className="text-slate-400 block">Cédula de Identidad (C.I.):</span>
                      <span className="font-mono font-bold text-slate-900">{estudiante?.ci || 'Registrado'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Género registrado:</span>
                      <span className="font-medium text-slate-900">
                        {estudiante?.gender === 'MALE' ? 'Masculino' : estudiante?.gender === 'FEMALE' ? 'Femenino' : 'No especificado'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Teléfono de contacto de familia:</span>
                      <span className="font-mono text-slate-900">{estudiante?.phone || 'Sin teléfono registrado'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Dirección de Domicilio:</span>
                      <span className="text-slate-900">{estudiante?.address || 'Sin dirección registrada'}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* PIE DEL MODAL */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500">
            {esDocente ? 'Vista de docente asignado' : 'Vista de Dirección institucional'}
          </span>
          <Boton
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs font-medium"
          >
            Cerrar Ficha
          </Boton>
        </div>
      </div>
    </div>
  );
}
