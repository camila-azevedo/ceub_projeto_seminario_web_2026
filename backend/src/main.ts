import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { configurarApp } from './configurar-app';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser('json', { limit: '100kb' });
  configurarApp(app);

  // Documentação da API (Swagger) em /api/docs
  const doc = new DocumentBuilder()
    .setTitle('CIMDP API')
    .setDescription('Calculadora Inteligente de Manejo e Dosagem Preditiva')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));

  const porta = Number(process.env.PORT ?? 3000);
    await app.listen(porta, '0.0.0.0');
  console.log(`API em http://localhost:${porta}/api  |  Swagger em http://localhost:${porta}/api/docs`);
}
bootstrap();
