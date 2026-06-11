import { Expose } from 'class-transformer';

export class BulkOperationResultDto {
    @Expose()
    processed: number;

    @Expose()
    skipped: number;
}
