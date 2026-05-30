import {
    BadRequestException,
    Injectable,
    NotFoundException,
    UnprocessableEntityException,
} from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { CreateEntityHandler } from '../../../shared/cqrs';
import { EventClaimRequestEntity } from '../../../domain/entities/event-claim-request.entity';
import { EventEntity } from '../../../domain/entities/event.entity';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { EventClaimCodeRequestedNotificationEvent } from '../../../domain/notifications/event-claim-code-requested.notification-event';
import {
    RequestEventClaimCommand,
    RequestEventClaimCommandPayload,
} from './request-event-claim.command';

const CODE_EXPIRY_MINUTES = 15;
const CODE_SALT_ROUNDS = 10;

interface ClaimRequestContext {
    contactEmail: string;
    eventTitle: string;
    plainCode: string;
}

@Injectable()
@CommandHandler(RequestEventClaimCommand)
export class RequestEventClaimHandler extends CreateEntityHandler<
    EventClaimRequestEntity,
    RequestEventClaimCommandPayload,
    RequestEventClaimCommand,
    ClaimRequestContext
> {
    constructor(
        @InjectRepository(EventClaimRequestEntity)
        repository: Repository<EventClaimRequestEntity>,
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        private readonly eventBus: EventBus,
    ) {
        super(repository);
    }

    protected override async beforeCreate(
        payload: RequestEventClaimCommandPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        const { eventId, requesterId } = payload;

        const eventRepo = entityManager
            ? entityManager.getRepository(EventEntity)
            : this.eventRepository;

        const event = await eventRepo.findOne({
            where: { id: eventId },
            select: { id: true, status: true, contactEmail: true, workspaceId: true },
        });

        if (!event) {
            throw new NotFoundException(`Evento con id "${eventId}" no encontrado`);
        }

        if (event.status === EventStatus.ARCHIVED) {
            throw new UnprocessableEntityException({
                code: 'EVENT_ARCHIVED',
                message: 'No se puede reclamar un evento archivado.',
            });
        }

        if (!event.contactEmail) {
            throw new UnprocessableEntityException({
                code: 'EVENT_NO_CONTACT_EMAIL',
                message: 'Este evento no tiene un correo de contacto configurado para verificar el reclamo.',
            });
        }

        const workspaceRepo = entityManager
            ? entityManager.getRepository(WorkspaceEntity)
            : this.workspaceRepository;

        const workspace = await workspaceRepo.findOne({
            where: { id: event.workspaceId },
            select: { ownerId: true },
        });

        if (workspace?.ownerId === requesterId) {
            throw new BadRequestException('Ya sos el dueño de este evento.');
        }
    }

    protected override async resolveCreationContext(
        payload: RequestEventClaimCommandPayload,
        entityManager?: EntityManager,
    ): Promise<ClaimRequestContext> {
        const eventRepo = entityManager
            ? entityManager.getRepository(EventEntity)
            : this.eventRepository;

        const event = await eventRepo.findOne({
            where: { id: payload.eventId },
            select: { title: true, contactEmail: true },
        });

        return {
            contactEmail: event!.contactEmail!,
            eventTitle: event!.title,
            plainCode: this.generateCode(),
        };
    }

    protected async buildEntityData(
        payload: RequestEventClaimCommandPayload,
        context: ClaimRequestContext,
    ): Promise<DeepPartial<EventClaimRequestEntity>> {
        const verificationCodeHash = await bcrypt.hash(context.plainCode, CODE_SALT_ROUNDS);
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + CODE_EXPIRY_MINUTES);

        return {
            eventId: payload.eventId,
            requestedById: payload.requesterId,
            verificationCodeHash,
            expiresAt,
            verifiedAt: null,
        };
    }

    protected override async afterCreate(
        _saved: EventClaimRequestEntity,
        _payload: RequestEventClaimCommandPayload,
        context: ClaimRequestContext,
    ): Promise<void> {
        this.eventBus.publish(
            new EventClaimCodeRequestedNotificationEvent(
                context.contactEmail,
                context.eventTitle,
                context.plainCode,
                CODE_EXPIRY_MINUTES,
            ),
        );
    }

    private generateCode(): string {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }
}
