import { ConflictException, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { RegisterUserCommand } from './register-user.command';
import { UserEntity } from '../../../domain/entities/user.entity';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { WorkspaceType } from '../../../domain/enums/workspace-type.enum';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { PasswordHasherService } from '../../services/password-hasher.service';
import { RegisterUserResult } from './register-user.result';

@Injectable()
@CommandHandler(RegisterUserCommand)
export class RegisterUserHandler implements ICommandHandler<RegisterUserCommand> {
    constructor(
        private readonly dataSource: DataSource,
        private readonly passwordHasher: PasswordHasherService,
    ) {}

    async execute(command: RegisterUserCommand): Promise<RegisterUserResult> {
        const { firstName, lastName, email, password } = command.payload;

        const normalizedEmail = email.toLowerCase().trim();

        const existing = await this.dataSource
            .getRepository(UserEntity)
            .findOne({ where: { email: normalizedEmail }, select: { id: true } });

        if (existing) {
            throw new ConflictException('El email ya está registrado');
        }

        const passwordHash = await this.passwordHasher.hash(password);
        const fullName = `${firstName} ${lastName}`;
        const workspaceSlug = this.buildSlug(fullName);

        let userId: string;

        await this.dataSource.transaction(async (em) => {
            const user = em.create(UserEntity, {
                firstName,
                lastName,
                fullName,
                email: normalizedEmail,
                passwordHash,
            });
            await em.save(UserEntity, user);
            userId = user.id;

            const workspace = em.create(WorkspaceEntity, {
                name: fullName,
                slug: workspaceSlug,
                type: WorkspaceType.PERSONAL,
                ownerId: user.id,
            });
            await em.save(WorkspaceEntity, workspace);

            const member = em.create(WorkspaceMemberEntity, {
                workspaceId: workspace.id,
                userId: user.id,
                role: WorkspaceMemberRole.OWNER,
            });
            await em.save(WorkspaceMemberEntity, member);
        });

        return {
            userId: userId!,
            email: normalizedEmail,
            canLoginNow: true,
            nextStep: 'LOGIN',
        };
    }

    private buildSlug(fullName: string): string {
        const base = fullName
            .toLowerCase()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');

        const suffix = Math.random().toString(36).slice(2, 6);
        return `${base}-${suffix}`;
    }
}
