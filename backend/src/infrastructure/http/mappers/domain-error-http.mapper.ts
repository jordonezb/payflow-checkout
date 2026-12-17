import {
  BadRequestException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { DomainError } from '../../../domain/errors/domain.error';

/**
 * Traduce errores puros de dominio a excepciones HTTP exclusivamente en la capa de controladores.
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
    case 'PRODUCT_NOT_FOUND':
    case 'TRANSACTION_NOT_FOUND':
      return new NotFoundException(payload);
    case 'INSUFFICIENT_STOCK':
    case 'CONFLICT_ERROR':
      return new ConflictException(payload);
    case 'PAYMENT_GATEWAY_ERROR':
    case 'PERSISTENCE_ERROR':
    default:
      return new InternalServerErrorException(payload);
  }
}
