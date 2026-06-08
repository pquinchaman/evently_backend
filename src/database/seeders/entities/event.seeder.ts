import { Repository, DeepPartial } from 'typeorm';
import { Seeder } from '../config/seeder';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventType } from '../../../domain/enums/event-type.enum';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { composeScheduleDateTime } from '../../../shared/utils/scheduling.utils';
import { USER_ANA_ID, USER_CARLOS_ID, USER_JOSE_ID } from './user.seeder';
import { WS_EVENTOS_ELITE, WS_JOSE_PERSONAL } from './workspace.seeder';

export class EventSeeder extends Seeder<EventEntity> {
    protected entity = EventEntity;

    protected async build(): Promise<DeepPartial<EventEntity>[]> {
        const environment = process.env.NODE_ENV || 'local';

        if (environment !== 'local' && environment !== 'development') {
            return [];
        }

        return [
            // Evento publicado — gestionado por Ana, asignado a un cliente corporativo
            {
                id: 'cc0e8400-e29b-41d4-a716-446655440001',
                workspaceId: WS_EVENTOS_ELITE,
                title: 'Gala Corporativa Banco Andino 2027',
                slug: 'gala-corporativa-banco-andino-2027',
                type: EventType.CORPORATE,
                status: EventStatus.PUBLISHED,
                startsAt: composeScheduleDateTime('2027-03-20', '19:00', 'America/Lima'),
                endsAt: composeScheduleDateTime('2027-03-20', '23:00', 'America/Lima'),
                timeZone: 'America/Lima',
                venueName: 'Hotel Los Delfines',
                venueAddress: 'Los Eucaliptos 555, San Isidro, Lima',
                description: 'Cena de gala anual para colaboradores y socios estratégicos del Banco Andino.',
                canRsvp: true,
                contactEmail: 'eventos@bancoandin.com',
                createdById: USER_ANA_ID,
            },
            // Evento en borrador — creado por Carlos, aún en planificación
            {
                id: 'cc0e8400-e29b-41d4-a716-446655440002',
                workspaceId: WS_EVENTOS_ELITE,
                title: 'Conferencia de Innovación y Liderazgo 2027',
                slug: 'conferencia-innovacion-liderazgo-2027',
                type: EventType.CONFERENCE,
                status: EventStatus.DRAFT,
                startsAt: composeScheduleDateTime('2027-07-10', '08:30', 'America/Lima'),
                endsAt: composeScheduleDateTime('2027-07-10', '17:30', 'America/Lima'),
                timeZone: 'America/Lima',
                venueName: 'Centro de Convenciones Lima',
                venueAddress: 'Av. Javier Prado Este 2465, San Borja, Lima',
                description: 'Conferencia para líderes empresariales del sector tecnología y servicios.',
                canRsvp: true,
                contactEmail: 'contacto@confinnovacion.pe',
                createdById: USER_CARLOS_ID,
            },
            // Evento B2C — creado por José en su workspace personal
            {
                id: 'cc0e8400-e29b-41d4-a716-446655440003',
                workspaceId: WS_JOSE_PERSONAL,
                title: 'Boda de José y María 2027',
                slug: 'boda-jose-maria-2027',
                type: EventType.WEDDING,
                status: EventStatus.PUBLISHED,
                startsAt: composeScheduleDateTime('2027-09-15', '17:00', 'America/Lima'),
                endsAt: composeScheduleDateTime('2027-09-15', '23:59', 'America/Lima'),
                timeZone: 'America/Lima',
                venueName: 'Hacienda La Cabaña',
                venueAddress: 'Km 25 Carretera Central, Ate, Lima',
                description: 'Ceremonia y recepción de matrimonio.',
                canRsvp: true,
                createdById: USER_JOSE_ID,
            },
        ];
    }

    protected async findExisting(
        repository: Repository<EventEntity>,
        item: DeepPartial<EventEntity>,
    ): Promise<EventEntity | null> {
        return repository.findOne({ where: { slug: item.slug } });
    }
}
