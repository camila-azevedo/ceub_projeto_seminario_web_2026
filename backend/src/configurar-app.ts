import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { ErrosBancoFilter } from './common/erros-banco.filter';

/** Configurações de segurança usadas pela API e pelos testes e2e */
export function configurarApp(app: INestApplication) {
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');

  // Cabeçalhos de segurança HTTP, incluindo Content-Security-Policy (CSP)
  app.use(helmet());

  // CORS: só o endereço do front-end pode chamar a API pelo navegador
  app.enableCors({
    origin: config.get<string>('CORS_ORIGINS', 'http://localhost:5173').split(',').map((s) => s.trim()),
    methods: ['GET', 'POST', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Validação de entrada (OWASP): rejeita campos desconhecidos e tipos errados
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  app.useGlobalFilters(new ErrosBancoFilter());
}
