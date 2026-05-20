import {
    MigrationInterface,
    QueryRunner,
    Table,
    TableForeignKey,
    TableIndex,
} from 'typeorm';

export class CreateGuestsTable1710000000005 implements MigrationInterface {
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
                        enum: ['adult', 'child'],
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
                        name: 'will_attend',
                        type: 'tinyint',
                        width: 1,
                        isNullable: true,
                        default: null,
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
                        name: 'invitation_group_id',
                        type: 'varchar',
                        length: '36',
                    },
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'guests',
            new TableForeignKey({
                columnNames: ['invitation_group_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'invitation_groups',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createIndex(
            'guests',
            new TableIndex({
                name: 'idx_guests_group_id',
                columnNames: ['invitation_group_id'],
            }),
        );

        await queryRunner.createIndex(
            'guests',
            new TableIndex({
                name: 'idx_guests_removed_at',
                columnNames: ['removed_at'],
            }),
        );

        await queryRunner.createIndex(
            'guests',
            new TableIndex({
                name: 'idx_guests_group_contact',
                columnNames: ['invitation_group_id', 'is_group_contact'],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('guests');
    }
}
