import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
    HttpResponseInterceptor,
    HttpExceptionFilter,
} from './shared/http';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);

    // Habilitar validación global
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
        }),
    );

    // Registrar exception filter global para estandarizar errores
    app.useGlobalFilters(new HttpExceptionFilter());

    // Registrar interceptor global para estandarizar respuestas exitosas
    app.useGlobalInterceptors(
        new HttpResponseInterceptor(app.get(Reflector)),
    );

    // Habilitar CORS
    app.enableCors({
        origin: true,
        credentials: true,
    });

    // Prefijo global de API
    app.setGlobalPrefix('api');

    const configService = app.get(ConfigService);
    const port = configService.get('PORT') || 3000;

    await app.listen(port);

    console.log(`🚀 Application is running on: http://localhost:${port}/api`);
}

bootstrap();
