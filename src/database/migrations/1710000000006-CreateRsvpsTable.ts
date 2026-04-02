import {
    MigrationInterface,
    QueryRunner,
    Table,
    TableForeignKey,
    TableIndex,
} from 'typeorm';

export class CreateRsvpsTable1710000000006 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: 'rsvps',
                columns: [
                    {
                        name: 'id',
                        type: 'varchar',
                        length: '36',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                    },
                    {
                        name: 'status',
                        type: 'enum',
                        enum: ['pending', 'confirmed', 'declined'],
                        default: "'pending'",
                    },
                    {
                        name: 'confirmed_guest_count',
                        type: 'int',
                        default: 0,
                    },
                    {
                        name: 'confirmed_open_companion_count',
                        type: 'int',
                        default: 0,
                    },
                    {
                        name: 'confirmed_at',
                        type: 'timestamp',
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
                        name: 'invitation_group_id',
                        type: 'varchar',
                        length: '36',
                        isUnique: true,
                    },
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'rsvps',
            new TableForeignKey({
                columnNames: ['invitation_group_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'invitation_groups',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createIndex(
            'rsvps',
            new TableIndex({
                name: 'idx_rsvps_status',
                columnNames: ['status'],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('rsvps');
    }
}
