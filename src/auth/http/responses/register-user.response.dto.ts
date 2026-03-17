/**
 * DTO de respuesta HTTP específico para el endpoint de registro.
 * Representa el resultado del alta de usuario, no su perfil completo.
 */
export class RegisterUserResponseDto {
    /**
     * ID del usuario recién creado
     */
    userId: string;

    /**
     * Email normalizado que fue registrado
     */
    email: string;

    /**
     * Indica si el usuario puede hacer login inmediatamente
     */
    canLoginNow: boolean;

    /**
     * Siguiente paso esperado en el flujo de onboarding
     */
    nextStep: 'LOGIN';
}
