import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex, TableUnique } from 'typeorm';

export class CreateWorkspaceInvitationsTable1750000000004 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: 'workspace_invitations',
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
                        enum: ['owner', 'admin', 'organizer', 'viewer', 'client'],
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
                        name: 'workspace_id',
                        type: 'varchar',
                        length: '36',
                    },
                ],
                uniques: [
                    new TableUnique({
                        name: 'UQ_WORKSPACE_INVITATIONS_EMAIL',
                        columnNames: ['workspace_id', 'recipient_email'],
                    }),
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'workspace_invitations',
            new TableForeignKey({
                columnNames: ['workspace_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'workspaces',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'workspace_invitations',
            new TableForeignKey({
                columnNames: ['invited_by_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createIndex(
            'workspace_invitations',
            new TableIndex({
                name: 'IDX_WORKSPACE_INVITATIONS_WORKSPACE_ID',
                columnNames: ['workspace_id'],
            }),
        );

        await queryRunner.createIndex(
            'workspace_invitations',
            new TableIndex({
                name: 'IDX_WORKSPACE_INVITATIONS_TOKEN',
                columnNames: ['accept_token'],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('workspace_invitations');
    }
}
