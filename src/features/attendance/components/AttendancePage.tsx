import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCheck, ClipboardCheck, Save, Users } from 'lucide-react';
import { classRepository } from '@/features/classes/application/classRepository';
import type { ClassGroup } from '@/features/classes/domain/classGroup';
import { studentRepository } from '@/features/students/application/studentRepository';
import type { Student } from '@/features/students/domain/student';
import { EmptyState } from '@/shared/components/EmptyState';
import { FeedbackBanner, type FeedbackMessage } from '@/shared/components/FeedbackBanner';
import { PageHeader } from '@/shared/components/PageHeader';
import { formatDateBR, formatTimeShort, getTodayIso } from '@/shared/lib/date';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import { getWeekdayLabel, type AuthenticatedUser } from '@/shared/types/common';
import { attendanceRepository } from '../application/attendanceRepository';
import {
  normalizeAttendanceEntry,
  validateAttendanceEntry,
  type AttendanceDraftEntry,
  type AttendanceRecord,
} from '../domain/attendance';
import { AttendanceRow } from './AttendanceRow';
import { AuditHistoryModal } from './AuditHistoryModal';

interface AttendancePageProps {
  currentUser: AuthenticatedUser;
}

function isEntryDifferent(
  draft: AttendanceDraftEntry,
  saved: AttendanceRecord | undefined,
): boolean {
  if (!saved) return true;
  const normalized = normalizeAttendanceEntry(draft);
  return (
    normalized.status !== saved.status ||
    normalized.absenceReasonCode !== saved.absenceReasonCode ||
    normalized.absenceNote !== saved.absenceNote
  );
}

export function AttendancePage({ currentUser }: AttendancePageProps) {
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [lessonDate, setLessonDate] = useState(getTodayIso());
  const [recordedDates, setRecordedDates] = useState<string[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [savedRecords, setSavedRecords] = useState<AttendanceRecord[]>([]);
  const [drafts, setDrafts] = useState<Record<string, AttendanceDraftEntry>>({});
  const [showValidation, setShowValidation] = useState(false);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const [historyTarget, setHistoryTarget] = useState<{
    recordId: string;
    studentName: string;
    lessonDate: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingClasses(true);
    setFeedback(null);

    classRepository
      .list(currentUser)
      .then((list) => {
        if (cancelled) return;
        const activeClasses = list.filter((item) => item.active);
        const visibleClasses = activeClasses.length > 0 ? activeClasses : list;
        setClasses(visibleClasses);
        setSelectedClassId((prev) =>
          visibleClasses.some((c) => c.id === prev) ? prev : (visibleClasses[0]?.id ?? ''),
        );
      })
      .catch((error) => {
        if (!cancelled) {
          setFeedback({
            type: 'error',
            text: getFriendlyErrorMessage(error, 'Erro ao carregar turmas.'),
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingClasses(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  useEffect(() => {
    if (!selectedClassId) {
      setRecordedDates([]);
      return;
    }

    let cancelled = false;
    attendanceRepository
      .listRecordedDatesForClass(selectedClassId, currentUser)
      .then((dates) => {
        if (cancelled) return;
        setRecordedDates(dates);
      })
      .catch(() => {
        if (!cancelled) setRecordedDates([]);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClassId, currentUser]);

  const loadSheet = useCallback(
    async (classId: string, date: string) => {
      if (!classId || !date) return;
      setLoadingSheet(true);
      setShowValidation(false);
      try {
        const [studentList, records] = await Promise.all([
          studentRepository.list(currentUser, classId),
          attendanceRepository.listByClassAndDate(classId, date, currentUser),
        ]);
        const activeStudents = studentList.filter((s) => s.active);
        setStudents(activeStudents);
        setSavedRecords(records);

        const recordByStudent = new Map(records.map((r) => [r.studentId, r]));
        const nextDrafts: Record<string, AttendanceDraftEntry> = {};
        for (const student of activeStudents) {
          const existing = recordByStudent.get(student.id);
          nextDrafts[student.id] = existing
            ? {
                studentId: student.id,
                status: existing.status,
                absenceReasonCode: existing.absenceReasonCode,
                absenceNote: existing.absenceNote,
              }
            : {
                studentId: student.id,
                status: 'present',
                absenceReasonCode: null,
                absenceNote: null,
              };
        }
        setDrafts(nextDrafts);
      } catch (error) {
        setFeedback({
          type: 'error',
          text: getFriendlyErrorMessage(error, 'Erro ao carregar chamada da aula.'),
        });
      } finally {
        setLoadingSheet(false);
      }
    },
    [currentUser],
  );

  useEffect(() => {
    void loadSheet(selectedClassId, lessonDate);
  }, [selectedClassId, lessonDate, loadSheet]);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? null,
    [classes, selectedClassId],
  );

  const savedByStudent = useMemo(
    () => new Map(savedRecords.map((record) => [record.studentId, record])),
    [savedRecords],
  );

  const stats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let dirtyCount = 0;
    let invalidCount = 0;

    for (const student of students) {
      const draft = drafts[student.id];
      if (!draft) continue;
      if (draft.status === 'present') present += 1;
      else absent += 1;

      if (isEntryDifferent(draft, savedByStudent.get(student.id))) {
        dirtyCount += 1;
      }
      if (validateAttendanceEntry(draft)) {
        invalidCount += 1;
      }
    }

    return {
      total: students.length,
      present,
      absent,
      dirtyCount,
      invalidCount,
    };
  }, [students, drafts, savedByStudent]);

  function handleMarkAllPresent() {
    setDrafts((prev) => {
      const next = { ...prev };
      for (const student of students) {
        next[student.id] = {
          studentId: student.id,
          status: 'present',
          absenceReasonCode: null,
          absenceNote: null,
        };
      }
      return next;
    });
    setShowValidation(false);
  }

  async function handleSave() {
    if (!selectedClassId || students.length === 0) return;
    setFeedback(null);

    if (stats.invalidCount > 0) {
      setShowValidation(true);
      setFeedback({
        type: 'error',
        text: 'Selecione um motivo padronizado para todas as faltas antes de salvar.',
      });
      return;
    }

    setSaving(true);
    try {
      const entries = students.map(
        (student) =>
          drafts[student.id] ?? {
            studentId: student.id,
            status: 'present' as const,
            absenceReasonCode: null,
            absenceNote: null,
          },
      );
      const updated = await attendanceRepository.saveLessonBatch(
        selectedClassId,
        lessonDate,
        entries,
        currentUser,
      );
      setSavedRecords(updated);
      setRecordedDates((prev) =>
        prev.includes(lessonDate)
          ? prev
          : [lessonDate, ...prev].sort((a, b) => b.localeCompare(a)),
      );
      setShowValidation(false);
      setFeedback({
        type: 'success',
        text: `Frequência de ${formatDateBR(lessonDate)} salva com sucesso.`,
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: getFriendlyErrorMessage(error, 'Erro ao salvar frequência.'),
      });
    } finally {
      setSaving(false);
    }
  }

  const recentDates = recordedDates.slice(0, 8);

  return (
    <>
      <PageHeader
        title="Frequência"
        description="Registre ou altere a presença dos alunos em cada aula. Alterações ficam registradas com autor e data."
        actions={
          students.length > 0 ? (
            <button type="button" className="btn btn-secondary" onClick={handleMarkAllPresent}>
              <CheckCheck size={16} />
              Todos presentes
            </button>
          ) : null
        }
      />

      <FeedbackBanner message={feedback} onDismiss={() => setFeedback(null)} />

      {loadingClasses ? (
        <div className="card">
          <div className="loading-state">Carregando turmas...</div>
        </div>
      ) : classes.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<ClipboardCheck size={22} />}
            title="Nenhuma turma disponível"
            description="Cadastre uma turma e vincule alunos para iniciar o registro de frequência."
          />
        </div>
      ) : (
        <>
          <div className="card">
            <div className="card-body">
              <div className="toolbar">
                <div className="field" style={{ flex: '1 1 280px' }}>
                  <label htmlFor="att-class">Turma</label>
                  <select
                    id="att-class"
                    className="select"
                    value={selectedClassId}
                    onChange={(event) => setSelectedClassId(event.target.value)}
                  >
                    {classes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field" style={{ flex: '0 0 190px' }}>
                  <label htmlFor="att-date">Data da aula</label>
                  <input
                    id="att-date"
                    type="date"
                    className="input"
                    value={lessonDate}
                    onChange={(event) => setLessonDate(event.target.value)}
                  />
                </div>
              </div>

              {selectedClass ? (
                <p className="field-hint" style={{ marginTop: 10 }}>
                  Aula semanal: <strong>{getWeekdayLabel(selectedClass.weekday)}</strong> às{' '}
                  <strong>{formatTimeShort(selectedClass.startTime)}</strong> (
                  {selectedClass.durationMinutes} min).
                </p>
              ) : null}

              {recentDates.length > 0 ? (
                <div className="date-chips" aria-label="Aulas já registradas">
                  {recentDates.map((date) => (
                    <button
                      key={date}
                      type="button"
                      className={`date-chip ${date === lessonDate ? 'active' : ''}`}
                      onClick={() => setLessonDate(date)}
                    >
                      {formatDateBR(date)}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-label">Alunos na turma</span>
              <span className="kpi-value">{stats.total}</span>
            </div>
            <div className="kpi-card kpi-present">
              <span className="kpi-label">Presentes</span>
              <span className="kpi-value">{stats.present}</span>
            </div>
            <div className="kpi-card kpi-absent">
              <span className="kpi-label">Faltas</span>
              <span className="kpi-value">{stats.absent}</span>
            </div>
            <div className="kpi-card kpi-brand">
              <span className="kpi-label">Situação da aula</span>
              <span className="kpi-value" style={{ fontSize: 18, paddingTop: 6 }}>
                {savedRecords.length === 0
                  ? 'Não registrada'
                  : stats.dirtyCount > 0
                    ? 'Alterações pendentes'
                    : 'Salva'}
              </span>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h2>Lista de chamada — {formatDateBR(lessonDate)}</h2>
                <span className="card-header-subtitle">
                  Para faltas, o motivo é obrigatório; detalhes em texto livre são sempre opcionais.
                </span>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving || students.length === 0}
                onClick={() => void handleSave()}
              >
                <Save size={16} />
                {saving ? 'Salvando...' : 'Salvar frequência'}
              </button>
            </div>

            {loadingSheet ? (
              <div className="loading-state">Carregando lista de alunos...</div>
            ) : students.length === 0 ? (
              <EmptyState
                icon={<Users size={22} />}
                title="Nenhum aluno ativo nesta turma"
                description="Cadastre alunos na aba Alunos e vincule-os a esta turma para fazer a chamada."
              />
            ) : (
              <div className="attendance-list">
                {students.map((student) => {
                  const draft = drafts[student.id] ?? {
                    studentId: student.id,
                    status: 'present' as const,
                    absenceReasonCode: null,
                    absenceNote: null,
                  };
                  const savedRecord = savedByStudent.get(student.id);
                  const errorMsg = showValidation ? validateAttendanceEntry(draft) : null;

                  return (
                    <AttendanceRow
                      key={student.id}
                      student={student}
                      draft={draft}
                      savedRecord={savedRecord}
                      validationError={errorMsg}
                      dirty={isEntryDifferent(draft, savedRecord)}
                      onChange={(next) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [student.id]: next,
                        }))
                      }
                      onOpenHistory={(record, studentName) =>
                        setHistoryTarget({
                          recordId: record.id,
                          studentName,
                          lessonDate: record.lessonDate,
                        })
                      }
                    />
                  );
                })}
              </div>
            )}
          </div>

          {students.length > 0 && stats.dirtyCount > 0 ? (
            <div className="save-bar">
              <span className="save-bar-text">
                {savedRecords.length === 0
                  ? `${stats.total} registro(s) prontos para salvar em ${formatDateBR(lessonDate)}.`
                  : `${stats.dirtyCount} alteração(ões) não salva(s).`}
              </span>
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={() => void handleSave()}
              >
                <Save size={16} />
                {saving ? 'Salvando...' : 'Salvar frequência'}
              </button>
            </div>
          ) : null}
        </>
      )}

      <AuditHistoryModal
        open={Boolean(historyTarget)}
        recordId={historyTarget?.recordId ?? null}
        studentName={historyTarget?.studentName ?? ''}
        lessonDate={historyTarget?.lessonDate ?? lessonDate}
        currentUser={currentUser}
        onClose={() => setHistoryTarget(null)}
      />
    </>
  );
}
