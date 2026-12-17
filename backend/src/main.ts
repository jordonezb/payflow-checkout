import { NestFactory } from '@nestjs/core';
import { EnvCheckoutConfigAdapter } from '@infrastructure/config/env-checkout-config.adapter';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  const config = app.get(EnvCheckoutConfigAdapter);
  await app.listen(config.getPort());
}

void bootstrap();
