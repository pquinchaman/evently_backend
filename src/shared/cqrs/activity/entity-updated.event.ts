import { EntityManager } from 'typeorm';
import { UpdateEventActivityDeclaration } from './update-event-activity-declaration';

/**
 * Evento de dominio publicado por `UpdateEntityHandler` después de
 * persistir un cambio, cuando el subclase declaró una `UpdateEventActivityDeclaration`.
 *
 * Es genérico: un único listener (`EntityUpdatedActivityHandler`) puede
 * traducirlo a una fila de `event_activity` para cualquier entidad,
 * porque la metadata viene en `declaration`.
 *
 * El `entityManager` viaja dentro del evento para que el listener pueda
 * escribir el log en la misma transacción del comando origen y preservar
 * la atomicidad.
 */
export class EntityUpdatedEvent<TEntity extends object> {
    constructor(
        /**
         * Snapshot de la entidad antes de aplicar los cambios.
         * Clonado por el handler base para garantizar inmutabilidad.
         */
        public readonly before: TEntity,

        /**
         * Entidad después del save. Refleja el estado persistido.
         */
        public readonly after: TEntity,

        /**
         * Declaración provista por el subclase vía `declareActivity()`.
         */
        public readonly declaration: UpdateEventActivityDeclaration<TEntity>,

        /**
         * EntityManager del comando origen, si el comando se ejecutó dentro
         * de una transacción. Permite al listener participar de la misma TX.
         */
        public readonly entityManager?: EntityManager,
    ) {}
}
