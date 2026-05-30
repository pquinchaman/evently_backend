import {
    Entity,
    PrimaryColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';

@Entity('auth_sessions')
export class AuthSessionEntity {
    @PrimaryColumn({ type: 'varchar', length: 36 })
    id: string;

    @Column({ name: 'refresh_token_hash', type: 'varchar', length: 255 })
    refreshTokenHash: string;

    @Column({ name: 'expires_at', type: 'timestamp' })
    expiresAt: Date;

    @Column({ name: 'revoked_at', type: 'timestamp', nullable: true })
    revokedAt: Date | null;

    @Column({ name: 'last_used_at', type: 'timestamp', nullable: true })
    lastUsedAt: Date | null;

    @Column({ name: 'user_agent', type: 'varchar', length: 500, nullable: true })
    userAgent: string | null;

    @Column({ name: 'ip_address', type: 'varchar', length: 45, nullable: true })
    ipAddress: string | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @Column({ name: 'replaced_by_session_id', type: 'varchar', length: 36, nullable: true })
    replacedBySessionId: string | null;

    @Column({ name: 'workspace_id', type: 'varchar', length: 36, nullable: true })
    workspaceId: string | null;

    @Column({ name: 'user_id', type: 'varchar', length: 36 })
    userId: string;

    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: UserEntity;
}
