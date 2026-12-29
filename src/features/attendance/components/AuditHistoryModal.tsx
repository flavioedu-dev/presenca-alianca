import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { Modal } from '@/shared/components/Modal';
import { formatDateBR, formatDateTimeBR } from '@/shared/lib/date';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import type { AuthenticatedUser } from '@/shared/types/common';
import { attendanceRepository } from '../application/attendanceRepository';
import {
  getAbsenceReasonLabel,
  type AttendanceAuditEntry,
  type AttendanceStatus,
} from '../domain/attendance';

interface AuditHistoryModalProps {
  open: boolean;
  recordId: string | null;
  studentName: string;
  lessonDate: string;
  currentUser: AuthenticatedUser;
  onClose: () => void;
}

function formatStatus(status: AttendanceStatus | null): string {
  if (!status) return '-';
  return status === 'present' ? 'Presente' : 'Falta';
}

export function AuditHistoryModal({
  open,
  recordId,
  studentName,
  lessonDate,
  currentUser,
  onClose,
}: AuditHistoryModalProps) {
  const [entries, setEntries] = useState<AttendanceAuditEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !recordId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    attendanceRepository
      .listAuditHistory(recordId, currentUser)
      .then((data) => {
        if (!cancelled) setEntries(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getFriendlyErrorMessage(err, 'Erro ao carregar histórico.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, recordId, currentUser]);

  return (
    <Modal
      open={open}
      title="Histórico de alterações"
      subtitle={`${studentName} — Aula de ${formatDateBR(lessonDate)}`}
      onClose={onClose}
      size="md"
    >
      {loading ? (
        <div className="loading-state">Carregando histórico...</div>
      ) : error ? (
        <p className="field-error">{error}</p>
      ) : entries.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <History size={20} />
          </div>
          <p>Nenhuma alteração registrada ainda para este aluno nesta data.</p>
        </div>
      ) : (
        <div className="audit-list">
          {entries.map((entry) => (
            <div key={entry.id} className="audit-item">
              <div className="audit-item-header">
                <span className={`badge ${entry.action === 'created' ? 'badge-brand' : 'badge-warning'}`}>
                  {entry.action === 'created' ? 'Registro inicial' : 'Alteração'}
                </span>
                <span className="cell-secondary">{formatDateTimeBR(entry.changedAt)}</span>
              </div>

              <div className="audit-item-detail">
                <strong>{entry.changedByName}</strong>{' '}
                {entry.action === 'created' ? (
                  <>
                    registrou como <strong>{formatStatus(entry.newStatus)}</strong>
                  </>
                ) : (
                  <>
                    alterou de <strong>{formatStatus(entry.previousStatus)}</strong> para{' '}
                    <strong>{formatStatus(entry.newStatus)}</strong>
                  </>
                )}
              </div>

              {entry.newStatus === 'absent' ? (
                <div className="audit-item-detail">
                  Motivo: <strong>{getAbsenceReasonLabel(entry.newReasonCode)}</strong>
                  {entry.newNote ? ` — "${entry.newNote}"` : ' (sem detalhes adicionais)'}
                </div>
              ) : null}

              {entry.action === 'updated' && entry.previousStatus === 'absent' ? (
                <div className="cell-secondary">
                  Anterior: {getAbsenceReasonLabel(entry.previousReasonCode)}
                  {entry.previousNote ? ` — "${entry.previousNote}"` : ''}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
