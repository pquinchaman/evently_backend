/**
 * Resultado del comando de registro de usuario.
 * Contrato de aplicación que representa el resultado del caso de uso,
 * no acoplado a la representación HTTP.
 */
export interface RegisterUserResult {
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
     * (sin necesidad de verificación de email u otros pasos)
     */
    canLoginNow: boolean;

    /**
     * Siguiente paso esperado en el flujo de onboarding
     */
    nextStep: 'LOGIN';
}
