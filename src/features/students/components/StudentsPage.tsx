import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { classRepository } from '@/features/classes/application/classRepository';
import type { ClassGroup } from '@/features/classes/domain/classGroup';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { FeedbackBanner, type FeedbackMessage } from '@/shared/components/FeedbackBanner';
import { PageHeader } from '@/shared/components/PageHeader';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import type { AuthenticatedUser } from '@/shared/types/common';
import { studentRepository } from '../application/studentRepository';
import type { Student, StudentInput } from '../domain/student';
import { StudentFormModal } from './StudentFormModal';

interface StudentsPageProps {
  currentUser: AuthenticatedUser;
}

export function StudentsPage({ currentUser }: StudentsPageProps) {
  const isAdmin = currentUser.role === 'admin';
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [classList, studentList] = await Promise.all([
        classRepository.list(currentUser),
        studentRepository.list(currentUser),
      ]);
      setClasses(classList);
      setStudents(studentList);
    } catch (error) {
      setFeedback({ type: 'error', text: getFriendlyErrorMessage(error, 'Erro ao carregar alunos.') });
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c.name])), [classes]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((student) => {
      if (selectedClassId && student.classId !== selectedClassId) return false;
      if (query && !student.name.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [students, selectedClassId, search]);

  async function handleSave(input: StudentInput) {
    setSaving(true);
    setFeedback(null);
    try {
      if (editing) {
        await studentRepository.update(editing.id, input, currentUser);
        setFeedback({ type: 'success', text: 'Cadastro do aluno atualizado.' });
      } else {
        await studentRepository.create(input, currentUser);
        setFeedback({ type: 'success', text: 'Aluno cadastrado com sucesso.' });
      }
      setModalOpen(false);
      setEditing(null);
      await loadData();
    } catch (error) {
      setFeedback({ type: 'error', text: getFriendlyErrorMessage(error, 'Erro ao salvar aluno.') });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setSaving(true);
    setFeedback(null);
    try {
      await studentRepository.remove(deleting.id, currentUser);
      setFeedback({ type: 'success', text: 'Aluno removido.' });
      setDeleting(null);
      await loadData();
    } catch (error) {
      setFeedback({ type: 'error', text: getFriendlyErrorMessage(error, 'Erro ao remover aluno.') });
      setDeleting(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Alunos"
        description={
          isAdmin
            ? 'Gerencie todos os alunos (9 a 17 anos) e seus vínculos com turmas.'
            : 'Gerencie os alunos matriculados nas suas turmas.'
        }
        actions={
          <button
            type="button"
            className="btn btn-primary"
            disabled={classes.length === 0}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} />
            Novo aluno
          </button>
        }
      />

      <FeedbackBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div className="card">
        <div className="card-body">
          <div className="toolbar">
            <div className="field" style={{ flex: '1 1 240px' }}>
              <label htmlFor="student-search">Buscar por nome</label>
              <input
                id="student-search"
                className="input"
                placeholder="Digite o nome do aluno..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="field" style={{ flex: '1 1 260px' }}>
              <label htmlFor="student-filter-class">Filtrar por turma</label>
              <select
                id="student-filter-class"
                className="select"
                value={selectedClassId}
                onChange={(event) => setSelectedClassId(event.target.value)}
              >
                <option value="">Todas as turmas</option>
                {classes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-state">Carregando alunos...</div>
        ) : filteredStudents.length === 0 ? (
          <EmptyState
            icon={<Users size={22} />}
            title="Nenhum aluno encontrado"
            description={
              classes.length === 0
                ? 'Cadastre uma turma antes de incluir alunos.'
                : students.length === 0
                  ? 'Cadastre os alunos da oficina com nome e idade (9 a 17 anos).'
                  : 'Nenhum aluno corresponde aos filtros informados.'
            }
            action={
              classes.length > 0 && students.length === 0 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setEditing(null);
                    setModalOpen(true);
                  }}
                >
                  <Plus size={16} />
                  Cadastrar aluno
                </button>
              ) : null
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Aluno</th>
                  <th>Idade</th>
                  <th>Turma</th>
                  <th>Situação</th>
                  <th className="text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student.id}>
                    <td className="cell-primary">{student.name}</td>
                    <td>{student.age} anos</td>
                    <td>{classMap.get(student.classId) ?? '-'}</td>
                    <td>
                      <span className={`badge ${student.active ? 'badge-success' : 'badge-neutral'}`}>
                        {student.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            setEditing(student);
                            setModalOpen(true);
                          }}
                        >
                          <Pencil size={14} />
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm"
                          onClick={() => setDeleting(student)}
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

      <StudentFormModal
        open={modalOpen}
        editing={editing}
        saving={saving}
        classes={classes}
        defaultClassId={selectedClassId}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Excluir aluno"
        message={`Deseja remover "${deleting?.name ?? ''}"? Os registros de frequência associados também serão excluídos.`}
        confirmLabel="Excluir"
        danger
        loading={saving}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
