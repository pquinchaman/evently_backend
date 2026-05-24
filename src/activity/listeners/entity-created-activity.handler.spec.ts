import { EntityManager } from 'typeorm';
import { EntityCreatedActivityHandler } from './entity-created-activity.handler';
import { ActivityLogService } from '../services/activity-log.service';
import { EntityCreatedEvent } from '../../shared/cqrs/activity/entity-created.event';
import { CreateActivityDeclaration } from '../../shared/cqrs/activity/create-activity-declaration';
import { ActivityAction } from '../../domain/enums/activity-action.enum';
import { ActivitySubjectType } from '../../domain/enums/activity-subject-type.enum';

interface FakeEntity {
    id: string;
    title: string;
}

function buildDeclaration(
    overrides: Partial<CreateActivityDeclaration> = {},
): CreateActivityDeclaration {
    return {
        eventId: 'event-1',
        actorUserId: 'u-1',
        actorLabel: 'Patricio Quinchaman',
        action: ActivityAction.EVENT_CREATED,
        subjectType: ActivitySubjectType.EVENT,
        subjectId: 'event-1',
        subjectLabel: 'Casamiento',
        snapshot: { capacity: 100 },
        ...overrides,
    };
}

function buildActivityLog(): jest.Mocked<ActivityLogService> {
    return {
        log: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<ActivityLogService>;
}

describe('EntityCreatedActivityHandler', () => {
    it('escribe activity con changes=null y snapshot en metadata', async () => {
        const activityLog = buildActivityLog();
        const handler = new EntityCreatedActivityHandler(activityLog);
        const created: FakeEntity = { id: 'event-1', title: 'Casamiento' };

        await handler.handle(
            new EntityCreatedEvent(created, buildDeclaration()),
        );

        expect(activityLog.log).toHaveBeenCalledTimes(1);
        const [input] = activityLog.log.mock.calls[0];
        expect(input.action).toBe(ActivityAction.EVENT_CREATED);
        expect(input.changes).toBeNull();
        expect(input.metadata).toEqual({ capacity: 100 });
    });

    it('persiste metadata como null si el declaration no tiene snapshot', async () => {
        const activityLog = buildActivityLog();
        const handler = new EntityCreatedActivityHandler(activityLog);
        const created: FakeEntity = { id: 'event-1', title: 'Casamiento' };

        await handler.handle(
            new EntityCreatedEvent(
                created,
                buildDeclaration({ snapshot: undefined }),
            ),
        );

        const [input] = activityLog.log.mock.calls[0];
        expect(input.metadata).toBeNull();
    });

    it('pasa el EntityManager al ActivityLogService', async () => {
        const activityLog = buildActivityLog();
        const handler = new EntityCreatedActivityHandler(activityLog);
        const manager = {} as EntityManager;
        const created: FakeEntity = { id: 'event-1', title: 'Casamiento' };

        await handler.handle(
            new EntityCreatedEvent(created, buildDeclaration(), manager),
        );

        const [, em] = activityLog.log.mock.calls[0];
        expect(em).toBe(manager);
    });

    it('captura errores del logger sin propagarlos', async () => {
        const activityLog = buildActivityLog();
        activityLog.log.mockRejectedValueOnce(new Error('DB down'));
        const handler = new EntityCreatedActivityHandler(activityLog);
        const created: FakeEntity = { id: 'event-1', title: 'Casamiento' };

        await expect(
            handler.handle(
                new EntityCreatedEvent(created, buildDeclaration()),
            ),
        ).resolves.toBeUndefined();
    });
});
