import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource, IsNull } from 'typeorm';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { EventActivityLogService } from '../../../activity/services/event-activity-log.service';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import {
    PromoteGuestToContactCommand,
    PromoteGuestToContactCommandPayload,
} from './promote-guest-to-contact.command';

/**
 * Handler custom (no usa UpdateEntityHandler) porque el caso de uso es atómico
 * sobre 2 filas: el guest promovido + cualquier otro contacto previo del grupo.
 *
 * Inyecta `EventActivityLogService` directamente para escribir la activity dentro
 * de la misma transacción que la promoción. Esto preserva atomicidad
 * (si el log falla, la promoción se revierte).
 */
@Injectable()
@CommandHandler(PromoteGuestToContactCommand)
export class PromoteGuestToContactHandler
    implements ICommandHandler<PromoteGuestToContactCommand, GuestEntity>
{
    constructor(
        private readonly dataSource: DataSource,
        private readonly activityLog: EventActivityLogService,
        private readonly eventAccess: EventAccessService,
    ) {}

    async execute(command: PromoteGuestToContactCommand): Promise<GuestEntity> {
        const { payload } = command;

        return this.dataSource.transaction(async (manager) => {
            const guestRepo = manager.getRepository(GuestEntity);

            const guest = await guestRepo.findOne({
                where: { id: payload.guestId, removedAt: IsNull() },
                relations: { invitationGroup: { event: true } },
            });

            if (!guest) {
                throw new NotFoundException(
                    `Guest with id ${payload.guestId} not found`,
                );
            }

            await this.eventAccess.authorize({ userId: payload.actorUserId, event: guest.invitationGroup.event, action: EventAction.MANAGE_GUESTS, activeWorkspaceId: payload.workspaceId });

            if (guest.isGroupContact) {
                return guest;
            }

            if (!guest.email && !guest.phone) {
                throw new BadRequestException(
                    'The guest must have at least one contact method (email or phone) to become the group contact',
                );
            }

            await guestRepo.update(
                { invitationGroupId: guest.invitationGroupId, isGroupContact: true },
                { isGroupContact: false },
            );

            guest.isGroupContact = true;
            const saved = await guestRepo.save(guest);

            await this.activityLog.log(
                {
                    eventId: guest.invitationGroup.event.id,
                    actorUserId: payload.actorUserId,
                    actorLabel: payload.actorLabel,
                    action: EventActivityAction.GUEST_PROMOTED_TO_CONTACT,
                    subjectType: EventActivitySubjectType.GUEST,
                    subjectId: saved.id,
                    subjectLabel: saved.fullName,
                    metadata: {
                        invitationGroupId: saved.invitationGroupId,
                    },
                },
                manager,
            );

            return saved;
        });
    }
}
