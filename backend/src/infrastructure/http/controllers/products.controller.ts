import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { GetProductByIdUseCase } from '@application/use-cases/get-product-by-id.use-case';
import { GetProductsUseCase } from '@application/use-cases/get-products.use-case';
import { EnvCheckoutConfigAdapter } from '@infrastructure/config/env-checkout-config.adapter';
import { mapDomainErrorToHttpException } from '@infrastructure/http/mappers/domain-error-to-http.mapper';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly getProductsUseCase: GetProductsUseCase,
    private readonly getProductByIdUseCase: GetProductByIdUseCase,
    private readonly config: EnvCheckoutConfigAdapter,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar productos disponibles con stock actual y tarifas en COP' })
  @ApiResponse({ status: 200, description: 'Catálogo obtenido correctamente' })
  async findAll() {
    const result = await this.getProductsUseCase.execute();
    if (result.isErr) {
      throw mapDomainErrorToHttpException(result.error);
    }

    return {
      products: result.value,
      fees: {
        baseFeeInCents: this.config.getBaseFeeInCents(),
        deliveryFeeInCents: this.config.getDeliveryFeeInCents(),
        currency: 'COP',
      },
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de un producto por UUID' })
  @ApiResponse({ status: 200, description: 'Producto encontrado' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  async findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    const result = await this.getProductByIdUseCase.execute(id);
    if (result.isErr) {
      throw mapDomainErrorToHttpException(result.error);
    }

    return result.value;
  }
}
