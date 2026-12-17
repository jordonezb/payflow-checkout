import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DomainError } from '@domain/common/result';
import { mapDomainErrorToHttpException } from '@infrastructure/http/mappers/domain-error-to-http.mapper';

describe('mapDomainErrorToHttpException', () => {
  it('debería traducir cada código de DomainError a la excepción HTTP correcta', () => {
    expect(mapDomainErrorToHttpException(DomainError.validation('val'))).toBeInstanceOf(
      BadRequestException,
    );
    expect(mapDomainErrorToHttpException(DomainError.notFound('nf'))).toBeInstanceOf(
      NotFoundException,
    );
    expect(
      mapDomainErrorToHttpException(DomainError.outOfStock('oos', { stock: 0 })),
    ).toBeInstanceOf(ConflictException);
    expect(mapDomainErrorToHttpException(DomainError.invalidState('inv'))).toBeInstanceOf(
      ConflictException,
    );
    expect(mapDomainErrorToHttpException(DomainError.paymentFailed('pf'))).toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(mapDomainErrorToHttpException(DomainError.internal('int'))).toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});
