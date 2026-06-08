import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateGuestsTable1750000000010 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: 'guests',
                columns: [
                    {
                        name: 'id',
                        type: 'varchar',
                        length: '36',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                    },
                    {
                        name: 'full_name',
                        type: 'varchar',
                        length: '150',
                    },
                    {
                        name: 'age_group',
                        type: 'enum',
                        enum: ['child', 'teen', 'adult', 'senior'],
                        default: "'adult'",
                    },
                    {
                        name: 'is_group_contact',
                        type: 'boolean',
                        default: false,
                    },
                    {
                        name: 'email',
                        type: 'varchar',
                        length: '255',
                        isNullable: true,
                    },
                    {
                        name: 'phone',
                        type: 'varchar',
                        length: '20',
                        isNullable: true,
                    },
                    {
                        name: 'is_attending',
                        type: 'boolean',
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
                        name: 'removed_at',
                        type: 'timestamp',
                        isNullable: true,
                    },
                    {
                        name: 'created_by_id',
                        type: 'varchar',
                        length: '36',
                    },
                    {
                        name: 'removed_by_id',
                        type: 'varchar',
                        length: '36',
                        isNullable: true,
                    },
                    {
                        name: 'invitation_group_id',
                        type: 'varchar',
                        length: '36',
                    }
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'guests',
            new TableForeignKey({
                name: 'FK_GUESTS_INVITATION_GROUP_ID',
                columnNames: ['invitation_group_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'invitation_groups',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'guests',
            new TableForeignKey({
                name: 'FK_GUESTS_CREATED_BY_ID',
                columnNames: ['created_by_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'RESTRICT',
            }),
        );

        await queryRunner.createForeignKey(
            'guests',
            new TableForeignKey({
                name: 'FK_GUESTS_REMOVED_BY_ID',
                columnNames: ['removed_by_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'SET NULL',
            }),
        );

        await queryRunner.createIndex(
            'guests',
            new TableIndex({
                name: 'IDX_GUESTS_GROUP_ID',
                columnNames: ['invitation_group_id'],
            }),
        );

        await queryRunner.createIndex(
            'guests',
            new TableIndex({
                name: 'IDX_GUESTS_CREATED_BY_ID',
                columnNames: ['created_by_id'],
            }),
        );

        await queryRunner.createIndex(
            'guests',
            new TableIndex({
                name: 'IDX_GUESTS_REMOVED_BY_ID',
                columnNames: ['removed_by_id'],
            }),
        );

        await queryRunner.createIndex(
            'guests',
            new TableIndex({
                name: 'IDX_GUESTS_REMOVED_AT',
                columnNames: ['removed_at'],
            }),
        );

        await queryRunner.createIndex(
            'guests',
            new TableIndex({
                name: 'IDX_GUESTS_GROUP_CONTACT',
                columnNames: ['invitation_group_id', 'is_group_contact'],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('guests');
    }
}
