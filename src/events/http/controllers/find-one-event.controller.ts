import {
    Controller,
    Get,
    Param,
    UseGuards,
    NotFoundException,
} from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
    JwtAuthGuard,
    CurrentUser,
    AuthenticatedUser,
} from '../../../shared/security';
import { SuccessMessage, ResourceSerializer } from '../../../shared/http';
import { FindOneEventQuery } from '../../queries/find-one-event/find-one-event.query';
import { EventDetailResponseDto } from '../responses/event-detail.response.dto';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { EventRoleService } from '../../services/event-role.service';
import { EventCapabilitiesService } from '../../services/event-capabilities.service';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class FindOneEventController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly serializer: ResourceSerializer,
        private readonly eventAccessService: EventAccessService,
        private readonly eventRoleService: EventRoleService,
        private readonly eventCapabilitiesService: EventCapabilitiesService,
    ) {}

    @Get(':id')
    @SuccessMessage('Event retrieved successfully')
    async handle(
        @Param('id') id: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<EventDetailResponseDto> {
        const event = await this.queryBus.execute(
            new FindOneEventQuery({ where: { id } }),
        );

        if (!event) throw new NotFoundException(`Event ${id} not found`);

        await this.eventAccessService.authorize({ userId: user.userId, event, action: EventAction.VIEW, activeWorkspaceId: user.workspaceId });

        const [role, capabilities] = await Promise.all([
            this.eventRoleService.resolveViewerRole(user.userId, event),
            this.eventCapabilitiesService.compute(user.userId, event),
        ]);

        const dto = this.serializer.serialize(event, EventDetailResponseDto);
        dto.viewer = { role, capabilities };
        return dto;
    }
}
