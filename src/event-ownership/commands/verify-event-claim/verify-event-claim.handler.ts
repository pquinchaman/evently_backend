import {
    Injectable,
    NotFoundException,
    UnprocessableEntityException,
} from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventClaimRequestEntity } from '../../../domain/entities/event-claim-request.entity';
import { UserEntity } from '../../../domain/entities/user.entity';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceType } from '../../../domain/enums/workspace-type.enum';
import { EventClaimedDomainEvent } from '../../../domain/events/event-claimed.domain-event';
import { VerifyEventClaimCommand } from './verify-event-claim.command';

@Injectable()
@CommandHandler(VerifyEventClaimCommand)
export class VerifyEventClaimHandler implements ICommandHandler<VerifyEventClaimCommand, void> {
    constructor(
        private readonly dataSource: DataSource,
        @InjectRepository(EventClaimRequestEntity)
        private readonly claimRepository: Repository<EventClaimRequestEntity>,
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        @InjectRepository(UserEntity)
        private readonly userRepository: Repository<UserEntity>,
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        private readonly eventBus: EventBus,
    ) {}

    async execute(command: VerifyEventClaimCommand): Promise<void> {
        const { eventId, code, requesterId } = command.payload;

        const claimRequest = await this.claimRepository.findOne({
            where: { eventId, requestedById: requesterId, verifiedAt: IsNull() },
            order: { createdAt: 'DESC' },
            select: { id: true, verificationCodeHash: true, expiresAt: true },
        });

        if (!claimRequest) {
            throw new NotFoundException('No se encontró una solicitud de reclamo pendiente para este evento.');
        }

        if (claimRequest.expiresAt < new Date()) {
            throw new UnprocessableEntityException({
                code: 'CLAIM_CODE_EXPIRED',
                message: 'El código de verificación ha expirado. Solicitá uno nuevo.',
            });
        }

        const codeMatches = await bcrypt.compare(code, claimRequest.verificationCodeHash);
        if (!codeMatches) {
            throw new UnprocessableEntityException({
                code: 'CLAIM_CODE_INVALID',
                message: 'El código ingresado no es correcto.',
            });
        }

        const event = await this.eventRepository.findOne({
            where: { id: eventId },
            select: { id: true, title: true, workspaceId: true },
        });

        if (!event) {
            throw new NotFoundException(`Evento con id "${eventId}" no encontrado`);
        }

        const requester = await this.userRepository.findOne({
            where: { id: requesterId },
            select: { id: true, fullName: true },
        });

        if (!requester) {
            throw new NotFoundException(`Usuario con id "${requesterId}" no encontrado`);
        }

        const requesterWorkspace = await this.workspaceRepository.findOne({
            where: { ownerId: requesterId, type: WorkspaceType.PERSONAL },
            select: { id: true },
        });

        if (!requesterWorkspace) {
            throw new UnprocessableEntityException({
                code: 'REQUESTER_HAS_NO_WORKSPACE',
                message: 'El usuario no tiene un workspace personal.',
            });
        }

        // Load previous owner email BEFORE the workspace changes
        const previousWorkspace = await this.workspaceRepository.findOne({
            where: { id: event.workspaceId },
            select: { ownerId: true },
            relations: { owner: true },
        });
        const previousOwnerEmail = (previousWorkspace?.owner as UserEntity | undefined)?.email ?? null;

        // Atomic: consuming the claim token and transferring ownership are a single invariant —
        // one must not succeed without the other.
        await this.dataSource.transaction(async (em) => {
            await em.update(EventEntity, eventId, { workspaceId: requesterWorkspace.id });
            await em.update(EventClaimRequestEntity, claimRequest.id, { verifiedAt: new Date() });
        });

        this.eventBus.publish(
            new EventClaimedDomainEvent(
                eventId,
                event.title,
                requesterId,
                requester.fullName,
                previousOwnerEmail,
            ),
        );
    }
}
