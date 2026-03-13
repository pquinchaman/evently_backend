import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('Evently API (e2e)', () => {
    let app: INestApplication;

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();

        // Aplicar la misma configuración que main.ts
        app.useGlobalPipes(
            new ValidationPipe({
                whitelist: true,
                forbidNonWhitelisted: true,
                transform: true,
            }),
        );
        app.enableCors({
            origin: true,
            credentials: true,
        });
        app.setGlobalPrefix('api');

        await app.init();
    });

    afterAll(async () => {
        await app.close();
    });

    describe('Health Check', () => {
        it('should start the application successfully', () => {
            expect(app).toBeDefined();
        });
    });

    // TODO: Agregar tests cuando los módulos sean implementados
});
