import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { createLogsTable } from './clickhouse/schema.js';
import { initNatsStream } from './nats/initStream.js';
import { startLogsConsumer } from './nats/consumer.js';

async function bootstrap() {
  await createLogsTable();
  await initNatsStream();
  void startLogsConsumer().catch((err) => {
    console.error('Failed to start logs consumer:', err);
  });

  const app = await NestFactory.create(AppModule, {
    bodyParser: true,
  });
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });
  app.enableCors({
    origin: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  await app.listen(process.env.PORT ?? 8080);
}
await bootstrap();
