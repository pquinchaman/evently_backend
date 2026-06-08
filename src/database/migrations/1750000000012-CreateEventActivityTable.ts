import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateEventActivityTable1750000000012 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: 'event_activity',
                columns: [
                    {
                        name: 'id',
                        type: 'varchar',
                        length: '36',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                    },
                    {
                        name: 'event_id',
                        type: 'varchar',
                        length: '36',
                    },
                    {
                        name: 'actor_user_id',
                        type: 'varchar',
                        length: '36',
                        isNullable: true,
                    },
                    {
                        name: 'actor_label',
                        type: 'varchar',
                        length: '200',
                    },
                    {
                        name: 'action',
                        type: 'enum',
                        enum: [
                            'event_created',
                            'event_updated',
                            'event_published',
                            'event_cancelled',
                            'event_archived',
                            'invitation_group_created',
                            'invitation_group_updated',
                            'guest_added',
                            'guest_updated',
                            'guest_promoted_to_contact',
                            'guest_attendance_confirmed',
                            'guest_attendance_declined',
                            'rsvp_submitted',
                        ],
                    },
                    {
                        name: 'subject_type',
                        type: 'varchar',
                        length: '50',
                    },
                    {
                        name: 'subject_id',
                        type: 'varchar',
                        length: '36',
                        isNullable: true,
                    },
                    {
                        name: 'subject_label',
                        type: 'varchar',
                        length: '200',
                        isNullable: true,
                    },
                    {
                        name: 'changes',
                        type: 'json',
                        isNullable: true,
                    },
                    {
                        name: 'metadata',
                        type: 'json',
                        isNullable: true,
                    },
                    {
                        name: 'created_at',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                    },
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'event_activity',
            new TableForeignKey({
                name: 'FK_EVENT_ACTIVITY_EVENT_ID',
                columnNames: ['event_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'events',
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'event_activity',
            new TableForeignKey({
                name: 'FK_EVENT_ACTIVITY_ACTOR_USER_ID',
                columnNames: ['actor_user_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'users',
                onDelete: 'SET NULL',
            }),
        );

        await queryRunner.createIndex(
            'event_activity',
            new TableIndex({
                name: 'IDX_EVENT_ACTIVITY_EVENT_CREATED',
                columnNames: ['event_id', 'created_at'],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('event_activity');
    }
}
