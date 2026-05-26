import { CreateActivityConfig } from './create-activity-config';

export interface ICreateActivityLoggable<TEntity extends object, TPayload> {
    resolveActivityConfig(created: TEntity, payload: TPayload): CreateActivityConfig;
}
