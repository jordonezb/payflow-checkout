import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CreateCheckoutTransactionUseCase } from '../../../application/use-cases/create-checkout-transaction.use-case';
import { GetTransactionStatusUseCase } from '../../../application/use-cases/get-transaction-status.use-case';
import { CreateCheckoutDto } from '../dtos/create-checkout.dto';
import { mapDomainErrorToHttpException } from '../mappers/domain-error-http.mapper';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly createCheckoutUseCase: CreateCheckoutTransactionUseCase,
    private readonly getTransactionStatusUseCase: GetTransactionStatusUseCase,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Procesar pago con tarjeta y registrar envío' })
  @ApiResponse({ status: 201, description: 'Transacción procesada (APPROVED, DECLINED o ERROR)' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o validación Luhn fallida' })
  @ApiResponse({ status: 409, description: 'Stock insuficiente' })
  async create(@Body() dto: CreateCheckoutDto) {
    const result = await this.createCheckoutUseCase.execute({
      productId: dto.productId,
      quantity: dto.quantity,
      customer: dto.customer,
      delivery: dto.delivery,
      card: dto.card,
    });

    if (result.isErr) {
      throw mapDomainErrorToHttpException(result.error);
    }

    return result.value;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar estado de una transacción por UUID' })
  @ApiResponse({ status: 200, description: 'Estado de la transacción' })
  @ApiResponse({ status: 404, description: 'Transacción no encontrada' })
  async findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    const result = await this.getTransactionStatusUseCase.execute(id);
    if (result.isErr) {
      throw mapDomainErrorToHttpException(result.error);
    }

    return result.value;
  }
}
