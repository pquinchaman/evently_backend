import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    OneToMany,
    JoinColumn
} from 'typeorm';
import { UserEntity } from './user.entity';
import { InvitationGroupEntity } from './invitation-group.entity';
import { EventType } from '../enums/event-type.enum';
import { EventStatus } from '../enums/event-status.enum';

@Entity('events')
export class EventEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 200 })
    title: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ type: 'varchar', length: 255, unique: true })
    slug: string;

    @Column({
        name: 'event_type',
        type: 'enum',
        enum: EventType,
        default: EventType.WEDDING
    })
    eventType: EventType;

    @Column({
        name: 'status',
        type: 'enum',
        enum: EventStatus,
        default: EventStatus.DRAFT
    })
    status: EventStatus;

    @Column({ name: 'starts_at', type: 'datetime' })
    startsAt: Date;

    @Column({ name: 'ends_at', type: 'datetime', nullable: true })
    endsAt: Date | null;

    @Column({ name: 'time_zone', type: 'varchar', length: 100 })
    timeZone: string;

    @Column({ name: 'location_name', type: 'varchar', length: 255, nullable: true })
    locationName: string;

    @Column({ name: 'location_address', type: 'text', nullable: true })
    locationAddress: string;

    @Column({ name: 'rsvp_enabled', type: 'boolean', default: true })
    rsvpEnabled: boolean;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @Column({ name: 'owner_id', type: 'uuid' })
    ownerId: string;

    @Column({ name: 'created_by_id', type: 'uuid' })
    createdById: string;

    @Column({ name: 'updated_by_id', type: 'uuid', nullable: true })
    updatedById: string;

    @ManyToOne(() => UserEntity, (user) => user.events, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'owner_id' })
    owner: UserEntity;

    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'created_by_id' })
    createdBy: UserEntity;

    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'updated_by_id' })
    updatedBy: UserEntity;

    @OneToMany(() => InvitationGroupEntity, (invitationGroup) => invitationGroup.event)
    invitationGroups: InvitationGroupEntity[];
}
