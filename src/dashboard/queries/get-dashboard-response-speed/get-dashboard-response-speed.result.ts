export interface ResponseSpeedEventItem {
    eventId: string;
    eventTitle: string;
    avgDays: number;
}

export interface GetDashboardResponseSpeedResult {
    globalAvgDays: number;
    perEvent: ResponseSpeedEventItem[];
}
