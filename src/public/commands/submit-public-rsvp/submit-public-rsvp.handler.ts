import {
    BadRequestException,
    Injectable,
    Logger,
    NotFoundException,
} from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { RsvpEntity } from '../../../domain/entities/rsvp.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { EventActivityLogService } from '../../../activity/services/event-activity-log.service';
import { SubmitPublicRsvpCommand } from './submit-public-rsvp.command';
import { GetPublicInviteResult } from '../../queries/get-public-invite/get-public-invite.result';
import { toPublicInviteResult } from '../../mappers/public-invite.mapper';

@Injectable()
@CommandHandler(SubmitPublicRsvpCommand)
export class SubmitPublicRsvpHandler
    implements ICommandHandler<SubmitPublicRsvpCommand, GetPublicInviteResult>
{
    private readonly logger = new Logger(SubmitPublicRsvpHandler.name);

    constructor(
        @InjectRepository(InvitationGroupEntity)
        private readonly groupRepository: Repository<InvitationGroupEntity>,
        @InjectRepository(RsvpEntity)
        private readonly rsvpRepository: Repository<RsvpEntity>,
        @InjectRepository(GuestEntity)
        private readonly guestRepository: Repository<GuestEntity>,
        private readonly activityLog: EventActivityLogService,
    ) {}

    async execute(command: SubmitPublicRsvpCommand): Promise<GetPublicInviteResult> {
        const { invitationCode, status, confirmedOpenCompanionCount, guestAttendance } = command.payload;

        const group = await this.groupRepository
            .createQueryBuilder('grp')
            .leftJoinAndSelect('grp.event', 'event')
            .leftJoinAndSelect('grp.guests', 'guest', 'guest.removed_at IS NULL')
            .leftJoinAndSelect('grp.rsvp', 'rsvp')
            .where('grp.invitation_code = :invitationCode', { invitationCode })
            .andWhere('grp.archived_at IS NULL')
            .orderBy('guest.created_at', 'ASC')
            .getOne();

        if (!group || group.event.status !== EventStatus.PUBLISHED || !group.event.rsvpEnabled) {
            throw new NotFoundException('Invitation not found');
        }

        if (status === RsvpStatus.CONFIRMED) {
            if (confirmedOpenCompanionCount > group.openCompanionCapacity) {
                throw new BadRequestException(
                    `confirmedOpenCompanionCount cannot exceed openCompanionCapacity (${group.openCompanionCapacity})`,
                );
            }

            const groupGuestIds = new Set(group.guests.map((g) => g.id));
            const invalidIds = guestAttendance.filter((ga) => !groupGuestIds.has(ga.guestId));
            if (invalidIds.length > 0) {
                throw new BadRequestException('One or more guestIds do not belong to this invitation group');
            }
        }

        const isConfirming = status === RsvpStatus.CONFIRMED;

        if (isConfirming) {
            const attendanceMap = new Map(guestAttendance.map((ga) => [ga.guestId, ga.willAttend]));
            for (const guest of group.guests) {
                if (attendanceMap.has(guest.id)) {
                    guest.willAttend = attendanceMap.get(guest.id)!;
                    await this.guestRepository.save(guest);
                }
            }
        } else {
            for (const guest of group.guests) {
                guest.willAttend = false;
                await this.guestRepository.save(guest);
            }
        }

        const confirmedGuestCount = isConfirming
            ? guestAttendance.filter((ga) => ga.willAttend).length
            : 0;

        const rsvp = group.rsvp ?? this.rsvpRepository.create({ invitationGroupId: group.id });
        rsvp.status = status;
        rsvp.confirmedGuestCount = confirmedGuestCount;
        rsvp.confirmedOpenCompanionCount = isConfirming ? confirmedOpenCompanionCount : 0;
        rsvp.confirmedAt = new Date();
        const savedRsvp = await this.rsvpRepository.save(rsvp);

        group.rsvp = savedRsvp;

        await this.logActivity(group, savedRsvp);

        return toPublicInviteResult(group);
    }

    /**
     * Registra la confirmación pública en el timeline del evento.
     *
     * - `actor_user_id` queda en `null` (acción pública sin usuario autenticado).
     * - `actor_label` toma el nombre del guest contacto del grupo (la persona
     *   que típicamente acciona la invitación).
     * - El handler no usa transacción global, por lo que el log es best-effort:
     *   si falla, sólo queda traza en el logger. Trade-off aceptado por ADR-004.
     */
    private async logActivity(
        group: InvitationGroupEntity,
        rsvp: RsvpEntity,
    ): Promise<void> {
        const contact = group.guests.find((g) => g.isGroupContact) ?? group.guests[0];
        const actorLabel = contact ? `${contact.fullName} (invitado público)` : 'Invitado público';

        try {
            await this.activityLog.log({
                eventId: group.event.id,
                actorUserId: null,
                actorLabel,
                action: EventActivityAction.RSVP_SUBMITTED,
                subjectType: EventActivitySubjectType.RSVP,
                subjectId: rsvp.id,
                subjectLabel: group.invitationLabel ?? group.invitationCode,
                metadata: {
                    rsvpStatus: rsvp.status,
                    confirmedGuestCount: rsvp.confirmedGuestCount,
                    confirmedOpenCompanionCount: rsvp.confirmedOpenCompanionCount,
                    invitationGroupId: group.id,
                },
            });

            this.logger.debug(
                JSON.stringify({
                    event: 'activity_log_written',
                    eventId: group.event.id,
                    action: EventActivityAction.RSVP_SUBMITTED,
                    subjectType: EventActivitySubjectType.RSVP,
                    subjectId: rsvp.id,
                    rsvpStatus: rsvp.status,
                }),
            );
        } catch (err) {
            // Structured log: parsable downstream para alerting / métricas.
            this.logger.error(
                JSON.stringify({
                    event: 'activity_log_failed',
                    eventId: group.event.id,
                    action: EventActivityAction.RSVP_SUBMITTED,
                    subjectType: EventActivitySubjectType.RSVP,
                    subjectId: rsvp.id,
                    actorUserId: null,
                    invitationGroupId: group.id,
                    error: err instanceof Error ? err.message : String(err),
                }),
                err instanceof Error ? err.stack : undefined,
            );
        }

        for (const guest of group.guests) {
            if (guest.willAttend === null || guest.willAttend === undefined) continue;

            const guestAction = guest.willAttend
                ? EventActivityAction.GUEST_ATTENDANCE_CONFIRMED
                : EventActivityAction.GUEST_ATTENDANCE_DECLINED;

            try {
                await this.activityLog.log({
                    eventId: group.event.id,
                    actorUserId: null,
                    actorLabel,
                    action: guestAction,
                    subjectType: EventActivitySubjectType.GUEST,
                    subjectId: guest.id,
                    subjectLabel: guest.fullName,
                });

                this.logger.debug(
                    JSON.stringify({
                        event: 'activity_log_written',
                        eventId: group.event.id,
                        action: guestAction,
                        subjectType: EventActivitySubjectType.GUEST,
                        subjectId: guest.id,
                    }),
                );
            } catch (err) {
                this.logger.error(
                    JSON.stringify({
                        event: 'activity_log_failed',
                        eventId: group.event.id,
                        action: guestAction,
                        subjectType: EventActivitySubjectType.GUEST,
                        subjectId: guest.id,
                        actorUserId: null,
                        error: err instanceof Error ? err.message : String(err),
                    }),
                    err instanceof Error ? err.stack : undefined,
                );
            }
        }
    }
}
