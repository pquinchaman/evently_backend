import { EventBus } from '@nestjs/cqrs';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import {
    CreateEntityCommandLike,
    CreateEntityHandler,
} from './create-entity.handler';
import { CreateEventActivityDeclaration } from '../../activity/create-event-activity-declaration';
import { EntityCreatedEvent } from '../../activity/entity-created.event';
import { EventActivityAction } from '../../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../../domain/enums/event-activity-subject-type.enum';

interface FakeEntity {
    id: string;
    title: string;
    capacity: number;
}

interface FakePayload {
    title: string;
    capacity: number;
    actorUserId: string;
    actorLabel: string;
}

class FakeCreateCommand implements CreateEntityCommandLike<FakePayload> {
    constructor(
        public readonly payload: FakePayload,
        public readonly entityManager?: EntityManager,
    ) {}
}

/** Subclase sin override del hook. */
class SilentHandler extends CreateEntityHandler<
    FakeEntity,
    FakePayload,
    FakeCreateCommand
> {
    protected async mapToEntityData(
        payload: FakePayload,
    ): Promise<DeepPartial<FakeEntity>> {
        return { title: payload.title, capacity: payload.capacity };
    }
}

/** Subclase con override del hook. */
class LoggingHandler extends CreateEntityHandler<
    FakeEntity,
    FakePayload,
    FakeCreateCommand
> {
    protected async mapToEntityData(
        payload: FakePayload,
    ): Promise<DeepPartial<FakeEntity>> {
        return { title: payload.title, capacity: payload.capacity };
    }

    protected declareActivity(
        created: FakeEntity,
        payload: FakePayload,
        _context: Record<string, never>,
    ): CreateEventActivityDeclaration {
        return {
            eventId: created.id,
            actorUserId: payload.actorUserId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.EVENT_CREATED,
            subjectType: EventActivitySubjectType.EVENT,
            subjectId: created.id,
            subjectLabel: created.title,
            snapshot: { capacity: created.capacity },
        };
    }
}

function buildRepository(): Repository<FakeEntity> {
    let nextId = 1;
    return {
        create: jest.fn((data: DeepPartial<FakeEntity>) => ({
            id: `event-${nextId++}`,
            ...data,
        })) as unknown as Repository<FakeEntity>['create'],
        save: jest.fn(async (entity: FakeEntity) => entity),
    } as unknown as Repository<FakeEntity>;
}

function buildEventBus(): EventBus {
    return {
        publish: jest.fn(),
    } as unknown as EventBus;
}

describe('CreateEntityHandler', () => {
    describe('sin override de declareActivity', () => {
        it('no publica ningún evento', async () => {
            const repo = buildRepository();
            const bus = buildEventBus();
            const handler = new SilentHandler(repo, bus);

            await handler.execute(
                new FakeCreateCommand({
                    title: 'Boda',
                    capacity: 100,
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

            const created = await handler.execute(
                new FakeCreateCommand({
                    title: 'Boda',
                    capacity: 100,
                    actorUserId: 'u-1',
                    actorLabel: 'Patricio',
                }),
            );

            expect(created.title).toBe('Boda');
        });
    });

    describe('con override de declareActivity', () => {
        it('publica EntityCreatedEvent con la entidad creada y la declaración', async () => {
            const repo = buildRepository();
            const bus = buildEventBus();
            const handler = new LoggingHandler(repo, bus);

            await handler.execute(
                new FakeCreateCommand({
                    title: 'Boda',
                    capacity: 100,
                    actorUserId: 'u-1',
                    actorLabel: 'Patricio',
                }),
            );

            expect(bus.publish).toHaveBeenCalledTimes(1);
            const event = (bus.publish as jest.Mock).mock.calls[0][0];
            expect(event).toBeInstanceOf(EntityCreatedEvent);
            expect(event.created.title).toBe('Boda');
            expect(event.declaration.action).toBe(EventActivityAction.EVENT_CREATED);
            expect(event.declaration.subjectType).toBe(EventActivitySubjectType.EVENT);
            expect(event.declaration.snapshot).toEqual({ capacity: 100 });
        });

        it('propaga el EntityManager dentro del evento publicado', async () => {
            const repo = buildRepository();
            const bus = buildEventBus();
            const handler = new LoggingHandler(repo, bus);
            const manager = { getRepository: () => repo } as unknown as EntityManager;

            await handler.execute(
                new FakeCreateCommand(
                    {
                        title: 'Boda',
                        capacity: 100,
                        actorUserId: 'u-1',
                        actorLabel: 'Patricio',
                    },
                    manager,
                ),
            );

            const event = (bus.publish as jest.Mock).mock.calls[0][0] as EntityCreatedEvent<FakeEntity>;
            expect(event.entityManager).toBe(manager);
        });

        it('arroja un error explícito si declareActivity retorna declaración pero no hay EventBus', async () => {
            const repo = buildRepository();
            const handler = new LoggingHandler(repo); // sin EventBus

            await expect(
                handler.execute(
                    new FakeCreateCommand({
                        title: 'Boda',
                        capacity: 100,
                        actorUserId: 'u-1',
                        actorLabel: 'Patricio',
                    }),
                ),
            ).rejects.toThrow(/EventBus no fue provisto/);
        });
    });
});
