export interface AuthenticatedUser {
    userId: string;
    email: string;
    fullName: string;
}

export interface JwtPayload {
    sub: string;
    email: string;
    fullName: string;
    iat?: number;
    exp?: number;
}
