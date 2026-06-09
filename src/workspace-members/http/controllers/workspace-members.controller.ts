import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    Patch,
    UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { plainToInstance } from 'class-transformer';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { FindWorkspaceMembersQuery } from '../../queries/find-workspace-members/find-workspace-members.query';
import { WorkspaceMemberListItem } from '../../queries/find-workspace-members/find-workspace-members.result';
import { UpdateWorkspaceMemberRoleCommand } from '../../commands/update-workspace-member-role/update-workspace-member-role.command';
import { RemoveWorkspaceMemberCommand } from '../../commands/remove-workspace-member/remove-workspace-member.command';
import { CancelWorkspaceMemberInvitationCommand } from '../../commands/cancel-workspace-member-invitation/cancel-workspace-member-invitation.command';
import { UpdateWorkspaceMemberRoleRequestDto } from '../requests/update-workspace-member-role.request.dto';
import { RemoveWorkspaceMemberRequestDto } from '../requests/remove-workspace-member.request.dto';
import { WorkspaceMemberListItemResponseDto } from '../responses/workspace-member-list-item.response.dto';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspaceMembersController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly queryBus: QueryBus,
    ) {}

    @Get(':id/members')
    async list(
        @Param('id') workspaceId: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<WorkspaceMemberListItemResponseDto[]> {
        const members = await this.queryBus.execute<FindWorkspaceMembersQuery, WorkspaceMemberListItem[]>(
            new FindWorkspaceMembersQuery(workspaceId, user.userId),
        );
        return plainToInstance(WorkspaceMemberListItemResponseDto, members, {
            excludeExtraneousValues: true,
        });
    }

    @Patch(':id/members/:memberId')
    @HttpCode(HttpStatus.NO_CONTENT)
    async updateRole(
        @Param('id') workspaceId: string,
        @Param('memberId') memberId: string,
        @Body() body: UpdateWorkspaceMemberRoleRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new UpdateWorkspaceMemberRoleCommand({
                workspaceId,
                memberId,
                actorId: user.userId,
                role: body.role,
            }),
        );
    }

    @Delete(':id/members/:memberId')
    @HttpCode(HttpStatus.NO_CONTENT)
    async remove(
        @Param('id') workspaceId: string,
        @Param('memberId') memberId: string,
        @Body() body: RemoveWorkspaceMemberRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new RemoveWorkspaceMemberCommand({
                workspaceId,
                memberId,
                actorId: user.userId,
                strategy: body.strategy,
            }),
        );
    }

    @Delete(':id/invitations/:invitationId')
    @HttpCode(HttpStatus.NO_CONTENT)
    async cancelInvitation(
        @Param('id') workspaceId: string,
        @Param('invitationId') invitationId: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new CancelWorkspaceMemberInvitationCommand({
                workspaceId,
                invitationId,
                actorId: user.userId,
            }),
        );
    }
}
