import { Injectable } from '@nestjs/common';

/**
 * Servicio para la generación de slugs únicos de eventos.
 * 
 * Proporciona funcionalidad para:
 * - Normalizar títulos de eventos a formato slug
 * - Resolver colisiones de slugs mediante numeración automática
 * - Mantener la longitud dentro de límites de base de datos
 */
@Injectable()
export class EventSlugService {
    /**
     * Genera un slug base a partir de un título.
     * 
     * Aplica las siguientes transformaciones:
     * - Normaliza caracteres unicode (elimina acentos)
     * - Convierte a minúsculas
     * - Reemplaza espacios y caracteres especiales con guiones
     * - Elimina guiones duplicados y de los extremos
     * - Limita la longitud a 255 caracteres
     * 
     * @param title - Título del evento a convertir
     * @returns Slug base normalizado
     * 
     * @example
     * ```typescript
     * generateBaseSlug('Boda de Juan y María') // 'boda-de-juan-y-maria'
     * generateBaseSlug('Fiesta 2026!!!') // 'fiesta-2026'
     * ```
     */
    generateBaseSlug(title: string): string {
        return title
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim()
            .replace(/&/g, ' y ')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '')
            .substring(0, 255);
    }

    /**
     * Resuelve el siguiente slug disponible dado un slug base y una lista de slugs existentes.
     * 
     * Si el slug base no existe, lo retorna sin modificar.
     * Si existe, busca el siguiente número disponible y retorna `{baseSlug}-{numero}`.
     * 
     * @param baseSlug - Slug base generado a partir del título
     * @param existingSlugs - Lista de slugs ya existentes en la base de datos
     * @returns Slug único disponible
     * 
     * @example
     * ```typescript
     * resolveNextSlug('boda-juan-maria', []) // 'boda-juan-maria'
     * resolveNextSlug('boda-juan-maria', ['boda-juan-maria']) // 'boda-juan-maria-2'
     * resolveNextSlug('boda-juan-maria', ['boda-juan-maria', 'boda-juan-maria-2']) // 'boda-juan-maria-3'
     * ```
     */
    resolveNextSlug(baseSlug: string, existingSlugs: string[]): string {
        if (!existingSlugs.includes(baseSlug)) {
            return baseSlug;
        }

        const usedSuffixes = new Set<number>();

        for (const slug of existingSlugs) {
            if (slug === baseSlug) {
                usedSuffixes.add(1);
                continue;
            }

            const match = slug.match(
                new RegExp(`^${this.escapeRegExp(baseSlug)}-(\\d+)$`),
            );

            if (match) {
                usedSuffixes.add(Number(match[1]));
            }
        }

        let suffix = 2;
        while (usedSuffixes.has(suffix)) {
            suffix += 1;
        }

        return this.appendSlugSuffix(baseSlug, suffix);
    }

    /**
     * Añade un sufijo numérico al slug base, respetando el límite de 255 caracteres.
     * 
     * Si el slug base más el sufijo exceden 255 caracteres, trunca el slug base
     * para que el resultado final quepa en el límite.
     * 
     * @param baseSlug - Slug base
     * @param suffix - Número de sufijo a añadir
     * @returns Slug con sufijo añadido
     */
    private appendSlugSuffix(baseSlug: string, suffix: number): string {
        const suffixText = `-${suffix}`;
        const maxBaseLength = 255 - suffixText.length;

        return `${baseSlug.substring(0, maxBaseLength)}${suffixText}`;
    }

    /**
     * Escapa caracteres especiales de regex para uso seguro en expresiones regulares.
     * 
     * @param value - String a escapar
     * @returns String con caracteres especiales escapados
     */
    private escapeRegExp(value: string): string {
        return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
}
