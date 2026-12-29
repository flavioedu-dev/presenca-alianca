import { useCallback, useEffect, useState } from 'react';
import { CalendarRange, Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { FeedbackBanner, type FeedbackMessage } from '@/shared/components/FeedbackBanner';
import { PageHeader } from '@/shared/components/PageHeader';
import { formatDateBR, getMonthsInRange } from '@/shared/lib/date';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import type { AuthenticatedUser } from '@/shared/types/common';
import { periodRepository } from '../application/periodRepository';
import type { Period, PeriodInput } from '../domain/period';
import { PeriodFormModal } from './PeriodFormModal';

interface PeriodsPageProps {
  currentUser: AuthenticatedUser;
}

export function PeriodsPage({ currentUser }: PeriodsPageProps) {
  const isAdmin = currentUser.role === 'admin';
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Period | null>(null);
  const [deleting, setDeleting] = useState<Period | null>(null);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const loadPeriods = useCallback(async () => {
    setLoading(true);
    try {
      const data = await periodRepository.list();
      setPeriods(data);
    } catch (error) {
      setFeedback({ type: 'error', text: getFriendlyErrorMessage(error, 'Erro ao carregar períodos.') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPeriods();
  }, [loadPeriods]);

  async function handleSave(input: PeriodInput) {
    setSaving(true);
    setFeedback(null);
    try {
      if (editing) {
        await periodRepository.update(editing.id, input);
        setFeedback({ type: 'success', text: 'Período atualizado com sucesso.' });
      } else {
        await periodRepository.create(input);
        setFeedback({ type: 'success', text: 'Período cadastrado com sucesso.' });
      }
      setModalOpen(false);
      setEditing(null);
      await loadPeriods();
    } catch (error) {
      setFeedback({ type: 'error', text: getFriendlyErrorMessage(error, 'Erro ao salvar período.') });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setSaving(true);
    setFeedback(null);
    try {
      await periodRepository.remove(deleting.id);
      setFeedback({ type: 'success', text: 'Período excluído.' });
      setDeleting(null);
      await loadPeriods();
    } catch (error) {
      setFeedback({ type: 'error', text: getFriendlyErrorMessage(error, 'Erro ao excluir período.') });
      setDeleting(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Períodos"
        description="Acompanhe os ciclos de aula (normalmente 3 meses, podendo ser prorrogados)."
        actions={
          isAdmin ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus size={16} />
              Novo período
            </button>
          ) : null
        }
      />

      <FeedbackBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div className="card">
        {loading ? (
          <div className="loading-state">Carregando períodos...</div>
        ) : periods.length === 0 ? (
          <EmptyState
            icon={<CalendarRange size={22} />}
            title="Nenhum período cadastrado"
            description="Cadastre o primeiro período da oficina de informática para organizar as turmas e os alunos."
            action={
              isAdmin ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setEditing(null);
                    setModalOpen(true);
                  }}
                >
                  <Plus size={16} />
                  Cadastrar período
                </button>
              ) : null
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Período</th>
                  <th>Vigência</th>
                  <th>Meses abrangidos</th>
                  <th>Situação</th>
                  {isAdmin ? <th className="text-right">Ações</th> : null}
                </tr>
              </thead>
              <tbody>
                {periods.map((period) => {
                  const monthCount = getMonthsInRange(period.startDate, period.endDate).length;
                  return (
                    <tr key={period.id}>
                      <td>
                        <div className="cell-primary">{period.name}</div>
                        {period.notes ? <div className="cell-secondary">{period.notes}</div> : null}
                      </td>
                      <td>
                        {formatDateBR(period.startDate)} até {formatDateBR(period.endDate)}
                      </td>
                      <td>
                        {monthCount} {monthCount === 1 ? 'mês' : 'meses'}
                      </td>
                      <td>
                        <span className={`badge ${period.isActive ? 'badge-success' : 'badge-neutral'}`}>
                          {period.isActive ? 'Ativo' : 'Encerrado'}
                        </span>
                      </td>
                      {isAdmin ? (
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                setEditing(period);
                                setModalOpen(true);
                              }}
                            >
                              <Pencil size={14} />
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-ghost btn-sm"
                              onClick={() => setDeleting(period)}
                            >
                              <Trash2 size={14} />
                              Excluir
                            </button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PeriodFormModal
        open={modalOpen}
        editing={editing}
        saving={saving}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Excluir período"
        message={`Deseja realmente excluir o período "${deleting?.name ?? ''}"?`}
        confirmLabel="Excluir"
        danger
        loading={saving}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
