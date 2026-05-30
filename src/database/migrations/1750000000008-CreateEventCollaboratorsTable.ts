import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex, TableUnique } from 'typeorm';

export class CreateEventCollaboratorsTable1750000000008 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: 'event_collaborators',
                columns: [
                    {
                        name: 'id',
                        type: 'varchar',
                        length: '36',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                    },
                    {
                        name: 'role',
                        type: 'enum',
                        enum: ['co_organizer', 'viewer', 'client'],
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
                        name: 'deleted_at',
                        type: 'timestamp',
                        isNullable: true,
                    },
                    {
                        name: 'invitation_id',
                        type: 'varchar',
                        length: '36',
                        isNullable: true,
                    },
                    {
                        name: 'user_id',
                        type: 'varchar',
                        length: '36',
                    },
                    {
                        name: 'event_id',
                        type: 'varchar',
                        length: '36',
                    },
                ],
                uniques: [
                    new TableUnique({
                        name: 'UQ_EVENT_COLLABORATORS_USER',
                        columnNames: ['event_id', 'user_id'],
                    }),
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'event_collaborators',
            new TableForeignKey({
                name: 'FK_EVENT_COLLABORATORS_EVENT_ID',
                columnNames: ['event_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'events',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'event_collaborators',
            new TableForeignKey({
                name: 'FK_EVENT_COLLABORATORS_USER_ID',
                columnNames: ['user_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'event_collaborators',
            new TableForeignKey({
                name: 'FK_EVENT_COLLABORATORS_INVITATION_ID',
                columnNames: ['invitation_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'event_collaborator_invitations',
                onDelete: 'SET NULL',
            }),
        );

        await queryRunner.createIndex(
            'event_collaborators',
            new TableIndex({
                name: 'IDX_EVENT_COLLABORATORS_EVENT_ID',
                columnNames: ['event_id'],
            }),
        );

        await queryRunner.createIndex(
            'event_collaborators',
            new TableIndex({
                name: 'IDX_EVENT_COLLABORATORS_USER_ID',
                columnNames: ['user_id'],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('event_collaborators');
    }
}
