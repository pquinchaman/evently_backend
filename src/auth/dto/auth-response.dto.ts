export class UserResponseDto {
    id: string;
    firstName: string;
    lastName: string;
    fullName: string;
    email: string;
    createdAt: Date;
}

export class AuthResponseDto {
    accessToken: string;
    user: UserResponseDto;
}
