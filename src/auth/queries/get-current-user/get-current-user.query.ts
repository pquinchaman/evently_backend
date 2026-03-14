export interface GetCurrentUserQueryPayload {
    userId: string;
}

export class GetCurrentUserQuery {
    constructor(
        public readonly payload: Readonly<GetCurrentUserQueryPayload>,
    ) {}
}
