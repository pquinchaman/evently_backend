import { EntityManager } from 'typeorm';
import { CreateEventActivityDeclaration } from './create-event-activity-declaration';

/**
 * Evento de dominio publicado por `CreateEntityHandler` después de
 * persistir una nueva entidad, cuando el subclase declaró una
 * `CreateEventActivityDeclaration`.
 *
 * Es genérico: un único listener (`EntityCreatedActivityHandler`) traduce
 * todos los creates a filas de `event_activity`.
 *
 * El `entityManager` viaja dentro del evento para que el listener pueda
 * escribir el log en la misma transacción del comando origen.
 */
export class EntityCreatedEvent<TEntity extends object> {
    constructor(
        /**
         * Entidad recién creada y persistida.
         */
        public readonly created: TEntity,

        /**
         * Declaración provista por el subclase vía `declareActivity()`.
         */
        public readonly declaration: CreateEventActivityDeclaration,

        /**
         * EntityManager del comando origen, si aplica.
         */
        public readonly entityManager?: EntityManager,
    ) {}
}
