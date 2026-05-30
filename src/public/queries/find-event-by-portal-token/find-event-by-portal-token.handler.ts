import { Injectable, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { ClientPortalTokenEntity } from '../../../domain/entities/client-portal-token.entity';
import { FindEventByPortalTokenQuery } from './find-event-by-portal-token.query';
import { FindEventByPortalTokenResult } from './find-event-by-portal-token.result';

@Injectable()
@QueryHandler(FindEventByPortalTokenQuery)
export class FindEventByPortalTokenHandler
    implements IQueryHandler<FindEventByPortalTokenQuery, FindEventByPortalTokenResult>
{
    constructor(
        @InjectRepository(ClientPortalTokenEntity)
        private readonly tokenRepository: Repository<ClientPortalTokenEntity>,
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
    ) {}

    async execute(query: FindEventByPortalTokenQuery): Promise<FindEventByPortalTokenResult> {
        const { token } = query;

        const portalToken = await this.tokenRepository.findOne({
            where: { token, revokedAt: IsNull() },
            select: { eventId: true },
        });

        if (!portalToken) {
            throw new NotFoundException('Portal de cliente no encontrado');
        }

        const result = await this.eventRepository
            .createQueryBuilder('e')
            .leftJoin('e.invitationGroups', 'ig', 'ig.archived_at IS NULL')
            .leftJoin('ig.rsvp', 'rsvp', "rsvp.status = 'confirmed'")
            .select([
                'e.id',
                'e.title',
                'e.status',
                'e.startsAt',
                'e.endsAt',
                'e.timeZone',
                'e.venueName',
                'e.venueAddress',
            ])
            .addSelect('COALESCE(SUM(rsvp.confirmed_guest_count), 0)', 'confirmed_total')
            .where('e.id = :eventId', { eventId: portalToken.eventId })
            .groupBy('e.id')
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
            confirmedRsvpCount: Number(raw?.confirmed_total ?? 0),
        };
    }
}
