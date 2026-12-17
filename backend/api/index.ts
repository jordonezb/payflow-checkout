import path from 'path';
import { register } from 'tsconfig-paths';

// Registra los alias de TypeScript para ejecución serverless en Vercel
register({
  baseUrl: path.resolve(__dirname, '..'),
  paths: {
    '@domain/*': ['src/domain/*'],
    '@application/*': ['src/application/*'],
    '@infrastructure/*': ['src/infrastructure/*'],
  },
});

import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express, { Express, Request, Response } from 'express';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';

const server: Express = express();
let cachedServer: Express | null = null;

async function createServerlessApp(): Promise<Express> {
  if (cachedServer) {
    return cachedServer;
  }

  const app = await NestFactory.create(AppModule, new ExpressAdapter(server));
  configureApp(app);
  await app.init();
  cachedServer = server;
  return cachedServer;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  const appServer = await createServerlessApp();
  appServer(req, res);
}
