import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex, TableUnique } from 'typeorm';

export class CreateWorkspaceMembersTable1750000000005 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: 'workspace_members',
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
                        enum: ['owner', 'admin', 'organizer', 'viewer', 'client'],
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
                        name: 'workspace_id',
                        type: 'varchar',
                        length: '36',
                    },
                ],
                uniques: [
                    new TableUnique({
                        name: 'UQ_WORKSPACE_MEMBERS_USER',
                        columnNames: ['workspace_id', 'user_id'],
                    }),
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'workspace_members',
            new TableForeignKey({
                name: 'FK_WORKSPACE_MEMBERS_WORKSPACE_ID',
                columnNames: ['workspace_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'workspaces',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'workspace_members',
            new TableForeignKey({
                name: 'FK_WORKSPACE_MEMBERS_USER_ID',
                columnNames: ['user_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'workspace_members',
            new TableForeignKey({
                name: 'FK_WORKSPACE_MEMBERS_INVITATION_ID',
                columnNames: ['invitation_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'workspace_member_invitations',
                onDelete: 'SET NULL',
            }),
        );

        await queryRunner.createIndex(
            'workspace_members',
            new TableIndex({
                name: 'IDX_WORKSPACE_MEMBERS_WORKSPACE_ID',
                columnNames: ['workspace_id'],
            }),
        );

        await queryRunner.createIndex(
            'workspace_members',
            new TableIndex({
                name: 'IDX_WORKSPACE_MEMBERS_USER_ID',
                columnNames: ['user_id'],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('workspace_members');
    }
}
