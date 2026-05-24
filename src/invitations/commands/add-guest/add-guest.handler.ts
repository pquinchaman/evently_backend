import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import { CreateEntityHandler } from '../../../shared/cqrs/commands/handlers/create-entity.handler';
import { CreateActivityDeclaration } from '../../../shared/cqrs/activity/create-activity-declaration';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';
import { ActivityAction } from '../../../domain/enums/activity-action.enum';
import { ActivitySubjectType } from '../../../domain/enums/activity-subject-type.enum';
import { AddGuestCommand, AddGuestCommandPayload } from './add-guest.command';

@Injectable()
@CommandHandler(AddGuestCommand)
export class AddGuestHandler extends CreateEntityHandler<
    GuestEntity,
    AddGuestCommandPayload,
    AddGuestCommand
> {
    constructor(
        @InjectRepository(GuestEntity)
        repository: Repository<GuestEntity>,
        @InjectRepository(InvitationGroupEntity)
        private readonly invitationGroupRepository: Repository<InvitationGroupEntity>,
        eventBus: EventBus,
    ) {
        super(repository, eventBus);
    }

    protected async ensureCanCreate(
        payload: AddGuestCommandPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        const repo = entityManager
            ? entityManager.getRepository(InvitationGroupEntity)
            : this.invitationGroupRepository;

        const group = await repo.findOne({
            where: { id: payload.groupId, archivedAt: null },
            relations: { event: true },
        });

        if (!group) {
            throw new NotFoundException(
                `Invitation group with id ${payload.groupId} not found`,
            );
        }

        if (group.event.ownerId !== payload.ownerId) {
            throw new ForbiddenException(
                'You can only add guests to invitation groups of your own events',
            );
        }
    }

    protected async mapToEntityData(
        payload: AddGuestCommandPayload,
    ): Promise<DeepPartial<GuestEntity>> {
        return {
            invitationGroupId: payload.groupId,
            fullName: payload.fullName,
            ageGroup: payload.ageGroup ?? GuestAgeGroup.ADULT,
            isGroupContact: false,
            email: payload.email ?? null,
            phone: payload.phone ?? null,
        };
    }

    /**
     * Declara la activity `GUEST_ADDED`.
     *
     * El subject es el guest creado, pero el scope del timeline es el evento
     * padre. Como el guest sólo conoce su `invitationGroupId`, hace falta
     * un lookup ligero para resolver `eventId`.
     */
    protected async declareActivity(
        created: GuestEntity,
        payload: AddGuestCommandPayload,
    ): Promise<CreateActivityDeclaration> {
        const group = await this.invitationGroupRepository.findOne({
            where: { id: created.invitationGroupId },
            select: { id: true, eventId: true },
        });

        return {
            eventId: group!.eventId,
            actorUserId: payload.ownerId,
            actorLabel: payload.actorLabel,
            action: ActivityAction.GUEST_ADDED,
            subjectType: ActivitySubjectType.GUEST,
            subjectId: created.id,
            subjectLabel: created.fullName,
            snapshot: {
                ageGroup: created.ageGroup,
                invitationGroupId: created.invitationGroupId,
            },
        };
    }
}
