import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { SwitchWorkspaceCommand } from './switch-workspace.command';
import { AuthSessionEntity } from '../../../domain/entities/auth-session.entity';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { TokenService } from '../../services/token.service';
import { RefreshTokenHasherService } from '../../services/refresh-token-hasher.service';
import { LoginResponseDto } from '../../http/responses/login.response.dto';

@Injectable()
@CommandHandler(SwitchWorkspaceCommand)
export class SwitchWorkspaceHandler implements ICommandHandler<SwitchWorkspaceCommand> {
    constructor(
        @InjectRepository(AuthSessionEntity)
        private readonly sessionRepository: Repository<AuthSessionEntity>,
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        private readonly tokenService: TokenService,
        private readonly refreshTokenHasher: RefreshTokenHasherService,
        private readonly dataSource: DataSource,
    ) {}

    async execute(command: SwitchWorkspaceCommand): Promise<LoginResponseDto> {
        const { actorId, actorEmail, actorFullName, currentSessionId, targetWorkspaceId } = command.payload;

        const workspace = await this.workspaceRepository.findOne({
            where: { id: targetWorkspaceId },
            select: { id: true, ownerId: true, type: true },
        });

        if (!workspace) {
            throw new NotFoundException('Workspace no encontrado');
        }

        if (workspace.ownerId !== actorId) {
            const member = await this.dataSource
                .getRepository(WorkspaceMemberEntity)
                .findOne({ where: { workspaceId: targetWorkspaceId, userId: actorId } });

            if (!member) {
                throw new ForbiddenException('No eres miembro activo de este workspace');
            }
        }

        const currentSession = await this.sessionRepository.findOne({
            where: { id: currentSessionId },
        });

        if (!currentSession || currentSession.revokedAt || currentSession.expiresAt < new Date()) {
            throw new UnauthorizedException('Sesión inválida o expirada');
        }

        return await this.dataSource.transaction(async (manager) => {
            const sessionRepo = manager.getRepository(AuthSessionEntity);

            const newSessionId = uuidv4();
            const newRefreshToken = this.tokenService.generateRefreshToken({
                sub: actorId,
                sessionId: newSessionId,
            });
            const newRefreshTokenHash = await this.refreshTokenHasher.hash(newRefreshToken);

            const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '30d';
            const expiresAt = this.calculateExpirationDate(expiresIn);

            const newSession = sessionRepo.create({
                id: newSessionId,
                userId: actorId,
                refreshTokenHash: newRefreshTokenHash,
                expiresAt,
                workspaceId: targetWorkspaceId,
            });
            await sessionRepo.save(newSession);

            await sessionRepo.update(
                { id: currentSessionId },
                { revokedAt: new Date(), replacedBySessionId: newSessionId },
            );

            const accessToken = this.tokenService.generateAccessToken({
                sub: actorId,
                email: actorEmail,
                fullName: actorFullName,
                workspaceId: targetWorkspaceId,
                sessionId: newSessionId,
            });

            const accessExpiresIn = process.env.JWT_ACCESS_EXPIRES_IN || '8h';
            const expiresInSeconds = this.parseExpirationToSeconds(accessExpiresIn);

            return {
                accessToken,
                refreshToken: newRefreshToken,
                expiresIn: expiresInSeconds,
                workspaceId: targetWorkspaceId,
                workspaceType: workspace.type,
            };
        });
    }

    private calculateExpirationDate(expiresIn: string): Date {
        const date = new Date();
        const match = expiresIn.match(/^(\d+)([dhm])$/);

        if (!match) {
            date.setDate(date.getDate() + 7);
            return date;
        }

        const value = parseInt(match[1], 10);
        const unit = match[2];

        switch (unit) {
            case 'd': date.setDate(date.getDate() + value); break;
            case 'h': date.setHours(date.getHours() + value); break;
            case 'm': date.setMinutes(date.getMinutes() + value); break;
        }

        return date;
    }

    private parseExpirationToSeconds(expiresIn: string): number {
        const match = expiresIn.match(/^(\d+)([dhms])$/);

        if (!match) return 900;

        const value = parseInt(match[1], 10);
        const unit = match[2];

        switch (unit) {
            case 'd': return value * 24 * 60 * 60;
            case 'h': return value * 60 * 60;
            case 'm': return value * 60;
            case 's': return value;
            default: return 900;
        }
    }
}
