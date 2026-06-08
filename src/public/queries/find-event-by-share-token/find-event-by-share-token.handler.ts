import { Injectable, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventShareLinkEntity } from '../../../domain/entities/event-share-link.entity';
import { FindEventByShareTokenQuery } from './find-event-by-share-token.query';
import { FindEventByShareTokenResult } from './find-event-by-share-token.result';

@Injectable()
@QueryHandler(FindEventByShareTokenQuery)
export class FindEventByShareTokenHandler
    implements IQueryHandler<FindEventByShareTokenQuery, FindEventByShareTokenResult>
{
    constructor(
        @InjectRepository(EventShareLinkEntity)
        private readonly tokenRepository: Repository<EventShareLinkEntity>,
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
    ) {}

    async execute(query: FindEventByShareTokenQuery): Promise<FindEventByShareTokenResult> {
        const { token } = query;

        const portalToken = await this.tokenRepository.findOne({
            where: { token, revokedAt: IsNull() },
            select: { eventId: true, organizerMessage: true },
        });

        if (!portalToken) {
            throw new NotFoundException('Portal de cliente no encontrado');
        }

        const result = await this.eventRepository
            .createQueryBuilder('e')
            .innerJoin('e.workspace', 'ws')
            .leftJoin('e.invitationGroups', 'ig', 'ig.archived_at IS NULL')
            .leftJoin('ig.rsvp', 'rsvp')
            .select([
                'e.id',
                'e.title',
                'e.status',
                'e.startsAt',
                'e.endsAt',
                'e.timeZone',
                'e.venueName',
                'e.venueAddress',
                'ws.name',
                'ws.logoUrl',
            ])
            .addSelect("COALESCE(SUM(CASE WHEN rsvp.status = 'confirmed' THEN rsvp.confirmed_guest_count ELSE 0 END), 0)", 'confirmed_total')
            .addSelect("COALESCE(COUNT(CASE WHEN rsvp.status = 'pending' THEN 1 END), 0)", 'pending_count')
            .addSelect("COALESCE(COUNT(CASE WHEN rsvp.status = 'declined' THEN 1 END), 0)", 'declined_count')
            .where('e.id = :eventId', { eventId: portalToken.eventId })
            .groupBy('e.id')
            .addGroupBy('ws.id')
            .getRawAndEntities();

        const entity = result.entities[0];
        const raw = result.raw[0];

        if (!entity) {
            throw new NotFoundException('Portal de cliente no encontrado');
        }

        return {
            id: entity.id,
            title: entity.title,
            status: entity.status,
            startsAt: entity.startsAt,
            endsAt: entity.endsAt,
            timeZone: entity.timeZone,
            venueName: entity.venueName,
            venueAddress: entity.venueAddress,
            organizerMessage: portalToken.organizerMessage,
            confirmedRsvpCount: Number(raw?.confirmed_total ?? 0),
            pendingGroupCount: Number(raw?.pending_count ?? 0),
            declinedGroupCount: Number(raw?.declined_count ?? 0),
            workspaceName: (entity as any).workspace?.name ?? '',
            workspaceLogoUrl: (entity as any).workspace?.logoUrl ?? null,
        };
    }
}
