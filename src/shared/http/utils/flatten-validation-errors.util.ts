import { ValidationError } from '@nestjs/common';
import { ApiErrorDetail } from '../interfaces/api-response.interface';

/**
 * Transforma los errores de validación de class-validator al formato ApiErrorDetail.
 *
 * Maneja casos simples, objetos anidados y arrays con rutas completas como:
 * - 'title'
 * - 'address.street'
 * - 'guests[0].email'
 *
 * @param errors - Array de errores de validación de class-validator
 * @param parentPath - Ruta del campo padre (se usa internamente para recursión)
 * @returns Array de errores estructurados según el contrato ApiErrorDetail
 */
export function flattenValidationErrors(
    errors: ValidationError[],
    parentPath = '',
): ApiErrorDetail[] {
    return errors.flatMap((error) => {
        const currentPath = buildFieldPath(parentPath, error.property);

        // Convertir los constraints del campo actual a ApiErrorDetail
        const constraintErrors = Object.values(error.constraints ?? {}).map(
            (message): ApiErrorDetail => ({
                field: currentPath,
                message,
                code: 'VALIDATION_ERROR',
            }),
        );

        // Si hay validaciones anidadas, procesarlas recursivamente
        const childErrors =
            error.children && error.children.length > 0
                ? flattenValidationErrors(error.children, currentPath)
                : [];

        return [...constraintErrors, ...childErrors];
    });
}

/**
 * Construye la ruta completa de un campo considerando si es:
 * - Un campo raíz: 'title'
 * - Un campo anidado: 'address.street'
 * - Un índice de array: 'guests[0].email'
 *
 * @param parentPath - Ruta del campo padre
 * @param property - Nombre de la propiedad actual
 * @returns Ruta completa del campo
 */
function buildFieldPath(parentPath: string, property: string): string {
    if (!parentPath) {
        return property;
    }

    // Si la propiedad es un número (índice de array), usar notación de corchetes
    const isArrayIndex = /^[0-9]+$/.test(property);

    return isArrayIndex
        ? `${parentPath}[${property}]`
        : `${parentPath}.${property}`;
}
