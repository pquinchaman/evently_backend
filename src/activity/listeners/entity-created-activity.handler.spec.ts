import { EntityManager } from 'typeorm';
import { EntityCreatedActivityHandler } from './entity-created-activity.handler';
import { EventActivityLogService } from '../services/event-activity-log.service';
import { EntityCreatedEvent } from '../../shared/cqrs/activity/entity-created.event';
import { CreateEventActivityDeclaration } from '../../shared/cqrs/activity/create-event-activity-declaration';
import { EventActivityAction } from '../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../domain/enums/event-activity-subject-type.enum';

interface FakeEntity {
    id: string;
    title: string;
}

function buildDeclaration(
    overrides: Partial<CreateEventActivityDeclaration> = {},
): CreateEventActivityDeclaration {
    return {
        eventId: 'event-1',
        actorUserId: 'u-1',
        actorLabel: 'Patricio Quinchaman',
        action: EventActivityAction.EVENT_CREATED,
        subjectType: EventActivitySubjectType.EVENT,
        subjectId: 'event-1',
        subjectLabel: 'Casamiento',
        snapshot: { capacity: 100 },
        ...overrides,
    };
}

function buildActivityLog(): jest.Mocked<EventActivityLogService> {
    return {
        log: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<EventActivityLogService>;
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
        expect(input.action).toBe(EventActivityAction.EVENT_CREATED);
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

    it('pasa el EntityManager al EventActivityLogService', async () => {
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
