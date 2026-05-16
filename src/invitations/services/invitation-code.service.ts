import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { InvitationGroupEntity } from '../../domain/entities/invitation-group.entity';

/**
 * Servicio para generar códigos de invitación únicos.
 *
 * Los códigos generados tienen el formato: INV-XXXXXXXX
 * donde XXXXXXXX son 8 caracteres hexadecimales en mayúsculas.
 */
@Injectable()
export class InvitationCodeService {
    constructor(
        @InjectRepository(InvitationGroupEntity)
        private readonly invitationGroupRepository: Repository<InvitationGroupEntity>,
    ) {}

    /**
     * Genera un código de invitación candidato.
     * Formato: INV-XXXXXXXX (8 caracteres hex en mayúsculas)
     */
    private generateCandidate(): string {
        return `INV-${randomBytes(4).toString('hex').toUpperCase()}`;
    }

    /**
     * Genera un código de invitación único verificando que no exista en la base de datos.
     *
     * Intenta generar códigos hasta encontrar uno que no esté en uso.
     * En la práctica, con 4 bytes (32 bits) de aleatoriedad, las colisiones son muy raras.
     *
     * @param entityManager - EntityManager opcional para usar dentro de transacciones
     * @returns Código de invitación único
     */
    async generateUnique(entityManager?: EntityManager): Promise<string> {
        const repository = this.getRepository(entityManager);

        // Límite de intentos para evitar loops infinitos en caso de problema
        const maxAttempts = 10;
        let attempts = 0;

        while (attempts < maxAttempts) {
            const candidate = this.generateCandidate();

            const existing = await repository.findOne({
                where: { invitationCode: candidate },
                select: ['id'],
            });

            if (!existing) {
                return candidate;
            }

            attempts++;
        }

        // Si llegamos aquí, hubo un problema muy raro
        throw new Error(
            'Failed to generate unique invitation code after multiple attempts',
        );
    }

    /**
     * Obtiene el repositorio correcto según si hay una transacción activa.
     */
    private getRepository(
        entityManager?: EntityManager,
    ): Repository<InvitationGroupEntity> {
        if (entityManager) {
            return entityManager.getRepository(InvitationGroupEntity);
        }

        return this.invitationGroupRepository;
    }
}
