import { Vec2, Vector, AnyVector, SettingsVector } from "./Vectors";
import { VectorMathParser } from "./VectorMathParser";

/** https://en.wikipedia.org/wiki/Linear_interpolation#Programming_language_support */
function lerp(
	lowerbound: number,
	upperbound: number,
	unitIntervalLocation: number
) {
	return (
		(1 - unitIntervalLocation) * lowerbound + unitIntervalLocation * upperbound
	);
}

/**Table2.1  Some classes The author invented for drawing with his draw
function.
Class

Constructor example

Description

Segment
Segment(start,end)
Draws a line segment from the start to the vector end. */
export function Segment(start: Vector, end: Vector): Drawable {
	return Object.freeze({
		draw(ctx, settings) {
			const { finalVector } = settings;
			ctx.beginPath();
			ctx.moveTo(...finalVector(start, settings));
			ctx.lineTo(...finalVector(end, settings));
			ctx.stroke();
		},
		setup() {},
		vectors: [start, end],
	});
}

/** Catmull-Rom Spline
 * Computed using this: https://qroph.github.io/2018/07/30/smooth-paths-using-catmull-rom-splines.html
 *
 * @param t a number between 0 and 1 representing the point to obtain between point 1 and point 2
 * @param alpha a number between 0 and 1  when 0 the curve is the uniform Catmull-Rom spline when 0.5 it's the centripital variant and when 1 it's the chordal.
 * @param p0 point 0
 * @param p1 point 1
 * @param p2 point 2
 * @param p3 point 3
 */
export function CatRomSpline(
	_p0: Vector,
	_p1: Vector,
	_p2: Vector,
	_p3: Vector,
	alpha: number = 0.5,
	tension = 0
): (t: number) => Vec2 {
	const [p0, p1, p2, p3] = Vec2.fromMany(_p0, _p1, _p2, _p3);
	const t01 = Math.pow(p0.dist(p1), alpha);
	const t12 = Math.pow(p1.dist(p2), alpha);
	const t23 = Math.pow(p2.dist(p3), alpha);

	const context = { p0, p1, p2, p3, t01, t12, t23, alpha, tension };

	const m1: Vec2 = VectorMathParser(
		`((1.0 - tension) * (p2 - p1 + t12 * ((p1 - p0) / t01 - (p2 - p0) / (t01 + t12))))`,
		context
	) as Vec2;
	const m2: Vec2 = VectorMathParser(
		`((1.0 - tension) *
		(p2 - p1 + t12 * ((p3 - p2) / t23 - (p3 - p1) / (t12 + t23))))`,
		context
	) as Vec2;

	const updatedContext = { ...context, m1, m2 };
	const a = VectorMathParser(`2.0 * (p1 - p2) + m1 + m2`, updatedContext),
		b = VectorMathParser(`-3.0 * (p1 - p2) - m1 - m1 - m2`, updatedContext),
		c = m1,
		d = p1;

	return (t: number) =>
		VectorMathParser(
			`
			a * t * t * t +
			b * t * t +
			c * t +
			d
		`,
			{
				a,
				b,
				c,
				d,
				t,
			}
		) as Vec2;
}

// function CatmullRomSplineChain(
// 	vectors: Vector[],
// 	alpha = 1,
// 	tension = 0,
// 	precision = 10
// ) {
// 	const vecs = vectors.slice();
// 	if (vectors.length === 2) {
// 		// put the same start and endpoints
// 		vecs.splice(0, 0, vecs[0].slice() as [number, number]);
// 		vecs.splice(
// 			vecs.length - 1,
// 			0,
// 			vecs[vecs.length - 1].slice() as [number, number]
// 		);
// 	}
// 	if (vectors.length === 3) {
// 		// put the same start point again
// 		vecs.splice(0, 0, vecs[0]);
// 	}
// 	// repeat the start and end points because only the second and third points will be drawn in each group of 4.
// 	if (vecs.length > 1) {
// 		vecs.splice(0, 0, vecs[0].slice() as [number, number]);
// 		vecs.splice(
// 			vecs.length - 1,
// 			0,
// 			vecs[vecs.length - 1].slice() as [number, number]
// 		);
// 	}
// 	const vects: Vector[] = [];
// 	for (let i = 0; i < vecs.length - 3; ++i) {
// 		const computeCatRom = CatRomSpline(
// 			vecs[i],
// 			vecs[i + 1],
// 			vecs[i + 2],
// 			vecs[i + 3],
// 			alpha,
// 			tension
// 		);
// 		for (var t = 0; t < 1; t += 1 / precision) {
// 			const vect: [number, number] = computeCatRom(t).toTuple();
// 			vects.push(vect);
// 		}
// 	}
// 	return vects;
// }

function log(val: any) {
	console.log(val);
	return val;
}
/**
 * Theory from the following: https://stackoverflow.com/a/36036177/2066736
 * @param pathPoint1
 * @param pathPoint2
 * @param pathPoint3
 */
function getFlatness(pathPoint1: Vec2, pathPoint2: Vec2, pathPoint3: Vec2) {
	// return log(
	return (
		1 -
		pathPoint1
			.subtract(pathPoint2)
			.angleBetween(pathPoint3.subtract(pathPoint2)) /
			Math.PI
	);
	// );
}

/** Theory from the following: https://stackoverflow.com/a/36036177/2066736
 *
 * checks if a curve is too flat to continue subdividing the curve */
function hasFlatness(vec1: Vec2, vec2: Vec2, vec3: Vec2, flatness = 1 / 4) {
	const flat = getFlatness(vec1, vec2, vec3);
	return (
		vec1.dist(vec2) <= 1 ||
		vec2.dist(vec3) <= 1 ||
		Number.isNaN(flatness) ||
		flat <= flatness
	);
}

// function hasCloseness(
// 	vec1: Vec2,
// 	vec2: Vec2,
// 	closeness = 5 ** 2
// ) {
// 	return (
// 		vec1.dist(vec2) <= 1 ||
// 		vec1.dist(vec2) <= closeness
// 	);
// }

/** Recurse the spline space to add vector points to unflat spaces.
 *
 * @param computeSpline computes the spline given a t value which represents the point along the path of p1 and p2.
 * @param splitAt a value between 0 and 1 for compute splines t value
 */
function* recurseSplineSpace(
	computeSpline: (t: number) => Vec2,
	min: number,
	max: number,
	flatness: number
): Generator<Vector, void, void> {
	const mid = (max - min) / 2 + min;
	if (mid < min || max < min || mid > max || min < 0 || max > 1) {
		return undefined;
	}
	const [minVec2, maxVec2] = [computeSpline(min), computeSpline(max)];
	const midVec2 = computeSpline(mid);
	if (hasFlatness(minVec2, midVec2, maxVec2, flatness)) {
		// we have collected and yielded all the points we need
		return undefined;
	}

	yield* recurseSplineSpace(computeSpline, min, mid, flatness);
	yield midVec2.toTuple();
	yield* recurseSplineSpace(computeSpline, mid, max, flatness);
}

export const tail = <T>(arr: T[]): T | undefined => arr[arr.length - 1];
/** provide a positive distFromTail to determine how far from the tail to grab an element */
export const fromTail = <T>(arr: T[], distFromTail = 0): T | undefined =>
	(arr || [])[arr.length - 1 - distFromTail];

function* quadsInSequence<T>(arr: T[]): Generator<[T, T, T, T], void, void> {
	for (let i = 0; i < arr.length - 3; ++i) {
		yield [arr[i], arr[i + 1], arr[i + 2], arr[i + 3]];
	}
}

function* splineSequence(
	arr: [number, number][],
	alpha: number,
	tension: number
): Generator<[ReturnType<typeof CatRomSpline>, Vec2], void, void> {
	// yield [(t: number) => Vec2.from(arr[1] as Vector), undefined]
	for (const [first, second, third, last] of quadsInSequence(arr)) {
		const [f, s, t, l] = Vec2.fromMany(first, second, third, last);
		if (f.eq(s) || s.eq(t) || t.eq(l)) {
			continue;
		}
		yield [CatRomSpline(first, second, third, last, alpha, tension), f];
	}
	// yield [(t: number) => Vec2.from(tail(arr)), undefined];
}

function* pairsInSequence<T>(arr: T[]): Generator<[T, T], void, void> {
	for (let i = 0; i < arr.length - 1; i++) {
		yield [arr[i], arr[i + 1]];
	}
}

function* triplesInSequence<T>(arr: T[]): Generator<[T, T, T], void, void> {
	for (let i = 0; i < arr.length - 2; i++) {
		yield [arr[i], arr[i + 1], arr[i + 2]];
	}
}

export function recursivelyFlattenTail<T extends AnyVector>(
	knots: T[],
	flatness: number,
	distance
): T[] {
	let knotVecs: [Vec2, Vec2, Vec2] = knots
		.slice(-3)
		.map((x) =>
			Array.isArray(x) ? Vec2.from([x[0], x[1]]) : Vec2.from(x)
		) as [Vec2, Vec2, Vec2];
	let knotVecs2: [Vec2, Vec2, Vec2] = knots
		.slice(-4, -1)
		.map((x) =>
			Array.isArray(x) ? Vec2.from([x[0], x[1]]) : Vec2.from(x)
		) as [Vec2, Vec2, Vec2];
	if (
		// (knotVecs.length >= 3 &&
		// (hasCloseness(
		// 	knotVecs[0], knotVecs[1],
		// 	distance
		// ))  && (hasCloseness(
		// 	knotVecs[1], knotVecs[2],
		// 	distance
		// ))) ||
		knotVecs.length >= 3 &&
		knotVecs2.length >= 3 &&
		hasFlatness(knotVecs[0], knotVecs[1], knotVecs[2], flatness) &&
		hasFlatness(knotVecs2[0], knotVecs2[1], knotVecs2[2], flatness)
	) {
		// remove the previous last point and add the new one to create a flat line between the last three points.
		return knots.slice(0, -2).concat(knots.slice(-1) as T[]) as T[];
	} else {
		return knots;
	}
}

// function recursivelySeparatePoints(knots: Vector[], distance: number): Vector[] {
// 	let knotVecs: [Vec2, Vec2] = knots.slice(-3, -1).map(Vec2.from) as [Vec2, Vec2];
// 	if (

// 	) {
// 		console.log("HERE");
// 		// remove the previous last point and add the new one to create a flat line between the last three points.
// 		return knots.slice(0, -2).concat(knots.slice(-1) as Vector[]) as Vector[];
// 	} else {
// 		return knots;
// 	}
// }

// function* getAppropriateKnotsForCatRom(knots: Vector[]) {
// 	for (const [quads] of quadsInSequence(knots)) {
// 		yield knots
// 	}
// }

function* getVecsToLineTo(
	computeSpline: ReturnType<typeof CatRomSpline>,
	flatness: number
): Generator<Vector, void, void> {
	yield computeSpline(0).toTuple();
	if (
		hasFlatness(
			computeSpline(0),
			computeSpline(0.5),
			computeSpline(1),
			flatness
		)
	) {
		yield computeSpline(1).toTuple();
		return;
	}
	yield* recurseSplineSpace(computeSpline, 0, 1, flatness);
}

// /** http://scaledinnovation.com/analytics/splines/aboutSplines.html */
// export function Spline (ctx: CanvasRenderingContext2D, points: Vectors, t, closedCurve): Drawable {
// 	return {
// 		vectors,

// 	};
// }

export function Path2DDrawable(vectors: Vector[], path: Path2D): Drawable {
	return {
		vectors,
		draw(context, settings) {
			context.stroke(path);
		},
		setup() {},
	};
}
type IMemoedPath = {
	path: Path2D;
	drawSettings: Partial<DrawableSettings<CanvasRenderingContext2D>>;
};
export function CatmullRomSpline(
	knots: AnyVector[] = [],
	closestProximity: number = 5,
	flatness: number = 1 / 4,
	alpha: number = 0.5,
	tension: number = 0,
	drawSettings: Partial<
		DrawableSettings<CanvasRenderingContext2D>
	> | null = null,
	lastUsedKnot: Vec2 | null = null,
	memoedPaths: IMemoedPath[] = [],
	concats = []
): Drawable & {
	knots: AnyVector[];
	concat: (vector: AnyVector) => ReturnType<typeof CatmullRomSpline>;
	end: () => void;
} {
	let ended = false;
	return {
		vectors: knots as Vector[],
		end() {
			ended = true;
		},
		draw(context, settings) {
			if (drawSettings) {
				Object.assign(
					context,
					Object.fromEntries(
						Object.entries(drawSettings).map(([key, val]) => [
							key,
							typeof val === "function" ? (val as any)() : val,
						]) as any
					)
				);
			}
			if (ended) {
				memoedPaths.forEach((memoedPath) => {
					Object.assign(context, memoedPath.drawSettings);
					context.stroke(memoedPath.path);
				});
				return;
			}
			const { finalVector } = settings;
			const _knots = knots.slice();
			const index = knots
				.slice()
				.reverse()
				.findIndex((x: any) => (x[2]?.pressure ? true : false));
			let lineWidth = settings.lineWidth;
			if (index > -1) {
				lineWidth = lerp(
					settings.lineWidth * 0.1,
					settings.lineWidth,
					knots[knots.length - 1 - index][2]?.pressure ?? 0
				);
			}
			let newPath = new Path2D();
			if (knots.length === 0) {
				return;
			}
			if (_knots.length === 1) {
				// newPath.moveTo(...finalVector(_knots[0], settings));
				// newPath.lineTo(...finalVector(_knots[0], settings));
			}
			if (_knots.length >= 3) {
				const finalKnots = _knots.map((x) =>
					finalVector(
						Array.isArray(x)
							? (x.slice(0, 2) as Vector)
							: ([x.x, x.y] as Vector),
						settings
					)
				);
				let prevIndex = finalKnots.findIndex(
					(x) => Vec2.from(x).toString() === lastUsedKnot?.toString()
				);
				let prev = finalKnots[prevIndex + 1];
				newPath.moveTo(...prev);
				console.log(prev);
				for (const [computeSpline, firstKnot] of splineSequence(
					finalKnots.slice(prevIndex + 1),
					alpha,
					tension
				)) {
					for (const vec of getVecsToLineTo(computeSpline, flatness)) {
						newPath.lineTo(...(vec as [number, number]));
					}
					lastUsedKnot = firstKnot;
				}
			} else {
				// _knots.slice(0).map(x => finalVector(x, settings)).forEach(k => newPath.lineTo(...k));
			}
			// if(_knots.length >= 2) {
			// 	newPath.lineTo(...finalVector(tail(_knots), settings));
			// }
			// newPath.lineTo(...finalVector(tail(_knots), settings));
			memoedPaths.push({ path: newPath, drawSettings: { lineWidth } });
			memoedPaths.forEach((memoedPath) => {
				Object.assign(context, memoedPath.drawSettings);
				context.stroke(memoedPath.path);
			});
		},
		setup(ctx, settings) {
			concats.forEach((triggerConcat: (f: any, s: any) => void) =>
				triggerConcat(ctx, settings)
			);
			concats = [];
		},
		knots,
		concat(vector) {
			const _knots = recursivelyFlattenTail(
				knots.concat([vector]),
				flatness,
				closestProximity
			);
			return CatmullRomSpline(
				_knots,
				closestProximity,
				flatness,
				alpha,
				tension,
				drawSettings,
				lastUsedKnot,
				memoedPaths,
				concats
			);
		},
	};
}

/** Draws a path given vectors of points
 * @param vectors
 */
export function Path(...vectors: Vector[]): Drawable {
	const guid = Math.random();
	return Object.freeze({
		draw(ctx, settings) {
			const { finalVector, scale } = settings;
			if (vectors.length <= 1) {
				return;
			}
			ctx.beginPath();
			ctx.moveTo(...finalVector(vectors[0], settings));
			for (const point of vectors) {
				ctx.lineTo(...finalVector(point, settings));
			}
			ctx.stroke();
		},
		setup() {},
		vectors,
	});
}

/** Draws a polynomial from a given vector of sample points
 * For mathematical background see "A Programmer's Introduction to Mathematics" page 20
 * @param x
 * @param vectors
 */
function ComputePolynomial(x: number, vectors: Vector[]): number {
	return vectors.reduce(
		(sum, [x_i, y_i]) =>
			sum +
			y_i *
				vectors.reduce(
					(product, [x_j]) =>
						x_i === x_j ? product : (product * (x - x_j)) / (x_i - x_j),
					1
				),
		0
	);
}

/** Draws a polynomial curve through given points.
 * @param vectors
 */
export function Polynomial(...vectors: Vector[]): Drawable {
	return Object.freeze({
		draw(ctx, settings) {
			const { finalVector, scale } = settings;
			ctx.beginPath();
			ctx.moveTo(...finalVector(vectors[0], settings));
			for (
				let x = vectors[0][0], i = 0;
				x < vectors[vectors.length - 1][0];
				x = Math.min(
					x + 1,
					x + scale[0],
					x + (vectors[i] || [Infinity])[0],
					Math.ceil(
						x +
							Math.abs(vectors[vectors.length - 1][0] - vectors[0][0]) /
								scale[0]
					)
				)
			) {
				ctx.lineTo(
					...finalVector([x, ComputePolynomial(x, vectors)], settings)
				);
				i = vectors.findIndex(([x_i]) => x_i > x);
			}
			ctx.stroke();
		},
		setup() {},
		vectors,
	});
}

// /** Draws a derivative of a polynomial curve through given points.
//  * @param vectors
//  */
// export function Derivative(...vectors: Vector[]): Drawable {
//     return Object.freeze({
//         draw (ctx, settings) {
//             const { finalVector, scale } = settings;
//             ctx.save();
//             ctx.beginPath();
//             ctx.fillStyle = "tomato";
//             ctx.moveTo(...finalVector(vectors[0], settings));
//             for(let x = vectors[0][0], i = 0; x < vectors[vectors.length - 1][0]; x = Math.min(x + 1, x + scale[0], x + (vectors[i] || [Infinity])[0], Math.ceil(x + Math.abs(vectors[vectors.length -1][0] - vectors[0][0]) / scale[0]))) {
//                 ctx.lineTo(...finalVector([x, (ComputePolynomial(x + 0.001, vectors) - ComputePolynomial(x, vectors)) / (0.001)], settings));
//                 i = vectors.findIndex(([x_i]) => x_i > x);
//             }
//             ctx.stroke();
//             ctx.restore();
//         },
//         setup () {},
//         vectors,
//     })
// }

type Radians = number;

/**Arrow
Arrow(tip)
Arrow(tip, tail)
Draws an arrow from the origin to the tip vector, or from the tail vector to the head vector if a tail is specified.
 */
export function Arrow(tip: Vector, tail?: Vector): Drawable {
	if (!tail) {
		tail = [0, 0];
	}
	let segment: Drawable = Segment(tail, tip);
	let triangle: Drawable = Triangle(
		tip,
		[tip[0] - 0.25, tip[1] - 0.25],
		[tip[0] + 0.25, tip[1] - 0.25]
	);
	return Object.freeze({
		draw(ctx, settings) {
			segment.draw(ctx, settings);
			segment.draw(ctx, settings);
		},
		setup() {},
		vectors: [tail, tip],
	});
}

export function Triangle(
	point1: Vector,
	point2: Vector,
	point3: Vector
): Drawable {
	return Object.freeze({
		draw(ctx, settings) {
			const { finalVector } = settings;
			ctx.beginPath();
			(ctx.moveTo as any)(...finalVector(point1, settings));
			(ctx.lineTo as any)(...finalVector(point2, settings));
			(ctx.lineTo as any)(...finalVector(point3, settings));
			ctx.closePath();
			ctx.fill();
		},
		setup() {},
		vectors: [point1, point2, point3],
	});
}

export function Dimensions(dimensions: Vector): Drawable {
	return Object.freeze({
		draw() {},
		setup(_, settings, sketcher) {
			sketcher.configure({ dimensions });
		},
		vectors: [],
	});
}

export function Scale(scale: Vector): Drawable {
	return Object.freeze({
		draw() {},
		setup(_, settings, sketcher) {
			sketcher.configure({ scale });
		},
		vectors: [],
	});
}

export function Settings(
	settingsOverride: Partial<DrawableSettings<Settings>>
): Drawable {
	return Object.freeze({
		draw() {},
		setup(_, settings, sketcher) {
			sketcher.configure(
				Object.fromEntries(
					Object.entries(settingsOverride).map(([key, val]) => [
						key,
						typeof val === "function" ? val(_ as any, settings) : val,
					]) as any
				)
			);
		},
		vectors: [],
	});
}

type DrawableSettings<DrawableSettings> = {
	[K in keyof DrawableSettings]:
		| ((
				ctx: CanvasRenderingContext2D,
				settings: Settings
		  ) => DrawableSettings[K])
		| DrawableSettings[K];
};

/** Change settings on the CanvasRenderingContext2D by sending in an object.
 *
 * This is not expecting you to replace built in methods but for you to set settings which take a primitive.
 * @param ctxSettings
 */
export function DrawSettings(
	ctxSettings: Partial<DrawableSettings<CanvasRenderingContext2D>>
): Drawable {
	return Object.freeze({
		draw(ctx, settings) {
			const ctxSetters = Object.fromEntries(
				Object.entries(ctxSettings).map(([key, val]) => {
					return typeof val === "function"
						? [key, (val as any)(ctx, settings)]
						: [key, val];
				})
			);
			Object.assign(ctx, ctxSetters);
		},
		setup() {},
		vectors: [],
	});
}

/** Draws a default grid */
export function Grid(): Drawable {
	return Object.freeze({
		draw(ctx: CanvasRenderingContext2D, settings) {
			const {
				dimensions: [width, height],
			} = settings;
			for (let i = -width; i < width; i++) {
				Segment([i, -height], [i, height]).draw(ctx, settings);
			}
			for (let j = -height; j < height; j++) {
				Segment([-width, j], [width, j]).draw(ctx, settings);
			}
		},
		setup() {},
		vectors: [],
	});
}

export function Origin(
	computeOrigin: (settings: Settings) => [number, number],
	fromOrigin = (
		origin: Vector,
		vector: Vector,
		settings: Settings
	): [number, number] => [
		origin[0] + vector[0],
		settings.invertY ? origin[1] - vector[1] : origin[1] + vector[1],
	]
) {
	return (vector: Vector, settings: Settings) =>
		fromOrigin(computeOrigin(settings), vector, settings);
}
export interface Drawable {
	draw(ctx: CanvasRenderingContext2D, settings: Settings): void;
	setup(
		ctx: CanvasRenderingContext2D,
		settings: Settings,
		sketcher: ReturnType<typeof sketch>
	): void;
	vectors: Vector[];
}

/**Polygon
Polygon(*vectors)
A polygon whose vertices (corners) are represented by a list of vectors. */
export function Polygon(...vectors: Vector[]): Drawable {
	return Object.freeze({
		draw(ctx: CanvasRenderingContext2D, settings) {
			const { finalVector } = settings;
			ctx.beginPath();
			ctx.moveTo(...(finalVector(vectors[0], settings) as [number, number]));
			for (const vector of vectors.slice(1)) {
				ctx.lineTo(...(finalVector(vector, settings) as [number, number]));
			}
			ctx.closePath();
			ctx.fill();
		},
		setup() {},
		vectors,
	});
}

/** Points
    Points(*vectors)
    Represents a list of points (dots) to draw, one at each of the input vectors.
 */
export function Points(...vectors: Vector[]): Drawable {
	return Object.freeze({
		draw(ctx: CanvasRenderingContext2D, settings) {
			const { finalVector } = settings;
			for (const vector of vectors) {
				ctx.beginPath();
				const v = finalVector(vector, settings);
				ctx.arc(v[0], v[1], ctx.lineWidth, 0, 2 * Math.PI, true);
				// ctx.closePath();
				ctx.fill();
			}
		},
		setup() {},
		vectors,
	});
}

type Settings = {
	dimensions: Vector;
	invertY: boolean;
	scale: Vector;
	/** a number between 0 and 1. 0 is continuo */
	catmullRomAlpha: number;
	/** a number between 0 and 1 */
	catmullRomTension: number;
	catmullRomPrecision: number;
	fromOrigin(vector: Vector, settings: Settings): [number, number];
	getContext(): CanvasRenderingContext2D;
	transform(vector: Vector, settings: Settings): [number, number];
	finalVector(vector: Vector, settings: Settings): [number, number];
	lineWidth: number;
};

export function sketch(...drawables: Drawable[]) {
	const range = [
		drawables.reduce(
			(max, d) => Math.max(max, ...d.vectors.map(([x]) => Math.abs(x))),
			0
		),
		drawables.reduce(
			(max, d) => Math.max(max, ...d.vectors.map(([_x, y]) => Math.abs(y))),
			0
		),
	];
	const scale: Vector = [1, 1];
	const dimensions: Vector = [range[0] * 2, range[1] * 2];
	let settings: Settings = {
		dimensions,
		scale,
		lineWidth: 15,
		catmullRomAlpha: 1,
		catmullRomTension: 0,
		catmullRomPrecision: 50,
		invertY: true,
		fromOrigin: Origin(({ dimensions: [width, height] }) => [
			Math.floor(width / 2),
			Math.floor(height / 2),
		]),
		getContext() {
			const canvas: HTMLCanvasElement =
				(document.getElementById("canvas") as HTMLCanvasElement | undefined) ||
				(() => {
					throw new Error("Canvas with id of canvas does not exist in HTML!");
				})();
			canvas.width = window.innerWidth;
			canvas.height = window.innerHeight;
			return (
				canvas.getContext("2d", {
					desynchronized: true,
				}) ||
				(() => {
					throw new Error("Failed creating canvas context");
				})()
			);
		},
		transform(
			[x, y],
			{ dimensions: [width, height], scale: [scaleX, scaleY] }
		) {
			return [x * scaleX, y];
		},
		finalVector(vector: Vector, settings: Settings): [number, number] {
			const val = settings.transform(
				settings.fromOrigin(vector, settings),
				settings
			);
			return val;
		},
	};
	// settings.dimensions = [drawables.reduce((max, d) => Math.max(max, ...d.vectors.map((vector) => settings.finalVector(vector, settings)[0])), 0), drawables.reduce((max, d) => Math.max(max, ...d.vectors.map((vector) => settings.finalVector(vector, settings)[1])), 0)];
	function changeSettings(overriddenSettings: Partial<Settings>) {
		Object.assign(settings, {
			...overriddenSettings,
		});
	}

	let lastCanvas: CanvasRenderingContext2D | null = null;
	let drawnItems = new Set<Drawable>();
	const sketcher = Object.freeze({
		configure: changeSettings,
		settings,
		prep(): void {
			try {
				lastCanvas = sketcher.draw(
					new (global as any).OffscreenCanvas(
						settings.dimensions[0],
						settings.dimensions[1]
					).getContext("2d", {
						desynchronized: true,
					})
				);
			} catch (err) {
				const canvas = document.createElement("canvas");
				canvas.width = settings.dimensions[0];
				canvas.height = settings.dimensions[1];
				lastCanvas = sketcher.draw(
					canvas.getContext("2d", {
						descynchronized: true,
					}) as CanvasRenderingContext2D
				);
			}
			// draw on the offScreenCanvas (which doesn't do anything to the main canvas).
		},
		resize() {},
		clear() {
			lastCanvas = null;
			drawnItems.clear();
		},
		draw(ctx?: CanvasRenderingContext2D) {
			const _ctx: CanvasRenderingContext2D = ctx || settings.getContext();
			// _ctx.fillStyle = "#000";
			_ctx.lineWidth = settings.lineWidth;
			for (const drawable of drawables) {
				drawable.setup(_ctx, settings, sketcher);
			}

			if (lastCanvas && lastCanvas.canvas) {
				_ctx.drawImage(lastCanvas.canvas, 0, 0);
			}

			for (const drawable of drawables) {
				if (drawnItems.has(drawable)) {
					continue;
				} else {
					drawnItems.add(drawable);
				}
				drawable.draw(_ctx, settings);
			}

			return _ctx;
		},
		drawables,
		copyWith(...newDrawables: Drawable[]) {
			return sketch(...drawables, ...newDrawables);
		},
	});

	return sketcher;
}
