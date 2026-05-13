import { Repository, DeepPartial } from 'typeorm';
import { Seeder } from '../config/seeder';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventType } from '../../../domain/enums/event-type.enum';
import { composeScheduleDateTime } from '../../../shared/utils/scheduling.utils';
import { EventStatus } from '../../../domain/enums/event-status.enum';

export class EventSeeder extends Seeder<EventEntity> {
    protected entity = EventEntity;

    protected async build(): Promise<DeepPartial<EventEntity>[]> {
        const environment = process.env.NODE_ENV || 'local';
        const events: DeepPartial<EventEntity>[] = [];

        // Evento de ejemplo para desarrollo
        if (environment === 'local' || environment === 'development') {
            events.push({
                id: '660e8400-e29b-41d4-a716-446655440001',
                title: 'Boda de José & María',
                slug: 'jose-y-maria',
                eventType: EventType.WEDDING,
                status: EventStatus.PUBLISHED,
                startsAt: composeScheduleDateTime('2027-01-12', '18:00', 'America/Lima'),
                endsAt: composeScheduleDateTime('2027-01-12', '23:30', 'America/Lima'),
                timeZone: 'America/Lima',
                locationName: 'Hacienda Santa Rosa',
                locationAddress: 'Carretera Principal KM 45, Ciudad',
                description: 'Nos complace invitarte a nuestra boda',
                rsvpEnabled: true,
                ownerId: '550e8400-e29b-41d4-a716-446655440001',
                createdById: '550e8400-e29b-41d4-a716-446655440001',
            });
        }

        return events;
    }

    protected async findExisting(
        repository: Repository<EventEntity>,
        item: DeepPartial<EventEntity>
    ): Promise<EventEntity | null> {
        return repository.findOne({
            where: { slug: item.slug }
        });
    }
}
