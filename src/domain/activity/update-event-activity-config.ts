import { UpdateActivityConfig } from '../../shared/cqrs/activity-logging/update-activity-config';
import { EventActivityAction } from '../enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../enums/event-activity-subject-type.enum';

/**
 * Config de activity que retorna `resolveActivityConfig()` en handlers de actualización
 * del dominio Evently. Extiende el contrato genérico con los campos propios
 * del producto: scope del timeline (`eventId`) y enums concretos de acción y subject.
 */
export interface UpdateEventActivityConfig<TEntity> extends UpdateActivityConfig<TEntity> {
    eventId: string;
    action: EventActivityAction;
    subjectType: EventActivitySubjectType;
}
