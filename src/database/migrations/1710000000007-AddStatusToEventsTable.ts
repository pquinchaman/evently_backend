import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddStatusToEventsTable1710000000007 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn(
            'events',
            new TableColumn({
                name: 'status',
                type: 'enum',
                enum: ['draft', 'published', 'cancelled', 'archived'],
                default: "'draft'",
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn('events', 'status');
    }
}
