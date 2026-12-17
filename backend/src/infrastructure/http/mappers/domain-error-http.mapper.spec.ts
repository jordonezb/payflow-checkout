import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import {
  ConflictError,
  InsufficientStockError,
  PaymentGatewayError,
  PersistenceError,
  ProductNotFoundError,
  TransactionNotFoundError,
  ValidationError,
} from '../../../domain/errors/domain.error';
import { mapDomainErrorToHttpException } from './domain-error-http.mapper';

describe('mapDomainErrorToHttpException', () => {
  it('debería traducir cada DomainError al código HTTP adecuado', () => {
    expect(mapDomainErrorToHttpException(new ValidationError('bad'))).toBeInstanceOf(
      BadRequestException,
    );
    expect(mapDomainErrorToHttpException(new ProductNotFoundError('nf'))).toBeInstanceOf(
      NotFoundException,
    );
    expect(mapDomainErrorToHttpException(new TransactionNotFoundError('nf'))).toBeInstanceOf(
      NotFoundException,
    );
    expect(
      mapDomainErrorToHttpException(new InsufficientStockError('stock', { available: 0 })),
    ).toBeInstanceOf(ConflictException);
    expect(mapDomainErrorToHttpException(new ConflictError('conflict'))).toBeInstanceOf(
      ConflictException,
    );
    expect(mapDomainErrorToHttpException(new PaymentGatewayError('gw'))).toBeInstanceOf(
      InternalServerErrorException,
    );
    expect(mapDomainErrorToHttpException(new PersistenceError('db'))).toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});
