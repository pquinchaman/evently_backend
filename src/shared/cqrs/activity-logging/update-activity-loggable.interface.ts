import { UpdateActivityConfig } from './update-activity-config';

export interface IUpdateActivityLoggable<TEntity extends object, TPayload> {
    resolveActivityConfig(
        before: TEntity,
        after: TEntity,
        payload: TPayload,
    ): UpdateActivityConfig<TEntity>;
}
