import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { GetProductByIdUseCase } from '../../../application/use-cases/get-product-by-id.use-case';
import { GetProductsUseCase } from '../../../application/use-cases/get-products.use-case';
import { AppConfigService } from '../../config/app.config';
import { mapDomainErrorToHttpException } from '../mappers/domain-error-http.mapper';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly getProductsUseCase: GetProductsUseCase,
    private readonly getProductByIdUseCase: GetProductByIdUseCase,
    private readonly appConfig: AppConfigService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar catálogo de productos y tarifas vigentes de checkout' })
  @ApiResponse({ status: 200, description: 'Lista de productos con stock actual' })
  async findAll() {
    const result = await this.getProductsUseCase.execute();
    if (result.isErr) {
      throw mapDomainErrorToHttpException(result.error);
    }

    return {
      products: result.value,
      fees: {
        baseFeeInCents: this.appConfig.getBaseFeeInCents(),
        deliveryFeeInCents: this.appConfig.getDeliveryFeeInCents(),
        currency: 'COP',
      },
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle y stock de un producto por UUID' })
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
