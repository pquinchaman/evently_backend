import { EventBus } from '@nestjs/cqrs';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import {
    UpdateEntityCommandLike,
    UpdateEntityHandler,
} from './update-entity.handler';
import { UpdateEventActivityDeclaration } from '../../activity/update-event-activity-declaration';
import { EntityUpdatedEvent } from '../../activity/entity-updated.event';
import { EventActivityAction } from '../../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../../domain/enums/event-activity-subject-type.enum';

/**
 * Entidad ficticia para ejercitar el handler base sin depender de TypeORM real.
 */
interface FakeEntity {
    id: string;
    title: string;
    capacity: number;
    internalNote: string;
}

interface FakePayload {
    id: string;
    title?: string;
    capacity?: number;
    actorUserId: string;
    actorLabel: string;
}

class FakeUpdateCommand implements UpdateEntityCommandLike<FakePayload> {
    constructor(
        public readonly payload: FakePayload,
        public readonly entityManager?: EntityManager,
    ) {}
}

/** Subclase sin override del hook — no debería publicar nada. */
class SilentHandler extends UpdateEntityHandler<
    FakeEntity,
    FakePayload,
    FakeUpdateCommand
> {
    protected async findEntity(payload: FakePayload): Promise<FakeEntity> {
        return existingEntity({ id: payload.id });
    }

    protected async mapToEntityData(
        _existing: FakeEntity,
        payload: FakePayload,
    ): Promise<DeepPartial<FakeEntity>> {
        const data: DeepPartial<FakeEntity> = {};
        if (payload.title !== undefined) data.title = payload.title;
        if (payload.capacity !== undefined) data.capacity = payload.capacity;
        return data;
    }
}

/** Subclase con override del hook — sí debe publicar. */
class LoggingHandler extends UpdateEntityHandler<
    FakeEntity,
    FakePayload,
    FakeUpdateCommand
> {
    protected async findEntity(payload: FakePayload): Promise<FakeEntity> {
        return existingEntity({ id: payload.id });
    }

    protected async mapToEntityData(
        _existing: FakeEntity,
        payload: FakePayload,
    ): Promise<DeepPartial<FakeEntity>> {
        const data: DeepPartial<FakeEntity> = {};
        if (payload.title !== undefined) data.title = payload.title;
        if (payload.capacity !== undefined) data.capacity = payload.capacity;
        return data;
    }

    protected declareActivity(
        _before: FakeEntity,
        after: FakeEntity,
        payload: FakePayload,
        _context: Record<string, never>,
    ): UpdateEventActivityDeclaration<FakeEntity> {
        return {
            eventId: after.id,
            actorUserId: payload.actorUserId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.EVENT_UPDATED,
            subjectType: EventActivitySubjectType.EVENT,
            subjectId: after.id,
            subjectLabel: after.title,
            trackableFields: ['title', 'capacity'],
        };
    }
}

function existingEntity(overrides: Partial<FakeEntity> = {}): FakeEntity {
    return {
        id: 'event-1',
        title: 'Boda',
        capacity: 100,
        internalNote: 'no trackeable',
        ...overrides,
    };
}

function buildRepository(): Repository<FakeEntity> {
    return {
        save: jest.fn(async (entity: FakeEntity) => entity),
    } as unknown as Repository<FakeEntity>;
}

function buildEventBus(): EventBus {
    return {
        publish: jest.fn(),
    } as unknown as EventBus;
}

describe('UpdateEntityHandler', () => {
    describe('sin override de declareActivity', () => {
        it('no publica ningún evento aunque haya cambios', async () => {
            const repo = buildRepository();
            const bus = buildEventBus();
            const handler = new SilentHandler(repo, bus);

            await handler.execute(
                new FakeUpdateCommand({
                    id: 'event-1',
                    title: 'Casamiento',
                    actorUserId: 'u-1',
                    actorLabel: 'Patricio',
                }),
            );

            expect(repo.save).toHaveBeenCalledTimes(1);
            expect(bus.publish).not.toHaveBeenCalled();
        });

        it('funciona sin EventBus inyectado (backward-compatible)', async () => {
            const repo = buildRepository();
            const handler = new SilentHandler(repo);

            const result = await handler.execute(
                new FakeUpdateCommand({
                    id: 'event-1',
                    title: 'Casamiento',
                    actorUserId: 'u-1',
                    actorLabel: 'Patricio',
                }),
            );

            expect(result.title).toBe('Casamiento');
        });
    });

    describe('con override de declareActivity', () => {
        it('publica EntityUpdatedEvent con before/after/declaration', async () => {
            const repo = buildRepository();
            const bus = buildEventBus();
            const handler = new LoggingHandler(repo, bus);

            await handler.execute(
                new FakeUpdateCommand({
                    id: 'event-1',
                    title: 'Casamiento',
                    actorUserId: 'u-1',
                    actorLabel: 'Patricio',
                }),
            );

            expect(bus.publish).toHaveBeenCalledTimes(1);
            const event = (bus.publish as jest.Mock).mock.calls[0][0];
            expect(event).toBeInstanceOf(EntityUpdatedEvent);
            expect(event.before.title).toBe('Boda');
            expect(event.after.title).toBe('Casamiento');
            expect(event.declaration.action).toBe(EventActivityAction.EVENT_UPDATED);
            expect(event.declaration.subjectType).toBe(EventActivitySubjectType.EVENT);
            expect(event.declaration.trackableFields).toEqual(['title', 'capacity']);
        });

        it('snapshot before es inmutable después del save', async () => {
            const repo = buildRepository();
            const bus = buildEventBus();
            const handler = new LoggingHandler(repo, bus);

            await handler.execute(
                new FakeUpdateCommand({
                    id: 'event-1',
                    title: 'Casamiento',
                    actorUserId: 'u-1',
                    actorLabel: 'Patricio',
                }),
            );

            const event = (bus.publish as jest.Mock).mock.calls[0][0] as EntityUpdatedEvent<FakeEntity>;

            // before quedó congelado con el título original
            expect(event.before.title).toBe('Boda');
            // after refleja el nuevo
            expect(event.after.title).toBe('Casamiento');
            // before y after son objetos distintos
            expect(event.before).not.toBe(event.after);
        });

        it('propaga el EntityManager dentro del evento publicado', async () => {
            const repo = buildRepository();
            const bus = buildEventBus();
            const handler = new LoggingHandler(repo, bus);
            const manager = { getRepository: () => repo } as unknown as EntityManager;

            await handler.execute(
                new FakeUpdateCommand(
                    {
                        id: 'event-1',
                        title: 'Casamiento',
                        actorUserId: 'u-1',
                        actorLabel: 'Patricio',
                    },
                    manager,
                ),
            );

            const event = (bus.publish as jest.Mock).mock.calls[0][0] as EntityUpdatedEvent<FakeEntity>;
            expect(event.entityManager).toBe(manager);
        });

        it('arroja un error explícito si declareActivity retorna declaración pero no hay EventBus', async () => {
            const repo = buildRepository();
            const handler = new LoggingHandler(repo); // sin EventBus

            await expect(
                handler.execute(
                    new FakeUpdateCommand({
                        id: 'event-1',
                        title: 'Casamiento',
                        actorUserId: 'u-1',
                        actorLabel: 'Patricio',
                    }),
                ),
            ).rejects.toThrow(/EventBus no fue provisto/);
        });
    });
});
