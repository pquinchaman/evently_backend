export interface DashboardTrendPoint {
    date: string;  // 'YYYY-MM-DD'
    count: number;
}

export type GetDashboardTrendsResult = DashboardTrendPoint[];
