/**
 * Modos de respuesta HTTP exitosa soportados.
 *
 * - envelope: Envuelve el resultado en ApiSuccessResponse con data, message, timestamp, etc.
 * - no-content: Responde con 204 No Content sin body.
 */
export type SuccessResponseMode = 'envelope' | 'no-content';

/**
 * Política de respuesta HTTP exitosa para un endpoint.
 *
 * Define cómo debe ser serializada la respuesta exitosa del controller.
 * El interceptor global lee esta metadata para aplicar la estrategia correspondiente.
 *
 * FILOSOFÍA: La política de éxito se declara de forma explícita mediante decoradores,
 * no se infiere implícitamente del status code o del tipo de retorno.
 */
export interface SuccessResponsePolicy {
    /**
     * Modo de respuesta: envelope o no-content.
     */
    mode: SuccessResponseMode;

    /**
     * Mensaje descriptivo de éxito.
     * Solo aplica para modo envelope.
     */
    message?: string;
}

/**
 * Clave de metadata para la política de respuesta exitosa.
 */
export const SUCCESS_RESPONSE_POLICY_KEY = 'success_response_policy';
