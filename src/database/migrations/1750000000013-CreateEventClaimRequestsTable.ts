import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateEventClaimRequestsTable1750000000013 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: 'event_claim_requests',
                columns: [
                    {
                        name: 'id',
                        type: 'varchar',
                        length: '36',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                    },
                    {
                        name: 'verification_code_hash',
                        type: 'varchar',
                        length: '72',
                    },
                    {
                        name: 'expires_at',
                        type: 'datetime',
                    },
                    {
                        name: 'verified_at',
                        type: 'datetime',
                        isNullable: true,
                    },
                    {
                        name: 'created_at',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                    },
                    {
                        name: 'event_id',
                        type: 'varchar',
                        length: '36',
                    },
                    {
                        name: 'requested_by_id',
                        type: 'varchar',
                        length: '36',
                    },
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'event_claim_requests',
            new TableForeignKey({
                name: 'FK_EVENT_CLAIM_REQUESTS_EVENT_ID',
                columnNames: ['event_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'events',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'event_claim_requests',
            new TableForeignKey({
                name: 'FK_EVENT_CLAIM_REQUESTS_REQUESTED_BY_ID',
                columnNames: ['requested_by_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createIndex(
            'event_claim_requests',
            new TableIndex({
                name: 'IDX_EVENT_CLAIM_REQUESTS_EVENT_REQUESTER',
                columnNames: ['event_id', 'requested_by_id'],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('event_claim_requests');
    }
}
