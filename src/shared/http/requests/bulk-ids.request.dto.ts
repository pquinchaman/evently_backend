import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsUUID } from 'class-validator';

export class BulkIdsDto {
    @IsArray()
    @ArrayNotEmpty()
    @ArrayMaxSize(50)
    @IsUUID('4', { each: true })
    ids: string[];
}
