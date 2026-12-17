import {
  BadRequestException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DomainError } from '@domain/common/result';

/**
 * Traduce errores de dominio ROP a excepciones HTTP exclusivamente en controladores.
 */
export function mapDomainErrorToHttpException(error: DomainError): HttpException {
  const payload = {
    code: error.code,
    message: error.message,
    ...(error.details ? { details: error.details } : {}),
  };

  switch (error.code) {
    case 'VALIDATION_ERROR':
      return new BadRequestException(payload);
    case 'NOT_FOUND':
      return new NotFoundException(payload);
    case 'OUT_OF_STOCK':
    case 'INVALID_STATE':
      return new ConflictException(payload);
    case 'PAYMENT_FAILED':
      return new ServiceUnavailableException(payload);
    case 'INTERNAL_ERROR':
    default:
      return new InternalServerErrorException(payload);
  }
}
