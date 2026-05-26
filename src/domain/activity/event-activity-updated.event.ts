import { EntityManager } from 'typeorm';
import { UpdateEventActivityConfig } from './update-event-activity-config';

export class EventActivityUpdatedEvent<TEntity extends object> {
    constructor(
        public readonly before: TEntity,
        public readonly after: TEntity,
        public readonly activityConfig: UpdateEventActivityConfig<TEntity>,
        public readonly entityManager?: EntityManager,
    ) {}
}
