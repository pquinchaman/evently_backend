import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import { InvitationGroupEntity } from './invitation-group.entity';
import { UserEntity } from './user.entity';
import { GuestAgeGroup } from '../enums/guest-age-group.enum';

@Entity('guests')
@Index('idx_guests_group_id', ['invitationGroupId'])
@Index('idx_guests_removed_at', ['removedAt'])
@Index('idx_guests_group_contact', ['invitationGroupId', 'isGroupContact'])
export class GuestEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'full_name', type: 'varchar', length: 150 })
    fullName: string;

    @Column({ name: 'age_group', type: 'enum', enum: GuestAgeGroup, default: GuestAgeGroup.ADULT })
    ageGroup: GuestAgeGroup;

    @Column({ name: 'is_group_contact', type: 'boolean', default: false })
    isGroupContact: boolean;

    @Column({ type: 'varchar', length: 255, nullable: true })
    email: string | null;

    @Column({ type: 'varchar', length: 20, nullable: true })
    phone: string | null;

    @Column({ name: 'is_attending', type: 'boolean', nullable: true, default: null })
    isAttending: boolean | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @DeleteDateColumn({ name: 'removed_at' })
    removedAt: Date | null;

    @Column({ name: 'created_by_id', type: 'uuid' })
    createdById: string;

    @Column({ name: 'removed_by_id', type: 'uuid', nullable: true })
    removedById: string | null;

    @Column({ name: 'invitation_group_id', type: 'uuid' })
    invitationGroupId: string;

    @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'created_by_id' })
    createdBy: UserEntity;

    @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', nullable: true })
    @JoinColumn({ name: 'removed_by_id' })
    removedBy: UserEntity | null;

    @ManyToOne(() => InvitationGroupEntity, (invitationGroup) => invitationGroup.guests, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'invitation_group_id' })
    invitationGroup: InvitationGroupEntity;
}
