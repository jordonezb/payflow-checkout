import { render, screen } from '@testing-library/react';
import { Status } from './Status';

describe('Componente Status', () => {
  it('debería renderizar APPROVED, DECLINED, ERROR y PENDING', () => {
    const { rerender } = render(
      <Status status="APPROVED" reference="PF-1" transactionId="tx-1" message="Paid" />,
    );
    expect(screen.getByText('APPROVED')).toBeInTheDocument();
    expect(screen.getByText('Payment Successful')).toBeInTheDocument();

    rerender(<Status status="DECLINED" reference="PF-2" transactionId="tx-2" />);
    expect(screen.getByText('DECLINED')).toBeInTheDocument();
    expect(screen.getByText('Payment Declined')).toBeInTheDocument();

    rerender(<Status status="ERROR" reference="PF-3" transactionId="tx-3" />);
    expect(screen.getByText('ERROR')).toBeInTheDocument();
    expect(screen.getByText('Transaction Error')).toBeInTheDocument();

    rerender(<Status status="PENDING" reference="PF-4" transactionId="tx-4" />);
    expect(screen.getByText('PENDING')).toBeInTheDocument();
    expect(screen.getByText('Payment Pending')).toBeInTheDocument();
  });
});
