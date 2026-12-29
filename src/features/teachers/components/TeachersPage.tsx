import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, ShieldAlert, UserCheck } from 'lucide-react';
import { EmptyState } from '@/shared/components/EmptyState';
import { FeedbackBanner, type FeedbackMessage } from '@/shared/components/FeedbackBanner';
import { PageHeader } from '@/shared/components/PageHeader';
import { isDemoMode } from '@/shared/lib/config';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import type { AuthenticatedUser } from '@/shared/types/common';
import { teacherRepository } from '../application/teacherRepository';
import type { CreateTeacherInput, Teacher, UpdateTeacherInput } from '../domain/teacher';
import { TeacherFormModal } from './TeacherFormModal';

interface TeachersPageProps {
  currentUser: AuthenticatedUser;
}

export function TeachersPage({ currentUser }: TeachersPageProps) {
  const isAdmin = currentUser.role === 'admin';
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await teacherRepository.list();
      setTeachers(data);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: getFriendlyErrorMessage(error, 'Erro ao carregar professores.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    void loadTeachers();
  }, [isAdmin, loadTeachers]);

  async function handleCreate(input: CreateTeacherInput) {
    setSaving(true);
    setFeedback(null);
    try {
      await teacherRepository.create(input);
      setFeedback({
        type: 'success',
        text: isDemoMode
          ? 'Professor e conta de demonstração cadastrados com sucesso.'
          : 'Professor cadastrado e conta criada com sucesso.',
      });
      setModalOpen(false);
      await loadTeachers();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: getFriendlyErrorMessage(error, 'Erro ao cadastrar professor.'),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(id: string, input: UpdateTeacherInput) {
    setSaving(true);
    setFeedback(null);
    try {
      await teacherRepository.update(id, input);
      setFeedback({ type: 'success', text: 'Dados do professor atualizados.' });
      setModalOpen(false);
      setEditing(null);
      await loadTeachers();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: getFriendlyErrorMessage(error, 'Erro ao atualizar professor.'),
      });
    } finally {
      setSaving(false);
    }
  }

  if (!isAdmin) {
    return (
      <>
        <PageHeader title="Professores" />
        <div className="card">
          <EmptyState
            icon={<ShieldAlert size={22} />}
            title="Acesso restrito"
            description="Somente administradores podem visualizar e cadastrar contas de professores."
          />
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Professores"
        description="Gerencie os professores da oficina de informática e suas contas de acesso."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} />
            Novo professor
          </button>
        }
      />

      <FeedbackBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div className="card">
        {loading ? (
          <div className="loading-state">Carregando professores...</div>
        ) : teachers.length === 0 ? (
          <EmptyState
            icon={<UserCheck size={22} />}
            title="Nenhum professor cadastrado"
            description="Cadastre os professores para que possam criar turmas e registrar frequências."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
              >
                <Plus size={16} />
                Cadastrar professor
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Professor</th>
                  <th>E-mail</th>
                  <th>Conta</th>
                  <th>Situação</th>
                  <th className="text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((teacher) => (
                  <tr key={teacher.id}>
                    <td className="cell-primary">{teacher.name}</td>
                    <td>{teacher.email}</td>
                    <td>
                      <span className={`badge ${teacher.profileId ? 'badge-brand' : 'badge-warning'}`}>
                        {teacher.profileId ? 'Vinculada' : 'Pendente'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${teacher.active ? 'badge-success' : 'badge-neutral'}`}>
                        {teacher.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            setEditing(teacher);
                            setModalOpen(true);
                          }}
                        >
                          <Pencil size={14} />
                          Editar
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

      <TeacherFormModal
        open={modalOpen}
        editing={editing}
        saving={saving}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />
    </>
  );
}
