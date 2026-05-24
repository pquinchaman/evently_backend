import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';

/**
 * Declaración con la que un subclase de `CreateEntityHandler` participa
 * del timeline de actividad.
 *
 * Se retorna desde el hook `declareActivity()`. No incluye `trackableFields`
 * porque las creaciones no comparan un estado previo: no hay diff. Para
 * guardar contexto adicional (campos clave al momento de crear) usar el
 * campo opcional `snapshot`.
 */
export interface CreateEventActivityDeclaration {
    /**
     * Evento que da scope al timeline.
     *
     * Si la entidad creada **es** un Event, este id coincide con el id de
     * la entidad. Si la entidad creada **pertenece** a un evento (ej. guest),
     * este id apunta al evento padre.
     */
    eventId: string;

    /**
     * Usuario que disparó la creación. `null` para acciones del público.
     */
    actorUserId: string | null;

    /**
     * Nombre denormalizado del actor. Sobrevive al borrado del usuario.
     */
    actorLabel: string;

    /**
     * Verbo enumerado que clasifica la acción (ej. `EVENT_CREATED`, `GUEST_ADDED`).
     */
    action: EventActivityAction;

    /**
     * Tipo de entidad creada.
     */
    subjectType: EventActivitySubjectType;

    /**
     * Identificador de la entidad creada.
     */
    subjectId: string;

    /**
     * Etiqueta denormalizada del subject al momento de la creación.
     */
    subjectLabel: string;

    /**
     * Captura opcional de campos relevantes al momento de la creación.
     *
     * Útil para que el timeline pueda mostrar contexto sin necesidad de
     * consultar el estado actual de la entidad (ej. "Pedro agregó a María
     * López como invitado adulto").
     */
    snapshot?: Record<string, unknown>;
}
