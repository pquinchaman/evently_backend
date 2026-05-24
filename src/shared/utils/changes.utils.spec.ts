import { computeChanges } from './changes.utils';

interface SampleEntity {
    title: string;
    description: string | null;
    capacity: number;
    startsAt: Date;
    endsAt: Date | null;
    rsvpEnabled: boolean;
    internalNote: string;
}

const TRACKABLE: ReadonlyArray<keyof SampleEntity> = [
    'title',
    'description',
    'capacity',
    'startsAt',
    'endsAt',
    'rsvpEnabled',
];

function buildSample(overrides: Partial<SampleEntity> = {}): SampleEntity {
    return {
        title: 'Boda',
        description: 'Confirmar antes del 1 de noviembre',
        capacity: 100,
        startsAt: new Date('2026-11-15T22:00:00.000Z'),
        endsAt: null,
        rsvpEnabled: true,
        internalNote: 'no trackeable',
        ...overrides,
    };
}

describe('computeChanges', () => {
    it('retorna un map vacío cuando no hay cambios', () => {
        const before = buildSample();
        const after = buildSample();

        expect(computeChanges(before, after, TRACKABLE)).toEqual({});
    });

    it('detecta un cambio simple en string', () => {
        const before = buildSample({ title: 'Boda' });
        const after = buildSample({ title: 'Casamiento' });

        expect(computeChanges(before, after, TRACKABLE)).toEqual({
            title: { from: 'Boda', to: 'Casamiento' },
        });
    });

    it('detecta múltiples cambios en una sola pasada', () => {
        const before = buildSample({ title: 'Boda', capacity: 100 });
        const after = buildSample({ title: 'Casamiento', capacity: 150 });

        expect(computeChanges(before, after, TRACKABLE)).toEqual({
            title: { from: 'Boda', to: 'Casamiento' },
            capacity: { from: 100, to: 150 },
        });
    });

    it('ignora campos que no están en trackableFields', () => {
        const before = buildSample({ internalNote: 'foo' });
        const after = buildSample({ internalNote: 'bar' });

        expect(computeChanges(before, after, TRACKABLE)).toEqual({});
    });

    it('ignora campos ausentes del after (update parcial)', () => {
        const before = buildSample({ title: 'Boda' });
        const after: Partial<SampleEntity> = { capacity: 150 };

        expect(computeChanges(before, after, TRACKABLE)).toEqual({
            capacity: { from: 100, to: 150 },
        });
    });

    it('compara fechas por valor interno, no por referencia', () => {
        const sameInstant = '2026-11-15T22:00:00.000Z';
        const before = buildSample({ startsAt: new Date(sameInstant) });
        const after = buildSample({ startsAt: new Date(sameInstant) });

        expect(computeChanges(before, after, TRACKABLE)).toEqual({});
    });

    it('serializa fechas a ISO string en from/to', () => {
        const before = buildSample({
            startsAt: new Date('2026-11-15T22:00:00.000Z'),
        });
        const after = buildSample({
            startsAt: new Date('2026-11-20T22:00:00.000Z'),
        });

        expect(computeChanges(before, after, TRACKABLE)).toEqual({
            startsAt: {
                from: '2026-11-15T22:00:00.000Z',
                to: '2026-11-20T22:00:00.000Z',
            },
        });
    });

    it('trata null y undefined como equivalentes', () => {
        const before = buildSample({ endsAt: null });
        const after: Partial<SampleEntity> = { endsAt: undefined };

        expect(computeChanges(before, after, TRACKABLE)).toEqual({});
    });

    it('registra cambio cuando un campo nullable pasa de null a un valor', () => {
        const before = buildSample({ description: null });
        const after = buildSample({ description: 'nueva descripción' });

        expect(computeChanges(before, after, TRACKABLE)).toEqual({
            description: { from: null, to: 'nueva descripción' },
        });
    });

    it('registra cambio en boolean', () => {
        const before = buildSample({ rsvpEnabled: true });
        const after = buildSample({ rsvpEnabled: false });

        expect(computeChanges(before, after, TRACKABLE)).toEqual({
            rsvpEnabled: { from: true, to: false },
        });
    });

    it('normaliza undefined a null en from cuando aplica', () => {
        type Sparse = { name: string | undefined };
        const before: Sparse = { name: undefined };
        const after: Partial<Sparse> = { name: 'Pato' };

        expect(computeChanges(before, after, ['name'])).toEqual({
            name: { from: null, to: 'Pato' },
        });
    });

    it('respeta el orden de trackableFields en el resultado', () => {
        const before = buildSample({ title: 'A', capacity: 1 });
        const after = buildSample({ title: 'B', capacity: 2 });

        const result = computeChanges(before, after, TRACKABLE);

        expect(Object.keys(result)).toEqual(['title', 'capacity']);
    });
});
