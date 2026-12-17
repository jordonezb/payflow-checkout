import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CreateCheckoutTransactionUseCase } from '@application/use-cases/create-checkout-transaction.use-case';
import { GetTransactionByIdUseCase } from '@application/use-cases/get-transaction-by-id.use-case';
import { ProcessPaymentUseCase } from '@application/use-cases/process-payment.use-case';
import { CreateTransactionDto } from '@infrastructure/http/dtos/create-transaction.dto';
import { ProcessPaymentDto } from '@infrastructure/http/dtos/process-payment.dto';
import { mapDomainErrorToHttpException } from '@infrastructure/http/mappers/domain-error-to-http.mapper';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly createTransactionUseCase: CreateCheckoutTransactionUseCase,
    private readonly processPaymentUseCase: ProcessPaymentUseCase,
    private readonly getTransactionByIdUseCase: GetTransactionByIdUseCase,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Crear transacción en estado PENDING y registrar/actualizar cliente' })
  @ApiResponse({ status: 201, description: 'Transacción PENDING creada' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  @ApiResponse({ status: 409, description: 'Stock insuficiente' })
  async create(@Body() dto: CreateTransactionDto) {
    const result = await this.createTransactionUseCase.execute({
      productId: dto.productId,
      quantity: dto.quantity,
      customer: dto.customer,
    });

    if (result.isErr) {
      throw mapDomainErrorToHttpException(result.error);
    }

    return result.value;
  }

  @Post(':id/pay')
  @ApiOperation({ summary: 'Procesar pago con tarjeta y registrar datos de entrega' })
  @ApiResponse({ status: 201, description: 'Pago procesado (APPROVED, DECLINED, VOIDED o ERROR)' })
  @ApiResponse({ status: 400, description: 'Datos de tarjeta o entrega inválidos' })
  @ApiResponse({ status: 404, description: 'Transacción o producto no encontrado' })
  @ApiResponse({ status: 409, description: 'Estado de transacción inválido o sin stock' })
  @ApiResponse({ status: 503, description: 'Fallo de comunicación con la pasarela' })
  async pay(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ProcessPaymentDto,
  ) {
    const result = await this.processPaymentUseCase.execute({
      transactionId: id,
      card: dto.card,
      delivery: dto.delivery,
    });

    if (result.isErr) {
      throw mapDomainErrorToHttpException(result.error);
    }

    return result.value;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar transacción por UUID para recuperación de estado' })
  @ApiResponse({ status: 200, description: 'Transacción encontrada' })
  @ApiResponse({ status: 404, description: 'Transacción no encontrada' })
  async findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    const result = await this.getTransactionByIdUseCase.execute(id);
    if (result.isErr) {
      throw mapDomainErrorToHttpException(result.error);
    }

    return result.value;
  }
}
