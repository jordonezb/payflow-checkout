import path from 'path';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express, { Express, Request, Response } from 'express';
import { register } from 'tsconfig-paths';

let aliasesRegistered = false;

function ensureAliasesRegistered(): void {
  if (aliasesRegistered) {
    return;
  }

  register({
    baseUrl: path.resolve(__dirname, '..'),
    paths: {
      '@domain/*': ['src/domain/*'],
      '@application/*': ['src/application/*'],
      '@infrastructure/*': ['src/infrastructure/*'],
    },
  });
  aliasesRegistered = true;
}

const server: Express = express();
let cachedServer: Express | null = null;

async function createServerlessApp(): Promise<Express> {
  if (cachedServer) {
    return cachedServer;
  }

  // Registra alias antes de importar AppModule/bootstrap para evitar hoisting en CommonJS
  ensureAliasesRegistered();

  const { AppModule } = require('../src/app.module') as typeof import('../src/app.module');
  const { configureApp } = require('../src/bootstrap') as typeof import('../src/bootstrap');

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
