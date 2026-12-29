import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Calendar } from 'lucide-react';
import { attendanceRepository } from '@/features/attendance/application/attendanceRepository';
import type { AttendanceRecord } from '@/features/attendance/domain/attendance';
import { classRepository } from '@/features/classes/application/classRepository';
import type { ClassGroup } from '@/features/classes/domain/classGroup';
import { periodRepository } from '@/features/periods/application/periodRepository';
import type { Period } from '@/features/periods/domain/period';
import { studentRepository } from '@/features/students/application/studentRepository';
import type { Student } from '@/features/students/domain/student';
import { teacherRepository } from '@/features/teachers/application/teacherRepository';
import type { Teacher } from '@/features/teachers/domain/teacher';
import { EmptyState } from '@/shared/components/EmptyState';
import { FeedbackBanner, type FeedbackMessage } from '@/shared/components/FeedbackBanner';
import { PageHeader } from '@/shared/components/PageHeader';
import { formatMonthShort, getMonthKey } from '@/shared/lib/date';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import type { AuthenticatedUser } from '@/shared/types/common';
import { buildAttendanceReport, extractAvailableMonths } from '../domain/report';

interface ReportsPageProps {
  currentUser: AuthenticatedUser;
}

export function ReportsPage({ currentUser }: ReportsPageProps) {
  const isAdmin = currentUser.role === 'admin';
  const [allRecords, setAllRecords] = useState<AttendanceRecord[]>([]);
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [customMonth, setCustomMonth] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFeedback(null);

    Promise.all([
      classRepository.list(currentUser),
      periodRepository.list(),
      isAdmin ? teacherRepository.list() : Promise.resolve<Teacher[]>([]),
      studentRepository.list(currentUser),
      attendanceRepository.listForReports({}, currentUser),
    ])
      .then(([classList, periodList, teacherList, studentList, recordList]) => {
        if (cancelled) return;
        setClasses(classList);
        setPeriods(periodList);
        setTeachers(teacherList);
        setStudents(studentList);
        setAllRecords(recordList);
        const available = extractAvailableMonths(recordList);
        setSelectedMonths(available);
      })
      .catch((error) => {
        if (!cancelled) {
          setFeedback({
            type: 'error',
            text: getFriendlyErrorMessage(error, 'Erro ao carregar dados do relatório.'),
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser, isAdmin]);

  const filteredClasses = useMemo(() => {
    return classes.filter((item) => {
      if (selectedPeriodId && item.periodId !== selectedPeriodId) return false;
      if (isAdmin && selectedTeacherId && item.teacherId !== selectedTeacherId) return false;
      return true;
    });
  }, [classes, selectedPeriodId, selectedTeacherId, isAdmin]);

  useEffect(() => {
    if (selectedClassId && !filteredClasses.some((item) => item.id === selectedClassId)) {
      setSelectedClassId('');
    }
  }, [filteredClasses, selectedClassId]);

  const availableMonths = useMemo(() => {
    const set = new Set([...extractAvailableMonths(allRecords), ...selectedMonths]);
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [allRecords, selectedMonths]);

  const filteredRecords = useMemo(() => {
    const monthsSet = new Set(selectedMonths);
    const allowedClassIds = new Set(filteredClasses.map((item) => item.id));
    return allRecords.filter((record) => {
      if (!allowedClassIds.has(record.classId)) return false;
      if (selectedClassId && record.classId !== selectedClassId) return false;
      if (monthsSet.size === 0) return false;
      return monthsSet.has(getMonthKey(record.lessonDate));
    });
  }, [allRecords, filteredClasses, selectedClassId, selectedMonths]);

  const report = useMemo(
    () => buildAttendanceReport(filteredRecords, classes, students),
    [filteredRecords, classes, students],
  );

  function toggleMonth(month: string) {
    setSelectedMonths((prev) =>
      prev.includes(month)
        ? prev.filter((item) => item !== month)
        : [...prev, month].sort((a, b) => a.localeCompare(b)),
    );
  }

  function handleAddCustomMonth() {
    if (!customMonth || !/^\d{4}-\d{2}$/.test(customMonth)) return;
    setSelectedMonths((prev) =>
      prev.includes(customMonth)
        ? prev
        : [...prev, customMonth].sort((a, b) => a.localeCompare(b)),
    );
    setCustomMonth('');
  }

  return (
    <>
      <PageHeader
        title="Relatórios"
        description={
          isAdmin
            ? 'Visualize presenças, faltas e principais motivos escolhendo os meses desejados.'
            : 'Visualize presenças, faltas e principais motivos das suas turmas.'
        }
      />

      <FeedbackBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div className="card">
        <div className="card-body form-stack">
          <div className="toolbar">
            <div className="field" style={{ flex: '1 1 200px' }}>
              <label htmlFor="rep-period">Período</label>
              <select
                id="rep-period"
                className="select"
                value={selectedPeriodId}
                onChange={(event) => setSelectedPeriodId(event.target.value)}
              >
                <option value="">Todos os períodos</option>
                {periods.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            {isAdmin ? (
              <div className="field" style={{ flex: '1 1 210px' }}>
                <label htmlFor="rep-teacher">Professor</label>
                <select
                  id="rep-teacher"
                  className="select"
                  value={selectedTeacherId}
                  onChange={(event) => setSelectedTeacherId(event.target.value)}
                >
                  <option value="">Todos os professores</option>
                  {teachers.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="field" style={{ flex: '1 1 230px' }}>
              <label htmlFor="rep-class">Turma</label>
              <select
                id="rep-class"
                className="select"
                value={selectedClassId}
                onChange={(event) => setSelectedClassId(event.target.value)}
              >
                <option value="">Todas as turmas disponíveis</option>
                {filteredClasses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field" style={{ flex: '0 0 220px' }}>
              <label htmlFor="rep-add-month">Incluir outro mês</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  id="rep-add-month"
                  type="month"
                  className="input"
                  value={customMonth}
                  onChange={(event) => setCustomMonth(event.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleAddCustomMonth}
                  disabled={!customMonth}
                >
                  Adicionar
                </button>
              </div>
            </div>
          </div>

          <div className="field">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <label>Meses incluídos no relatório</label>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => setSelectedMonths(availableMonths)}
                >
                  Selecionar todos
                </button>
                <button type="button" className="btn-link" onClick={() => setSelectedMonths([])}>
                  Limpar seleção
                </button>
              </div>
            </div>

            {availableMonths.length === 0 ? (
              <p className="field-hint">Nenhum mês com frequência registrada ainda.</p>
            ) : (
              <div className="month-chips">
                {availableMonths.map((month) => {
                  const active = selectedMonths.includes(month);
                  return (
                    <button
                      key={month}
                      type="button"
                      className={`month-chip ${active ? 'active' : ''}`}
                      onClick={() => toggleMonth(month)}
                      aria-pressed={active}
                    >
                      {formatMonthShort(month)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card">
          <div className="loading-state">Gerando relatório...</div>
        </div>
      ) : selectedMonths.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Calendar size={22} />}
            title="Selecione ao menos um mês"
            description="Escolha os meses desejados acima para calcular presenças, faltas e principais motivos."
          />
        </div>
      ) : report.totalRecords === 0 ? (
        <div className="card">
          <EmptyState
            icon={<BarChart3 size={22} />}
            title="Sem registros para os filtros escolhidos"
            description="Não há lançamentos de frequência nos meses ou na turma selecionada."
          />
        </div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="kpi-card kpi-brand">
              <span className="kpi-label">Taxa de presença</span>
              <span className="kpi-value">{report.attendanceRate.toFixed(1)}%</span>
              <span className="kpi-meta">{report.totalRecords} registros no total</span>
            </div>
            <div className="kpi-card kpi-present">
              <span className="kpi-label">Presenças</span>
              <span className="kpi-value">{report.presentCount}</span>
              <span className="kpi-meta">No(s) mês(es) selecionado(s)</span>
            </div>
            <div className="kpi-card kpi-absent">
              <span className="kpi-label">Faltas</span>
              <span className="kpi-value">{report.absentCount}</span>
              <span className="kpi-meta">
                {report.totalRecords > 0
                  ? `${((report.absentCount / report.totalRecords) * 100).toFixed(1)}% dos registros`
                  : '0%'}
              </span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Aulas registradas</span>
              <span className="kpi-value">{report.lessonsCount}</span>
              <span className="kpi-meta">
                {selectedMonths.length} {selectedMonths.length === 1 ? 'mês' : 'meses'} selecionado(s)
              </span>
            </div>
          </div>

          <div className="two-col-grid">
            <div className="card">
              <div className="card-header">
                <h2>Principais motivos das faltas</h2>
                <span className="card-header-subtitle">
                  {report.absentCount} {report.absentCount === 1 ? 'falta' : 'faltas'}
                </span>
              </div>
              <div className="card-body">
                {report.reasons.length === 0 ? (
                  <p className="field-hint">Nenhuma falta registrada nos meses selecionados.</p>
                ) : (
                  <div className="reason-list">
                    {report.reasons.map((reason) => (
                      <div key={reason.code} className="reason-item">
                        <div className="reason-header">
                          <span className="reason-label">{reason.label}</span>
                          <span className="reason-count">
                            {reason.count} ({reason.percentage.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="progress-track">
                          <div
                            className="progress-fill absent"
                            style={{ width: `${Math.max(reason.percentage, 3)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2>Resumo por turma</h2>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Turma</th>
                      <th>Aulas</th>
                      <th>Presenças</th>
                      <th>Faltas</th>
                      <th>Taxa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.byClass.map((item) => (
                      <tr key={item.classId}>
                        <td>
                          <div className="cell-primary">{item.className}</div>
                          {item.absentCount > 0 ? (
                            <div className="cell-secondary">
                              Principal motivo: {item.topReasonLabel}
                            </div>
                          ) : null}
                        </td>
                        <td>{item.lessonsCount}</td>
                        <td>{item.presentCount}</td>
                        <td>{item.absentCount}</td>
                        <td>
                          <span
                            className={`badge ${
                              item.attendanceRate >= 80
                                ? 'badge-success'
                                : item.attendanceRate >= 60
                                  ? 'badge-warning'
                                  : 'badge-danger'
                            }`}
                          >
                            {item.attendanceRate.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h2>Frequência por aluno</h2>
                <span className="card-header-subtitle">
                  Ordenado por maior número de faltas nos meses selecionados.
                </span>
              </div>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Aluno</th>
                    <th>Turma</th>
                    <th>Presenças</th>
                    <th>Faltas</th>
                    <th>Frequência</th>
                    <th>Principal motivo de falta</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byStudent.map((item) => (
                    <tr key={item.studentId}>
                      <td className="cell-primary">{item.studentName}</td>
                      <td>{item.className}</td>
                      <td>{item.presentCount}</td>
                      <td>{item.absentCount}</td>
                      <td>
                        <span
                          className={`badge ${
                            item.attendanceRate >= 80
                              ? 'badge-success'
                              : item.attendanceRate >= 60
                                ? 'badge-warning'
                                : 'badge-danger'
                          }`}
                        >
                          {item.attendanceRate.toFixed(1)}%
                        </span>
                      </td>
                      <td>{item.topReasonLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  );
}
