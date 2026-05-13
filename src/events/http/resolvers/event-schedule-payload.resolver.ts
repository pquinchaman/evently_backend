import { Injectable, BadRequestException } from '@nestjs/common';
import { composeScheduleDateTime, isAfter } from '../../../shared/utils/scheduling.utils';

/**
 * Payload resuelto para scheduling de eventos.
 * Representa el scheduling ya validado y convertido a UTC.
 */
export interface ResolvedSchedulePayload {
    startsAt: Date;
    endsAt: Date | null;
    timeZone: string;
}

/**
 * Input de scheduling para crear un evento.
 */
export interface CreateScheduleInput {
    startDate: string;
    startTime: string;
    timeZone: string;
    hasEndSchedule?: boolean;
    endDate?: string;
    endTime?: string;
}

/**
 * Input de scheduling para actualizar un evento.
 * Todos los campos son opcionales para permitir actualizaciones parciales.
 */
export interface UpdateScheduleInput {
    startDate?: string;
    startTime?: string;
    timeZone?: string;
    hasEndSchedule?: boolean;
    endDate?: string;
    endTime?: string;
}

/**
 * Resolver de payloads de scheduling para eventos.
 *
 * Responsabilidades:
 * - Validar combinaciones válidas de campos de scheduling
 * - Normalizar input HTTP a payload de comando
 * - Convertir fecha/hora/timezone a UTC usando utilidades confiables
 * - Transformar errores de dominio a excepciones HTTP apropiadas
 *
 * NO es responsable de:
 * - Validación de formato (eso lo hace class-validator en DTOs)
 * - Persistencia (eso lo hacen command handlers)
 * - Lógica de negocio compleja del evento (eso va en handlers o domain services)
 */
@Injectable()
export class EventSchedulePayloadResolver {
    /**
     * Resuelve el scheduling para creación de un evento.
     *
     * Reglas:
     * - startDate, startTime y timeZone son obligatorios
     * - Si hasEndSchedule es true, endDate y endTime son obligatorios
     * - endsAt debe ser estrictamente posterior a startsAt
     *
     * @param input - Datos de scheduling del request
     * @returns Payload validado con startsAt y endsAt en UTC
     * @throws BadRequestException si la combinación de campos es inválida
     */
    resolveCreate(input: CreateScheduleInput): ResolvedSchedulePayload {
        // Validar campos de inicio (ya obligatorios en DTO, pero defensivo)
        if (!input.startDate || !input.startTime || !input.timeZone) {
            throw new BadRequestException(
                'startDate, startTime and timeZone are required',
            );
        }

        // Validar campos de fin si hasEndSchedule está activo
        if (input.hasEndSchedule === true) {
            if (!input.endDate || !input.endTime) {
                throw new BadRequestException(
                    'endDate and endTime are required when hasEndSchedule is true',
                );
            }
        }

        try {
            // Convertir inicio a UTC
            const startsAt = composeScheduleDateTime(
                input.startDate,
                input.startTime,
                input.timeZone,
            );

            // Convertir fin a UTC si aplica
            let endsAt: Date | null = null;
            if (input.hasEndSchedule && input.endDate && input.endTime) {
                endsAt = composeScheduleDateTime(
                    input.endDate,
                    input.endTime,
                    input.timeZone,
                );

                // Validar que endsAt sea posterior a startsAt
                if (!isAfter(endsAt, startsAt)) {
                    throw new BadRequestException(
                        'End schedule must be after start schedule',
                    );
                }
            }

            return {
                startsAt,
                endsAt,
                timeZone: input.timeZone,
            };
        } catch (error) {
            // Si el error ya es BadRequestException, propagarlo
            if (error instanceof BadRequestException) {
                throw error;
            }

            // Convertir errores de conversión a BadRequestException
            throw new BadRequestException(
                `Invalid schedule: ${error.message}`,
            );
        }
    }

    /**
     * Resuelve el scheduling para actualización de un evento.
     *
     * Reglas:
     * - Si se actualiza cualquier campo de inicio (startDate, startTime, timeZone),
     *   deben enviarse los tres juntos
     * - Si hasEndSchedule es true, endDate y endTime son obligatorios
     * - Si hasEndSchedule es false, se limpia endsAt
     * - Si no se envía ningún campo de scheduling, retorna undefined (sin cambios)
     * - endsAt debe ser estrictamente posterior a startsAt
     *
     * @param input - Datos de scheduling del request (todos opcionales)
     * @returns Payload validado o undefined si no hay cambios de scheduling
     * @throws BadRequestException si la combinación de campos es inválida
     */
    resolveUpdate(
        input: UpdateScheduleInput,
    ): Partial<ResolvedSchedulePayload> | undefined {
        const hasAnyStartField =
            input.startDate !== undefined ||
            input.startTime !== undefined ||
            input.timeZone !== undefined;

        const hasEndScheduleFlag = input.hasEndSchedule !== undefined;

        // Si no se envió ningún campo de scheduling, no hay cambios
        if (!hasAnyStartField && !hasEndScheduleFlag) {
            return undefined;
        }

        // Si se actualiza el inicio, validar que vengan los tres campos juntos
        if (hasAnyStartField) {
            if (
                input.startDate === undefined ||
                input.startTime === undefined ||
                input.timeZone === undefined
            ) {
                throw new BadRequestException(
                    'When updating schedule start, startDate, startTime and timeZone must all be provided',
                );
            }
        }

        // Si hasEndSchedule es true, validar que vengan endDate y endTime
        if (input.hasEndSchedule === true) {
            if (!input.endDate || !input.endTime) {
                throw new BadRequestException(
                    'endDate and endTime are required when hasEndSchedule is true',
                );
            }
        }

        try {
            const payload: Partial<ResolvedSchedulePayload> = {};

            // Actualizar inicio si se proporcionaron los campos
            if (hasAnyStartField) {
                payload.startsAt = composeScheduleDateTime(
                    input.startDate!,
                    input.startTime!,
                    input.timeZone!,
                );
                payload.timeZone = input.timeZone;

                // Si también se actualiza el fin, validarlo contra el nuevo inicio
                if (input.hasEndSchedule && input.endDate && input.endTime) {
                    payload.endsAt = composeScheduleDateTime(
                        input.endDate,
                        input.endTime,
                        input.timeZone!,
                    );

                    if (!isAfter(payload.endsAt, payload.startsAt)) {
                        throw new BadRequestException(
                            'End schedule must be after start schedule',
                        );
                    }
                }
            } else if (input.hasEndSchedule === false) {
                // Solo se envió hasEndSchedule: false para limpiar endsAt
                payload.endsAt = null;
            } else if (input.hasEndSchedule === true) {
                // Solo se actualiza el fin (sin cambiar el inicio)
                // Nota: en este caso no podemos validar contra startsAt porque
                // no lo tenemos aquí. La validación la hará el command handler
                // si es necesario comparar contra el evento existente.
                throw new BadRequestException(
                    'Cannot update end schedule without providing start schedule. Provide startDate, startTime and timeZone to update the complete schedule.',
                );
            }

            return payload;
        } catch (error) {
            // Si el error ya es BadRequestException, propagarlo
            if (error instanceof BadRequestException) {
                throw error;
            }

            // Convertir errores de conversión a BadRequestException
            throw new BadRequestException(
                `Invalid schedule: ${error.message}`,
            );
        }
    }
}
