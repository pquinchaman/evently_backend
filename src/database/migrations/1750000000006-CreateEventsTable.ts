import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateEventsTable1750000000006 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: 'events',
                columns: [
                    {
                        name: 'id',
                        type: 'varchar',
                        length: '36',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                    },
                    {
                        name: 'title',
                        type: 'varchar',
                        length: '200',
                    },
                    {
                        name: 'description',
                        type: 'text',
                        isNullable: true,
                    },
                    {
                        name: 'slug',
                        type: 'varchar',
                        length: '255',
                        isUnique: true,
                    },
                    {
                        name: 'type',
                        type: 'enum',
                        enum: ['wedding', 'birthday', 'baby_shower', 'anniversary', 'graduation', 'show', 'corporate', 'conference', 'workshop', 'other'],
                        default: "'wedding'",
                    },
                    {
                        name: 'status',
                        type: 'enum',
                        enum: ['draft', 'published', 'cancelled', 'archived'],
                        default: "'draft'",
                    },
                    {
                        name: 'starts_at',
                        type: 'datetime',
                    },
                    {
                        name: 'ends_at',
                        type: 'datetime',
                        isNullable: true,
                    },
                    {
                        name: 'time_zone',
                        type: 'varchar',
                        length: '100',
                    },
                    {
                        name: 'venue_name',
                        type: 'varchar',
                        length: '255',
                        isNullable: true,
                    },
                    {
                        name: 'venue_address',
                        type: 'text',
                        isNullable: true,
                    },
                    {
                        name: 'can_rsvp',
                        type: 'boolean',
                        default: true,
                    },
                    {
                        name: 'contact_email',
                        type: 'varchar',
                        length: '255',
                        isNullable: true,
                    },
                    {
                        name: 'created_at',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                    },
                    {
                        name: 'updated_at',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                        onUpdate: 'CURRENT_TIMESTAMP',
                    },
                    {
                        name: 'created_by_id',
                        type: 'varchar',
                        length: '36',
                    },
                    {
                        name: 'updated_by_id',
                        type: 'varchar',
                        length: '36',
                        isNullable: true,
                    },
                    {
                        name: 'workspace_id',
                        type: 'varchar',
                        length: '36',
                    },
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'events',
            new TableForeignKey({
                name: 'FK_EVENTS_WORKSPACE_ID',
                columnNames: ['workspace_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'workspaces',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'events',
            new TableForeignKey({
                name: 'FK_EVENTS_CREATED_BY_ID',
                columnNames: ['created_by_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'events',
            new TableForeignKey({
                name: 'FK_EVENTS_UPDATED_BY_ID',
                columnNames: ['updated_by_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'SET NULL',
            }),
        );

        await queryRunner.createIndex(
            'events',
            new TableIndex({
                name: 'IDX_EVENTS_WORKSPACE_ID',
                columnNames: ['workspace_id'],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('events');
    }
}
