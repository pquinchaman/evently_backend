import { decodeCursor, encodeCursor, TimelineCursor } from './timeline-cursor.util';

describe('timeline cursor', () => {
    const sample: TimelineCursor = {
        createdAt: '2026-05-23T18:32:11.421Z',
        id: '550e8400-e29b-41d4-a716-446655440000',
    };

    it('encodea y decodea preservando los valores', () => {
        const encoded = encodeCursor(sample);
        const decoded = decodeCursor(encoded);

        expect(decoded).toEqual(sample);
    });

    it('produce un string opaco url-safe (sin = + / )', () => {
        const encoded = encodeCursor(sample);

        expect(encoded).not.toMatch(/[+/=]/);
    });

    it('decodeCursor(undefined) → null', () => {
        expect(decodeCursor(undefined)).toBeNull();
    });

    it('decodeCursor(string vacío) → null', () => {
        expect(decodeCursor('')).toBeNull();
    });

    it('decodeCursor de un string no-base64 → null sin arrojar', () => {
        expect(decodeCursor('!!!not-base64!!!')).toBeNull();
    });

    it('decodeCursor de JSON válido pero sin keys esperadas → null', () => {
        const malformed = Buffer.from(JSON.stringify({ foo: 'bar' })).toString('base64url');

        expect(decodeCursor(malformed)).toBeNull();
    });

    it('decodeCursor de JSON con tipos incorrectos → null', () => {
        const wrongTypes = Buffer.from(
            JSON.stringify({ createdAt: 123, id: 'x' }),
        ).toString('base64url');

        expect(decodeCursor(wrongTypes)).toBeNull();
    });
});
