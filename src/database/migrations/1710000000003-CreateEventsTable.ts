import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateEventsTable1710000000002 implements MigrationInterface {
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
                        name: 'event_type',
                        type: 'enum',
                        enum: ['wedding', 'birthday', 'corporate', 'graduation', 'baby_shower', 'anniversary'],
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
                        name: 'location_name',
                        type: 'varchar',
                        length: '255',
                        isNullable: true,
                    },
                    {
                        name: 'location_address',
                        type: 'text',
                        isNullable: true,
                    },
                    {
                        name: 'rsvp_enabled',
                        type: 'boolean',
                        default: true,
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
                        name: 'owner_id',
                        type: 'varchar',
                        length: '36',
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
                ],
            }),
            true,
        );

        // Foreign Key hacia users (owner)
        await queryRunner.createForeignKey(
            'events',
            new TableForeignKey({
                columnNames: ['owner_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'CASCADE',
            }),
        );

        // Foreign Key hacia users (createdBy)
        await queryRunner.createForeignKey(
            'events',
            new TableForeignKey({
                columnNames: ['created_by_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'CASCADE',
            }),
        );

        // Foreign Key hacia users (updatedBy)
        await queryRunner.createForeignKey(
            'events',
            new TableForeignKey({
                columnNames: ['updated_by_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'CASCADE',
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('events');
    }
}
