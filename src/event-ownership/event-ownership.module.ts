import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventClaimRequestEntity } from '../domain/entities/event-claim-request.entity';
import { EventCollaboratorEntity } from '../domain/entities/event-collaborator.entity';
import { EventEntity } from '../domain/entities/event.entity';
import { UserEntity } from '../domain/entities/user.entity';
import { WorkspaceEntity } from '../domain/entities/workspace.entity';

// Commands
import { TransferEventOwnershipHandler } from './commands/transfer-event-ownership/transfer-event-ownership.handler';
import { RequestEventClaimHandler } from './commands/request-event-claim/request-event-claim.handler';
import { VerifyEventClaimHandler } from './commands/verify-event-claim/verify-event-claim.handler';

// Listeners
import { OwnershipTransferredNotificationListener } from './listeners/ownership-transferred-notification.listener';
import { OwnershipTransferredCollaboratorCleanupListener } from './listeners/ownership-transferred-collaborator-cleanup.listener';
import { EventClaimCodeRequestedNotificationListener } from './listeners/event-claim-code-requested-notification.listener';
import { EventClaimedCollaboratorCleanupListener } from './listeners/event-claimed-collaborator-cleanup.listener';
import { EventClaimedPreviousOwnerNotificationListener } from './listeners/event-claimed-previous-owner-notification.listener';

// Controllers
import { TransferEventOwnershipController } from './http/controllers/transfer-event-ownership.controller';
import { EventClaimController } from './http/controllers/event-claim.controller';

// Shared
import { EventAccessService } from '../shared/security/services/event-access.service';

const CommandHandlers = [
    TransferEventOwnershipHandler,
    RequestEventClaimHandler,
    VerifyEventClaimHandler,
];
const Listeners = [
    OwnershipTransferredNotificationListener,
    OwnershipTransferredCollaboratorCleanupListener,
    EventClaimCodeRequestedNotificationListener,
    EventClaimedCollaboratorCleanupListener,
    EventClaimedPreviousOwnerNotificationListener,
];
const HttpControllers = [
    TransferEventOwnershipController,
    EventClaimController,
];

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([
            EventClaimRequestEntity,
            EventCollaboratorEntity,
            EventEntity,
            UserEntity,
            WorkspaceEntity,
        ]),
    ],
    controllers: HttpControllers,
    providers: [...CommandHandlers, ...Listeners, EventAccessService],
})
export class EventOwnershipModule {}
