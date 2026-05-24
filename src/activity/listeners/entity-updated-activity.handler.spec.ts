import { EntityManager } from 'typeorm';
import { EntityUpdatedActivityHandler } from './entity-updated-activity.handler';
import { EventActivityLogService } from '../services/event-activity-log.service';
import { EntityUpdatedEvent } from '../../shared/cqrs/activity/entity-updated.event';
import { UpdateEventActivityDeclaration } from '../../shared/cqrs/activity/update-event-activity-declaration';
import { EventActivityAction } from '../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../domain/enums/event-activity-subject-type.enum';

interface FakeEntity {
    id: string;
    title: string;
    capacity: number;
    internalNote: string;
}

/**
 * Helper que arma el evento con el cast a `object` que el listener espera.
 * En runtime el listener trabaja con la entidad real; el cast es sólo
 * para que el typer acepte la variance entre `keyof FakeEntity` y `keyof object`.
 */
function buildEvent(
    before: FakeEntity,
    after: FakeEntity,
    declaration: UpdateEventActivityDeclaration<FakeEntity>,
    manager?: EntityManager,
): EntityUpdatedEvent<object> {
    return new EntityUpdatedEvent(
        before,
        after,
        declaration,
        manager,
    ) as unknown as EntityUpdatedEvent<object>;
}

function buildDeclaration(
    overrides: Partial<UpdateEventActivityDeclaration<FakeEntity>> = {},
): UpdateEventActivityDeclaration<FakeEntity> {
    return {
        eventId: 'event-1',
        actorUserId: 'u-1',
        actorLabel: 'Patricio Quinchaman',
        action: EventActivityAction.EVENT_UPDATED,
        subjectType: EventActivitySubjectType.EVENT,
        subjectId: 'event-1',
        subjectLabel: 'Casamiento',
        trackableFields: ['title', 'capacity'],
        ...overrides,
    };
}

function buildEntity(overrides: Partial<FakeEntity> = {}): FakeEntity {
    return {
        id: 'event-1',
        title: 'Boda',
        capacity: 100,
        internalNote: 'no trackeable',
        ...overrides,
    };
}

function buildActivityLog(): jest.Mocked<EventActivityLogService> {
    return {
        log: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<EventActivityLogService>;
}

describe('EntityUpdatedActivityHandler', () => {
    it('escribe activity con changes cuando hay diferencias', async () => {
        const activityLog = buildActivityLog();
        const handler = new EntityUpdatedActivityHandler(activityLog);

        const before = buildEntity({ title: 'Boda', capacity: 100 });
        const after = buildEntity({ title: 'Casamiento', capacity: 150 });

        await handler.handle(buildEvent(before, after, buildDeclaration()));

        expect(activityLog.log).toHaveBeenCalledTimes(1);
        const [input] = activityLog.log.mock.calls[0];
        expect(input.action).toBe(EventActivityAction.EVENT_UPDATED);
        expect(input.changes).toEqual({
            title: { from: 'Boda', to: 'Casamiento' },
            capacity: { from: 100, to: 150 },
        });
    });

    it('no escribe nada cuando el diff resulta vacío', async () => {
        const activityLog = buildActivityLog();
        const handler = new EntityUpdatedActivityHandler(activityLog);

        const before = buildEntity();
        const after = buildEntity(); // mismos valores

        await handler.handle(buildEvent(before, after, buildDeclaration()));

        expect(activityLog.log).not.toHaveBeenCalled();
    });

    it('no escribe cuando sólo cambian campos no-trackeados', async () => {
        const activityLog = buildActivityLog();
        const handler = new EntityUpdatedActivityHandler(activityLog);

        const before = buildEntity({ internalNote: 'a' });
        const after = buildEntity({ internalNote: 'b' });

        await handler.handle(buildEvent(before, after, buildDeclaration()));

        expect(activityLog.log).not.toHaveBeenCalled();
    });

    it('pasa el EntityManager al EventActivityLogService', async () => {
        const activityLog = buildActivityLog();
        const handler = new EntityUpdatedActivityHandler(activityLog);
        const manager = {} as EntityManager;

        const before = buildEntity({ title: 'A' });
        const after = buildEntity({ title: 'B' });

        await handler.handle(buildEvent(before, after, buildDeclaration(), manager));

        const [, em] = activityLog.log.mock.calls[0];
        expect(em).toBe(manager);
    });

    it('captura errores del logger sin propagarlos', async () => {
        const activityLog = buildActivityLog();
        activityLog.log.mockRejectedValueOnce(new Error('DB down'));
        const handler = new EntityUpdatedActivityHandler(activityLog);

        const before = buildEntity({ title: 'A' });
        const after = buildEntity({ title: 'B' });

        await expect(
            handler.handle(buildEvent(before, after, buildDeclaration())),
        ).resolves.toBeUndefined();
    });
});
