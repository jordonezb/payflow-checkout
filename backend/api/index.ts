import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express, { Express, Request, Response } from 'express';
import { AppModule } from '../dist/app.module';
import { configureApp } from '../dist/bootstrap';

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
