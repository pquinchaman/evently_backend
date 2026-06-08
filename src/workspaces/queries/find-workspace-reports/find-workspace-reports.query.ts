export class FindWorkspaceReportsQuery {
    constructor(
        public readonly workspaceId: string,
        public readonly dateFrom?: string,
        public readonly dateTo?: string,
    ) {}
}
