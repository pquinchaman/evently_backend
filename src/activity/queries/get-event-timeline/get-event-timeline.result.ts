import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { EntityChanges } from '../../../shared/utils/changes.utils';

/**
 * Un item del timeline tal como lo consume el frontend.
 *
 * Estructura plana orientada a presentación: el frontend mapea `action` a
 * texto traducido, agrupa por día por `createdAt`, etc.
 */
export interface TimelineActivityItem {
    id: string;
    createdAt: string; // ISO string
    actor: {
        userId: string | null;
        label: string;
    };
    action: EventActivityAction;
    subject: {
        type: EventActivitySubjectType;
        id: string | null;
        label: string | null;
    };
    changes: EntityChanges | null;
    metadata: Record<string, unknown> | null;
}

/**
 * Resultado de paginar el timeline.
 *
 * `nextCursor` es `null` cuando no hay más páginas. Si está presente,
 * el frontend lo pasa tal cual a la siguiente llamada para continuar
 * sin saltos ni duplicados.
 */
export interface GetEventTimelineResult {
    items: TimelineActivityItem[];
    nextCursor: string | null;
}
