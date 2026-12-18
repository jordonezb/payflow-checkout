import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CreateCheckoutTransactionUseCase } from '@application/use-cases/create-checkout-transaction.use-case';
import { GetProductByIdUseCase } from '@application/use-cases/get-product-by-id.use-case';
import { GetProductsUseCase } from '@application/use-cases/get-products.use-case';
import { GetTransactionByIdUseCase } from '@application/use-cases/get-transaction-by-id.use-case';
import { ProcessPaymentUseCase } from '@application/use-cases/process-payment.use-case';
import { CHECKOUT_CONFIG_PORT } from '@domain/ports/checkout-config.port';
import { PAYMENT_GATEWAY_PORT } from '@domain/ports/payment-gateway.port';
import { PRODUCT_REPOSITORY_PORT } from '@domain/ports/product.repository.port';
import { TRANSACTION_REPOSITORY_PORT } from '@domain/ports/transaction.repository.port';
import { SandboxPaymentAdapter } from '@infrastructure/adapters/payment/sandbox-payment.adapter';
import { PrismaProductRepository } from '@infrastructure/adapters/prisma/prisma-product.repository';
import { PrismaService } from '@infrastructure/adapters/prisma/prisma.service';
import { PrismaTransactionRepository } from '@infrastructure/adapters/prisma/prisma-transaction.repository';
import { EnvCheckoutConfigAdapter } from '@infrastructure/config/env-checkout-config.adapter';
import { DocsController } from '@infrastructure/http/controllers/docs.controller';
import { HealthController } from '@infrastructure/http/controllers/health.controller';
import { ProductsController } from '@infrastructure/http/controllers/products.controller';
import { TransactionsController } from '@infrastructure/http/controllers/transactions.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
  ],
  controllers: [HealthController, DocsController, ProductsController, TransactionsController],
  providers: [
    PrismaService,
    EnvCheckoutConfigAdapter,
    {
      provide: CHECKOUT_CONFIG_PORT,
      useExisting: EnvCheckoutConfigAdapter,
    },
    {
      provide: PRODUCT_REPOSITORY_PORT,
      useClass: PrismaProductRepository,
    },
    {
      provide: TRANSACTION_REPOSITORY_PORT,
      useClass: PrismaTransactionRepository,
    },
    {
      provide: PAYMENT_GATEWAY_PORT,
      useClass: SandboxPaymentAdapter,
    },
    GetProductsUseCase,
    GetProductByIdUseCase,
    CreateCheckoutTransactionUseCase,
    ProcessPaymentUseCase,
    GetTransactionByIdUseCase,
  ],
})
export class AppModule {}
