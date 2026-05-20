export class ResponseSpeedEventItemDto {
    eventId: string;
    eventTitle: string;
    avgDays: number;
}

export class DashboardResponseSpeedDto {
    globalAvgDays: number;
    perEvent: ResponseSpeedEventItemDto[];
}
