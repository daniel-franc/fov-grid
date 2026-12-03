import type { Projection } from './projection';
import { rectilinear } from './rectilinear';

/** Every projection the app offers, the default first. A new projection only needs an entry here. */
export const projections: readonly [Projection, ...Projection[]] = [rectilinear];

const projectionsById = new Map(projections.map((projection) => [projection.id, projection]));

export const projectionById = (id: string): Projection | undefined => projectionsById.get(id);
