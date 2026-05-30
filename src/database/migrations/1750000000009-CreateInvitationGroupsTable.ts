import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateInvitationGroupsTable1750000000009 implements MigrationInterface {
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
                        name: 'code',
                        type: 'varchar',
                        length: '32',
                        isUnique: true,
                    },
                    {
                        name: 'label',
                        type: 'varchar',
                        length: '150',
                        isNullable: true,
                    },
                    {
                        name: 'companion_limit',
                        type: 'int',
                        default: 0,
                    },
                    {
                        name: 'event_id',
                        type: 'varchar',
                        length: '36',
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
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'invitation_groups',
            new TableForeignKey({
                name: 'FK_INVITATION_GROUPS_EVENT_ID',
                columnNames: ['event_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'events',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createIndex(
            'invitation_groups',
            new TableIndex({
                name: 'IDX_INVITATION_GROUPS_EVENT_ID',
                columnNames: ['event_id'],
            }),
        );

        await queryRunner.createIndex(
            'invitation_groups',
            new TableIndex({
                name: 'IDX_INVITATION_GROUPS_ARCHIVED_AT',
                columnNames: ['archived_at'],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('invitation_groups');
    }
}
