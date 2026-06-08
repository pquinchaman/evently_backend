export class FindWorkspaceMembersQuery {
    constructor(
        public readonly workspaceId: string,
        public readonly actorId: string,
    ) {}
}
