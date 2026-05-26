/**
 * Contrato genérico que un subclase de `UpdateEntityHandler` retorna
 * desde el hook `resolveActivityConfig()` para participar del timeline.
 *
 * No incluye campos de dominio (como `eventId` o enums concretos).
 * Los feature modules extienden esta interfaz con los campos específicos
 * del producto antes de implementar el hook.
 */
export interface UpdateActivityConfig<TEntity> {
    actorUserId: string | null;
    actorLabel: string;
    action: string;
    subjectType: string;
    subjectId: string;
    subjectLabel: string;
    trackableFields: ReadonlyArray<keyof TEntity>;
}
