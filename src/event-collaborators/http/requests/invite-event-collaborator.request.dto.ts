import { IsEmail, IsEnum, IsNotEmpty } from 'class-validator';
import { EventCollaboratorRole } from '../../../domain/enums/event-collaborator-role.enum';

export class InviteEventCollaboratorRequestDto {
    @IsEmail()
    @IsNotEmpty()
    recipientEmail: string;

    @IsEnum(EventCollaboratorRole)
    role: EventCollaboratorRole;
}
