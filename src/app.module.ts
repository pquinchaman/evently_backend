import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { NotificationsModule } from './notifications/notifications.module';
import { AuthModule } from './auth/auth.module';
import { EventCollaboratorsModule } from './event-collaborators/event-collaborators.module';
import { EventOwnershipModule } from './event-ownership/event-ownership.module';
import { EventsModule } from './events/events.module';
import { InvitationsModule } from './invitations/invitations.module';
import { RsvpModule } from './rsvp/rsvp.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { PublicModule } from './public/public.module';
import { ActivityModule } from './activity/activity.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { WorkspaceMembersModule } from './workspace-members/workspace-members.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
        }),
        ThrottlerModule.forRoot([
            { name: 'public', ttl: 60_000, limit: 30 },
        ]),
        TypeOrmModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                type: 'mysql',
                host: configService.get('DB_HOST'),
                port: configService.get('DB_PORT'),
                username: configService.get('DB_USERNAME'),
                password: configService.get('DB_PASSWORD'),
                database: configService.get('DB_DATABASE'),
                entities: [__dirname + '/**/*.entity{.ts,.js}'],
                synchronize: false,
                logging: configService.get('NODE_ENV') === 'local',
                timezone: 'Z',
            }),
            inject: [ConfigService],
        }),
        NotificationsModule,
        AuthModule,
        EventsModule,
        InvitationsModule,
        RsvpModule,
        DashboardModule,
        PublicModule,
        ActivityModule,
        WorkspacesModule,
        WorkspaceMembersModule,
        EventCollaboratorsModule,
        EventOwnershipModule,
    ],
})
export class AppModule {}
