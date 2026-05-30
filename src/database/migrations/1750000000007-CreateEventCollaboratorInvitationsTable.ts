import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex, TableUnique } from 'typeorm';

export class CreateEventCollaboratorInvitationsTable1750000000007 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: 'event_collaborator_invitations',
                columns: [
                    {
                        name: 'id',
                        type: 'varchar',
                        length: '36',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                    },
                    {
                        name: 'recipient_email',
                        type: 'varchar',
                        length: '255',
                    },
                    {
                        name: 'role',
                        type: 'enum',
                        enum: ['co_organizer', 'viewer', 'client'],
                    },
                    {
                        name: 'status',
                        type: 'enum',
                        enum: ['pending', 'accepted', 'rejected', 'expired'],
                        default: "'pending'",
                    },
                    {
                        name: 'accept_token',
                        type: 'varchar',
                        length: '64',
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
                        name: 'token_expires_at',
                        type: 'datetime',
                        isNullable: true,
                    },
                    {
                        name: 'invited_by_id',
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
                        name: 'UQ_EVENT_COLLABORATOR_INVITATIONS_EMAIL',
                        columnNames: ['event_id', 'recipient_email'],
                    }),
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'event_collaborator_invitations',
            new TableForeignKey({
                name: 'FK_EVENT_COLLABORATOR_INVITATIONS_EVENT_ID',
                columnNames: ['event_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'events',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'event_collaborator_invitations',
            new TableForeignKey({
                name: 'FK_EVENT_COLLABORATOR_INVITATIONS_INVITED_BY_ID',
                columnNames: ['invited_by_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createIndex(
            'event_collaborator_invitations',
            new TableIndex({
                name: 'IDX_EVENT_COLLABORATOR_INVITATIONS_EVENT_ID',
                columnNames: ['event_id'],
            }),
        );

        await queryRunner.createIndex(
            'event_collaborator_invitations',
            new TableIndex({
                name: 'IDX_EVENT_COLLABORATOR_INVITATIONS_TOKEN',
                columnNames: ['accept_token'],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('event_collaborator_invitations');
    }
}
