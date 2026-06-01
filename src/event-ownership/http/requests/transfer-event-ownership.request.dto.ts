import { IsEmail, IsNotEmpty } from 'class-validator';

export class TransferEventOwnershipRequestDto {
    @IsEmail()
    @IsNotEmpty()
    recipientEmail: string;
}
