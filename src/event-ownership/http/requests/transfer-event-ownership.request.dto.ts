import { IsNotEmpty, IsUUID } from 'class-validator';

export class TransferEventOwnershipRequestDto {
    @IsUUID()
    @IsNotEmpty()
    newOwnerId: string;
}
