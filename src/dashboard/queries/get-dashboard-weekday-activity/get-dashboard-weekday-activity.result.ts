export interface WeekdayActivityPoint {
    day: number; // 0=Monday … 6=Sunday
    count: number;
}

export type GetDashboardWeekdayActivityResult = WeekdayActivityPoint[];
