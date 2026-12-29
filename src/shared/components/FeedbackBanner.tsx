import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface FeedbackMessage {
  type: 'success' | 'error' | 'info';
  text: string;
}

interface FeedbackBannerProps {
  message: FeedbackMessage | null;
  onDismiss?: () => void;
}

export function FeedbackBanner({ message, onDismiss }: FeedbackBannerProps) {
  if (!message) return null;

  const Icon =
    message.type === 'success'
      ? CheckCircle2
      : message.type === 'error'
        ? AlertCircle
        : Info;

  return (
    <div className={`feedback-banner feedback-${message.type}`} role="status">
      <Icon size={18} />
      <span>{message.text}</span>
      {onDismiss ? (
        <button
          type="button"
          className="feedback-dismiss"
          onClick={onDismiss}
          aria-label="Fechar aviso"
        >
          <X size={15} />
        </button>
      ) : null}
    </div>
  );
}
