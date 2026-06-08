import {
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventCollaboratorEntity } from '../../../domain/entities/event-collaborator.entity';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { EventCollaboratorRole } from '../../../domain/enums/event-collaborator-role.enum';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { EventActivityLogService } from '../../../activity/services/event-activity-log.service';
import { AssignEventToMemberCommand } from './assign-event-to-member.command';

const ASSIGNABLE_ROLES: WorkspaceMemberRole[] = [
    WorkspaceMemberRole.OWNER,
    WorkspaceMemberRole.ADMIN,
    WorkspaceMemberRole.ORGANIZER,
];

@Injectable()
@CommandHandler(AssignEventToMemberCommand)
export class AssignEventToMemberHandler implements ICommandHandler<AssignEventToMemberCommand, void> {
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        @InjectRepository(EventCollaboratorEntity)
        private readonly collaboratorRepository: Repository<EventCollaboratorEntity>,
        @InjectRepository(WorkspaceMemberEntity)
        private readonly memberRepository: Repository<WorkspaceMemberEntity>,
        private readonly eventAccess: EventAccessService,
        private readonly activityLog: EventActivityLogService,
    ) {}

    async execute(command: AssignEventToMemberCommand): Promise<void> {
        const { eventId, memberId, actorUserId, actorLabel } = command.payload;

        const event = await this.eventRepository.findOne({
            where: { id: eventId },
            select: { id: true, workspaceId: true },
        });

        if (!event) {
            throw new NotFoundException(`Evento con id "${eventId}" no encontrado`);
        }

        await this.eventAccess.authorize({ userId: actorUserId, event, action: EventAction.INVITE_COLLABORATOR });

        const member = await this.memberRepository.findOne({
            where: { id: memberId, workspaceId: event.workspaceId },
            relations: ['user'],
        });

        if (!member) {
            throw new NotFoundException(`Miembro con id "${memberId}" no encontrado en este workspace`);
        }

        if (!ASSIGNABLE_ROLES.includes(member.role)) {
            throw new ForbiddenException(
                'El miembro debe tener rol ORGANIZER o superior para ser asignado como colaborador',
            );
        }

        const existing = await this.collaboratorRepository.findOne({
            where: { eventId, userId: member.userId },
            select: { id: true },
        });

        if (existing) {
            throw new ConflictException('El miembro ya es colaborador de este evento');
        }

        const collaborator = await this.collaboratorRepository.save({
            eventId,
            userId: member.userId,
            invitationId: null,
            role: EventCollaboratorRole.CO_ORGANIZER,
        });

        await this.activityLog.log({
            eventId,
            actorUserId,
            actorLabel,
            action: EventActivityAction.COLLABORATOR_ASSIGNED,
            subjectType: EventActivitySubjectType.COLLABORATOR,
            subjectId: collaborator.id,
            subjectLabel: member.user?.fullName ?? member.user?.email ?? member.userId,
        });
    }
}
