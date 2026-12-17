import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { EnvCheckoutConfigAdapter } from '@infrastructure/config/env-checkout-config.adapter';

const SWAGGER_CDN_BASE = 'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0';

/**
 * Configura middlewares OWASP, CORS, pipes globales y Swagger UI (CDN para Vercel Serverless).
 */
export function configureApp(app: INestApplication): INestApplication {
  const config = app.get(EnvCheckoutConfigAdapter);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com'],
          imgSrc: ["'self'", 'data:', 'https://validator.swagger.io'],
          fontSrc: ["'self'", 'data:', 'https://cdnjs.cloudflare.com'],
          connectSrc: ["'self'"],
        },
      },
    }),
  );

  app.enableCors({
    origin: config.getCorsOrigins(),
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('PayFlow Checkout API')
    .setDescription('API REST para catálogo, inventario y pagos con tarjeta en ambiente Sandbox')
    .setVersion('1.0.0')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup('api/docs', app, document, {
    customCssUrl: `${SWAGGER_CDN_BASE}/swagger-ui.min.css`,
    customJs: [
      `${SWAGGER_CDN_BASE}/swagger-ui-bundle.min.js`,
      `${SWAGGER_CDN_BASE}/swagger-ui-standalone-preset.min.js`,
    ],
  });

  return app;
}
