import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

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
