import { IsEnum } from 'class-validator';
import { Transform } from 'class-transformer';
import { RemoveWorkspaceMemberStrategy } from '../../../domain/enums/remove-workspace-member-strategy.enum';

export class RemoveWorkspaceMemberRequestDto {
    @Transform(({ value }) => value ?? RemoveWorkspaceMemberStrategy.KEEP_AS_IS)
    @IsEnum(RemoveWorkspaceMemberStrategy)
    strategy: RemoveWorkspaceMemberStrategy;
}
