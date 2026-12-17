import { render, screen } from '@testing-library/react';
import { Status } from '@components/Status';

describe('Componente Status', () => {
  it('debería renderizar APPROVED, DECLINED, VOIDED (como DECLINED), ERROR y PENDING', () => {
    const { rerender } = render(
      <Status status="APPROVED" reference="PF-1" transactionId="tx-1" message="Paid" />,
    );
    expect(screen.getByText('APPROVED')).toBeInTheDocument();

    rerender(<Status status="DECLINED" reference="PF-2" transactionId="tx-2" />);
    expect(screen.getByText('DECLINED')).toBeInTheDocument();

    rerender(<Status status="VOIDED" reference="PF-3" transactionId="tx-3" />);
    expect(screen.getByText('DECLINED')).toBeInTheDocument();

    rerender(<Status status="ERROR" reference="PF-4" transactionId="tx-4" />);
    expect(screen.getByText('ERROR')).toBeInTheDocument();

    rerender(<Status status="PENDING" reference="PF-5" transactionId="tx-5" />);
    expect(screen.getByText('PENDING')).toBeInTheDocument();
  });
});
