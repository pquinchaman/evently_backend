import {
    MigrationInterface,
    QueryRunner,
    Table,
    TableForeignKey,
    TableIndex,
} from 'typeorm';

export class CreateInvitationGroupsTable1710000000004 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: 'invitation_groups',
                columns: [
                    {
                        name: 'id',
                        type: 'varchar',
                        length: '36',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                    },
                    {
                        name: 'invitation_code',
                        type: 'varchar',
                        length: '32',
                        isUnique: true,
                    },
                    {
                        name: 'invitation_label',
                        type: 'varchar',
                        length: '150',
                        isNullable: true,
                    },
                    {
                        name: 'contact_email',
                        type: 'varchar',
                        length: '255',
                        isNullable: true,
                    },
                    {
                        name: 'contact_phone',
                        type: 'varchar',
                        length: '20',
                        isNullable: true,
                    },
                    {
                        name: 'open_companion_capacity',
                        type: 'int',
                        default: 0,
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
                        name: 'archived_at',
                        type: 'timestamp',
                        isNullable: true,
                    },
                    {
                        name: 'event_id',
                        type: 'varchar',
                        length: '36',
                    }
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'invitation_groups',
            new TableForeignKey({
                columnNames: ['event_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'events',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createIndex(
            'invitation_groups',
            new TableIndex({
                name: 'idx_invitation_groups_event_id',
                columnNames: ['event_id'],
            }),
        );

        await queryRunner.createIndex(
            'invitation_groups',
            new TableIndex({
                name: 'idx_invitation_groups_archived_at',
                columnNames: ['archived_at'],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('invitation_groups');
    }
}
