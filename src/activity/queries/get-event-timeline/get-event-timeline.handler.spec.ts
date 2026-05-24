import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { EventActivityEntity } from '../../../domain/entities/event-activity.entity';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { GetEventTimelineHandler } from './get-event-timeline.handler';
import { GetEventTimelineQuery } from './get-event-timeline.query';
import { decodeCursor, encodeCursor } from './timeline-cursor.util';

function buildEventRepo(
    event: Pick<EventEntity, 'id' | 'ownerId'> | null,
): Repository<EventEntity> {
    return {
        findOne: jest.fn().mockResolvedValue(event),
    } as unknown as Repository<EventEntity>;
}

interface QbCalls {
    where: jest.Mock;
    andWhere: jest.Mock;
    orderBy: jest.Mock;
    addOrderBy: jest.Mock;
    limit: jest.Mock;
    getMany: jest.Mock;
}

function buildActivityRepo(rows: EventActivityEntity[]): {
    repo: Repository<EventActivityEntity>;
    qb: QbCalls;
} {
    const qb: QbCalls = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(rows),
    };

    const repo = {
        createQueryBuilder: jest.fn().mockReturnValue(qb),
    } as unknown as Repository<EventActivityEntity>;

    return { repo, qb };
}

function buildActivityRow(overrides: Partial<EventActivityEntity> = {}): EventActivityEntity {
    return {
        id: 'act-1',
        eventId: 'event-1',
        actorUserId: 'u-1',
        actorLabel: 'Patricio',
        action: EventActivityAction.EVENT_UPDATED,
        subjectType: EventActivitySubjectType.EVENT,
        subjectId: 'event-1',
        subjectLabel: 'Casamiento',
        changes: { title: { from: 'Boda', to: 'Casamiento' } },
        metadata: null,
        createdAt: new Date('2026-05-23T18:00:00.000Z'),
        ...overrides,
    } as EventActivityEntity;
}

describe('GetEventTimelineHandler', () => {
    it('arroja NotFound si el evento no existe', async () => {
        const eventRepo = buildEventRepo(null);
        const { repo: activityRepo } = buildActivityRepo([]);
        const handler = new GetEventTimelineHandler(eventRepo, activityRepo);

        await expect(
            handler.execute(
                new GetEventTimelineQuery({ eventId: 'missing', ownerId: 'u-1' }),
            ),
        ).rejects.toThrow(NotFoundException);
    });

    it('arroja Forbidden si el ownerId no coincide', async () => {
        const eventRepo = buildEventRepo({ id: 'event-1', ownerId: 'other-user' });
        const { repo: activityRepo } = buildActivityRepo([]);
        const handler = new GetEventTimelineHandler(eventRepo, activityRepo);

        await expect(
            handler.execute(
                new GetEventTimelineQuery({ eventId: 'event-1', ownerId: 'u-1' }),
            ),
        ).rejects.toThrow(ForbiddenException);
    });

    it('serializa rows a TimelineActivityItem con shape correcto', async () => {
        const eventRepo = buildEventRepo({ id: 'event-1', ownerId: 'u-1' });
        const row = buildActivityRow();
        const { repo: activityRepo } = buildActivityRepo([row]);
        const handler = new GetEventTimelineHandler(eventRepo, activityRepo);

        const result = await handler.execute(
            new GetEventTimelineQuery({ eventId: 'event-1', ownerId: 'u-1' }),
        );

        expect(result.items).toHaveLength(1);
        expect(result.items[0]).toEqual({
            id: 'act-1',
            createdAt: '2026-05-23T18:00:00.000Z',
            actor: { userId: 'u-1', label: 'Patricio' },
            action: EventActivityAction.EVENT_UPDATED,
            subject: {
                type: EventActivitySubjectType.EVENT,
                id: 'event-1',
                label: 'Casamiento',
            },
            changes: { title: { from: 'Boda', to: 'Casamiento' } },
            metadata: null,
        });
        expect(result.nextCursor).toBeNull();
    });

    it('retorna nextCursor cuando hay más resultados que el limit', async () => {
        const eventRepo = buildEventRepo({ id: 'event-1', ownerId: 'u-1' });
        // 3 rows pedidos = limit 2 + 1 extra
        const rows = [
            buildActivityRow({ id: 'a', createdAt: new Date('2026-05-23T18:02:00.000Z') }),
            buildActivityRow({ id: 'b', createdAt: new Date('2026-05-23T18:01:00.000Z') }),
            buildActivityRow({ id: 'c', createdAt: new Date('2026-05-23T18:00:00.000Z') }),
        ];
        const { repo: activityRepo } = buildActivityRepo(rows);
        const handler = new GetEventTimelineHandler(eventRepo, activityRepo);

        const result = await handler.execute(
            new GetEventTimelineQuery({ eventId: 'event-1', ownerId: 'u-1', limit: 2 }),
        );

        expect(result.items).toHaveLength(2);
        expect(result.items.map((i) => i.id)).toEqual(['a', 'b']);
        expect(result.nextCursor).not.toBeNull();
        expect(decodeCursor(result.nextCursor!)).toEqual({
            createdAt: '2026-05-23T18:01:00.000Z',
            id: 'b',
        });
    });

    it('retorna nextCursor null cuando los resultados ≤ limit', async () => {
        const eventRepo = buildEventRepo({ id: 'event-1', ownerId: 'u-1' });
        const { repo: activityRepo } = buildActivityRepo([buildActivityRow()]);
        const handler = new GetEventTimelineHandler(eventRepo, activityRepo);

        const result = await handler.execute(
            new GetEventTimelineQuery({ eventId: 'event-1', ownerId: 'u-1', limit: 20 }),
        );

        expect(result.nextCursor).toBeNull();
    });

    it('pasa el cursor decodificado a la query', async () => {
        const eventRepo = buildEventRepo({ id: 'event-1', ownerId: 'u-1' });
        const { repo: activityRepo, qb } = buildActivityRepo([]);
        const handler = new GetEventTimelineHandler(eventRepo, activityRepo);

        const cursor = encodeCursor({
            createdAt: '2026-05-23T17:00:00.000Z',
            id: 'prev',
        });

        await handler.execute(
            new GetEventTimelineQuery({
                eventId: 'event-1',
                ownerId: 'u-1',
                cursor,
            }),
        );

        // primer andWhere = condición de cursor; segundo where = eventId
        const cursorAndWhereCall = qb.andWhere.mock.calls[0];
        expect(cursorAndWhereCall[0]).toMatch(/activity\.createdAt < :cursorCreatedAt/);
        expect(cursorAndWhereCall[1]).toEqual({
            cursorCreatedAt: '2026-05-23T17:00:00.000Z',
            cursorId: 'prev',
        });
    });

    it('aplica clampeo del limit (max 100)', async () => {
        const eventRepo = buildEventRepo({ id: 'event-1', ownerId: 'u-1' });
        const { repo: activityRepo, qb } = buildActivityRepo([]);
        const handler = new GetEventTimelineHandler(eventRepo, activityRepo);

        await handler.execute(
            new GetEventTimelineQuery({
                eventId: 'event-1',
                ownerId: 'u-1',
                limit: 999,
            }),
        );

        // limit aplicado = 100 + 1 (para detectar hasMore)
        expect(qb.limit).toHaveBeenCalledWith(101);
    });

    it('usa default limit 20 cuando no se provee', async () => {
        const eventRepo = buildEventRepo({ id: 'event-1', ownerId: 'u-1' });
        const { repo: activityRepo, qb } = buildActivityRepo([]);
        const handler = new GetEventTimelineHandler(eventRepo, activityRepo);

        await handler.execute(
            new GetEventTimelineQuery({ eventId: 'event-1', ownerId: 'u-1' }),
        );

        expect(qb.limit).toHaveBeenCalledWith(21);
    });

    it('cursor inválido se trata como primera página', async () => {
        const eventRepo = buildEventRepo({ id: 'event-1', ownerId: 'u-1' });
        const { repo: activityRepo, qb } = buildActivityRepo([]);
        const handler = new GetEventTimelineHandler(eventRepo, activityRepo);

        await handler.execute(
            new GetEventTimelineQuery({
                eventId: 'event-1',
                ownerId: 'u-1',
                cursor: '!!!invalid!!!',
            }),
        );

        // No se aplica el filtro de cursor cuando es inválido
        expect(qb.andWhere).not.toHaveBeenCalled();
    });

    it('por defecto ordena por createdAt DESC + id DESC', async () => {
        const eventRepo = buildEventRepo({ id: 'event-1', ownerId: 'u-1' });
        const { repo: activityRepo, qb } = buildActivityRepo([]);
        const handler = new GetEventTimelineHandler(eventRepo, activityRepo);

        await handler.execute(
            new GetEventTimelineQuery({ eventId: 'event-1', ownerId: 'u-1' }),
        );

        expect(qb.orderBy).toHaveBeenCalledWith('activity.createdAt', 'DESC');
        expect(qb.addOrderBy).toHaveBeenCalledWith('activity.id', 'DESC');
    });
});
