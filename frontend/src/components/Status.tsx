import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { TransactionStatusType } from '../services/api';

interface StatusProps {
  status: TransactionStatusType;
  reference: string;
  transactionId: string;
  message?: string | null;
}

/**
 * Indicador visual de estado final de transacción (APPROVED, DECLINED, ERROR o PENDING).
 */
export function Status({ status, reference, transactionId, message }: StatusProps): JSX.Element {
  const config = {
    APPROVED: {
      className: 'status-approved',
      icon: <CheckCircle2 size={44} />,
      headline: 'Payment Successful',
      description: message || 'Your order is confirmed and being prepared for delivery.',
    },
    DECLINED: {
      className: 'status-declined',
      icon: <XCircle size={44} />,
      headline: 'Payment Declined',
      description: message || 'Your card was declined. Please check your card or try another one.',
    },
    ERROR: {
      className: 'status-error',
      icon: <AlertTriangle size={44} />,
      headline: 'Transaction Error',
      description: message || 'We encountered an issue processing your payment.',
    },
    PENDING: {
      className: 'status-pending',
      icon: <Clock size={44} />,
      headline: 'Payment Pending',
      description: message || 'Your payment is still being verified by the processor.',
    },
  }[status];

  return (
    <div className={`status-card ${config.className}`} data-testid="transaction-status-card">
      <div className="status-icon">{config.icon}</div>
      <span className="status-badge">{status}</span>
      <h2 className="status-headline">{config.headline}</h2>
      <p className="status-description">{config.description}</p>
      <div className="status-meta">
        <div>
          <span className="meta-label">Transaction ID</span>
          <strong className="meta-value">{transactionId}</strong>
        </div>
        <div>
          <span className="meta-label">Reference</span>
          <strong className="meta-value">{reference}</strong>
        </div>
      </div>
    </div>
  );
}
