import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';

/**
 * Declaración con la que un subclase de `UpdateEntityHandler` participa
 * del timeline de actividad.
 *
 * Se retorna desde el hook `declareActivity()`. Es **declarativa**:
 * el subclase describe qué loguear y el handler base se encarga del resto
 * (snapshot pre-mutación, cálculo del diff, publicación del evento de dominio
 * y coordinación transaccional).
 *
 * El subclase nunca toca `EventActivityLogService` directamente.
 */
export interface UpdateEventActivityDeclaration<TEntity> {
    /**
     * Evento que da scope al timeline. La activity se va a leer cuando
     * el organizador pida "el timeline del evento X".
     */
    eventId: string;

    /**
     * Usuario que disparó la acción. `null` para acciones del público
     * (RSVP por código de invitación) o jobs del sistema.
     */
    actorUserId: string | null;

    /**
     * Nombre denormalizado del actor. Sobrevive al borrado del usuario.
     */
    actorLabel: string;

    /**
     * Verbo enumerado que clasifica la acción.
     */
    action: EventActivityAction;

    /**
     * Tipo de entidad afectada. Puede coincidir con el subject del evento
     * o ser una entidad descendiente (ej. guest dentro de un evento).
     */
    subjectType: EventActivitySubjectType;

    /**
     * Identificador de la entidad afectada.
     */
    subjectId: string;

    /**
     * Etiqueta denormalizada del subject (título del evento, nombre del invitado, etc.).
     */
    subjectLabel: string;

    /**
     * Lista blanca de campos cuyo cambio debe registrarse.
     *
     * Campos fuera de esta lista se ignoran al calcular el diff, incluso
     * si fueron modificados (ej. `updatedById`, `updatedAt`, `slug`).
     */
    trackableFields: ReadonlyArray<keyof TEntity>;
}
