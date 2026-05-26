import { EntityManager } from 'typeorm';
import { CreateEventActivityConfig } from './create-event-activity-config';

export class EventActivityCreatedEvent<TEntity extends object> {
    constructor(
        public readonly created: TEntity,
        public readonly activityConfig: CreateEventActivityConfig,
        public readonly entityManager?: EntityManager,
    ) {}
}
