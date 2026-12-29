import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { periodRepository } from '@/features/periods/application/periodRepository';
import type { Period } from '@/features/periods/domain/period';
import { teacherRepository } from '@/features/teachers/application/teacherRepository';
import type { Teacher } from '@/features/teachers/domain/teacher';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { FeedbackBanner, type FeedbackMessage } from '@/shared/components/FeedbackBanner';
import { PageHeader } from '@/shared/components/PageHeader';
import { formatTimeShort } from '@/shared/lib/date';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import { getWeekdayLabel, type AuthenticatedUser } from '@/shared/types/common';
import { classRepository } from '../application/classRepository';
import type { ClassGroup, ClassGroupInput } from '../domain/classGroup';
import { ClassFormModal } from './ClassFormModal';

interface ClassesPageProps {
  currentUser: AuthenticatedUser;
}

export function ClassesPage({ currentUser }: ClassesPageProps) {
  const isAdmin = currentUser.role === 'admin';
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClassGroup | null>(null);
  const [deleting, setDeleting] = useState<ClassGroup | null>(null);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [classList, periodList, teacherList] = await Promise.all([
        classRepository.list(currentUser),
        periodRepository.list(),
        isAdmin ? teacherRepository.list() : Promise.resolve<Teacher[]>([]),
      ]);
      setClasses(classList);
      setPeriods(periodList);
      setTeachers(teacherList);
    } catch (error) {
      setFeedback({ type: 'error', text: getFriendlyErrorMessage(error, 'Erro ao carregar turmas.') });
    } finally {
      setLoading(false);
    }
  }, [currentUser, isAdmin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const periodMap = useMemo(() => new Map(periods.map((p) => [p.id, p.name])), [periods]);
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t.name])), [teachers]);

  async function handleSave(input: ClassGroupInput) {
    setSaving(true);
    setFeedback(null);
    try {
      if (editing) {
        await classRepository.update(editing.id, input, currentUser);
        setFeedback({ type: 'success', text: 'Turma atualizada com sucesso.' });
      } else {
        await classRepository.create(input, currentUser);
        setFeedback({ type: 'success', text: 'Turma cadastrada com sucesso.' });
      }
      setModalOpen(false);
      setEditing(null);
      await loadData();
    } catch (error) {
      setFeedback({ type: 'error', text: getFriendlyErrorMessage(error, 'Erro ao salvar turma.') });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setSaving(true);
    setFeedback(null);
    try {
      await classRepository.remove(deleting.id, currentUser);
      setFeedback({ type: 'success', text: 'Turma excluída.' });
      setDeleting(null);
      await loadData();
    } catch (error) {
      setFeedback({ type: 'error', text: getFriendlyErrorMessage(error, 'Erro ao excluir turma.') });
      setDeleting(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Turmas"
        description={
          isAdmin
            ? 'Gerencie todas as turmas da oficina, seus dias da semana e professores.'
            : 'Gerencie as turmas sob sua responsabilidade.'
        }
        actions={
          <button
            type="button"
            className="btn btn-primary"
            disabled={periods.length === 0}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} />
            Nova turma
          </button>
        }
      />

      <FeedbackBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div className="card">
        {loading ? (
          <div className="loading-state">Carregando turmas...</div>
        ) : classes.length === 0 ? (
          <EmptyState
            icon={<BookOpen size={22} />}
            title="Nenhuma turma encontrada"
            description={
              periods.length === 0
                ? 'É necessário cadastrar ao menos um período antes de criar turmas.'
                : 'Crie a primeira turma para começar a vincular alunos e registrar frequências.'
            }
            action={
              periods.length > 0 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setEditing(null);
                    setModalOpen(true);
                  }}
                >
                  <Plus size={16} />
                  Cadastrar turma
                </button>
              ) : null
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Turma</th>
                  <th>Período</th>
                  <th>Professor</th>
                  <th>Dia e horário</th>
                  <th>Situação</th>
                  <th className="text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((item) => (
                  <tr key={item.id}>
                    <td className="cell-primary">{item.name}</td>
                    <td>{periodMap.get(item.periodId) ?? '-'}</td>
                    <td>
                      {isAdmin
                        ? (teacherMap.get(item.teacherId) ?? '-')
                        : currentUser.fullName}
                    </td>
                    <td>
                      {getWeekdayLabel(item.weekday)}, {formatTimeShort(item.startTime)} ({item.durationMinutes} min)
                    </td>
                    <td>
                      <span className={`badge ${item.active ? 'badge-success' : 'badge-neutral'}`}>
                        {item.active ? 'Ativa' : 'Inativa'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            setEditing(item);
                            setModalOpen(true);
                          }}
                        >
                          <Pencil size={14} />
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm"
                          onClick={() => setDeleting(item)}
                        >
                          <Trash2 size={14} />
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ClassFormModal
        open={modalOpen}
        editing={editing}
        saving={saving}
        currentUser={currentUser}
        periods={periods}
        teachers={teachers}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Excluir turma"
        message={`Deseja realmente excluir a turma "${deleting?.name ?? ''}"?`}
        confirmLabel="Excluir"
        danger
        loading={saving}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
