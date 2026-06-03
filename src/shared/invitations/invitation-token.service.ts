import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { EventCollaboratorInvitationStatus } from '../../domain/enums/event-collaborator-invitation-status.enum';

interface TokenizedInvitation {
    status: string;
    tokenExpiresAt: Date | null;
}

@Injectable()
export class InvitationTokenService {
    generate(expiresInDays = 7): { token: string; expiresAt: Date } {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + expiresInDays);
        return { token: randomBytes(32).toString('hex'), expiresAt };
    }

    assertValid(invitation: TokenizedInvitation): void {
        if (invitation.status !== EventCollaboratorInvitationStatus.PENDING) {
            throw new UnprocessableEntityException({
                code: 'INVITATION_NOT_PENDING',
                message: 'Esta invitación ya fue procesada o expiró.',
            });
        }

        if (invitation.tokenExpiresAt && invitation.tokenExpiresAt < new Date()) {
            throw new UnprocessableEntityException({
                code: 'INVITATION_EXPIRED',
                message: 'El token de invitación ha expirado.',
            });
        }
    }
}
