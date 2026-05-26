import { CreateActivityConfig } from '../../shared/cqrs/activity-logging/create-activity-config';
import { EventActivityAction } from '../enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../enums/event-activity-subject-type.enum';

/**
 * Config de activity que retorna `resolveActivityConfig()` en handlers de creación
 * del dominio Evently. Extiende el contrato genérico con los campos propios
 * del producto: scope del timeline (`eventId`) y enums concretos de acción y subject.
 */
export interface CreateEventActivityConfig extends CreateActivityConfig {
    eventId: string;
    action: EventActivityAction;
    subjectType: EventActivitySubjectType;
}
