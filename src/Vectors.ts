export type Vector = [number, number];
export type AnyVector =
	| Vector
	| SettingsVector
	| ObjectVector<Record<keyof unknown, unknown>>;
export type SettingsVector = [
	number,
	number,
	{
		/** a number between 0 and 1 signifying the force or pressure of the current point */
		pressure?: number;
	}
];
export type ObjectVector<T extends Record<keyof unknown, unknown>> = {
	x: number;
	y: number;
	/** a number between 0 and 1 signifying the force or pressure of the current point */
} & T;
export class Vec2<T = unknown> {
	vec: Vector = [NaN, NaN];
	data?: T;
	constructor(x: number, y: number, data?: T) {
		if ((x !== 0 && !x && Number.isNaN(x)) || Number.isNaN(y)) {
			throw new Error("One of these arguments to Vec2 is not a number.");
		}
		this.vec[0] = x;
		this.vec[1] = y;
		this.data = data;
	}

	get x() {
		return this.vec[0];
	}
	get y() {
		return this.vec[1];
	}

	/** Create a single Vec2 like Array.from's api */
	static from<T extends Record<keyof unknown, unknown>>(
		numbers: [number, number, T?] | ObjectVector<T>
	): Vec2<T> {
		if (Array.isArray(numbers)) {
			return new Vec2(numbers[0], numbers[1], numbers[2]);
		} else {
			const { x, y, ...data } = numbers;
			return new Vec2<T>(x, y, data as unknown as T);
		}
	}

	/** Create a single Vec2 much like Array.of */
	static of<T extends Record<keyof unknown, unknown>>(
		x: number,
		y: number,
		data?: T
	): Vec2<T> {
		return new Vec2(x, y, data);
	}

	/** Allows you to define multiple Vec2s at once */
	static fromMany<T extends Record<keyof unknown, unknown>>(
		...vecs: ([number, number, T?] | ObjectVector<T>)[]
	) {
		return vecs.map(Vec2.from);
	}

	/** adds the two vectors and allows chaining of other Vec2 operations */
	addition(vec: Vec2): Vec2 {
		return Vec2.of(this.vec[0] + vec.vec[0], this.vec[1] + vec.vec[1]);
	}
	add = this.addition;
	["+"] = this.addition;

	/** adds the two vectors and allows chaining of other Vec2 operations */
	subtract(vec: Vec2): Vec2 {
		return Vec2.of(this.vec[0] - vec.vec[0], this.vec[1] - vec.vec[1]);
	}
	minus = this.subtract;
	subtraction = this.subtract;
	sub = this.subtract;
	["-"] = this.subtract;

	equals(vector: Vector | Vec2): boolean {
		return vector instanceof Vec2
			? this.vec[0] === vector.vec[0] && this.vec[1] === vector.vec[1]
			: this.vec[0] === vector[0] && this.vec[1] === vector[1];
	}
	eq = this.equals;

	/** multiplies the two vectors and allows chaining of other Vec2 operations */
	HadamardProduct(scalar: number | Vec2): Vec2 {
		const [part1, part2] =
			scalar instanceof Vec2 ? scalar.vec : [scalar, scalar];
		return Vec2.of(part1 * this.vec[0], part2 * this.vec[1]);
	}
	multiply = this.HadamardProduct;

	/** multiplies the two vectors and allows chaining of other Vec2 operations */
	exponentiate(scalar: number): Vec2 {
		return Vec2.of(this.vec[0] ** scalar, this.vec[1] ** scalar); //?
	}
	exponent = this.exponentiate;
	["^"] = this.exponentiate;
	["**"] = this.exponentiate;

	/** https://stackoverflow.com/a/10097279/2066736 */
	angleBetween(vector: Vec2): number {
		return Math.acos(
			this.dotProduct(vector) / (this.magnitude() * vector.magnitude())
		);
	}

	magnitude() {
		return Math.sqrt(this.vec[0] ** 2 + this.vec[1] ** 2);
	}
	getLength = this.magnitude;

	divide(vector: Vec2) {
		return Vec2.of(this.vec[0] / vector.vec[0], this.vec[1] / vector.vec[1]);
	}
	// aliases
	div = this.divide;
	division = this.divide;
	["/"] = this.divide;

	/** calculates the dot product of the two vectors */
	dotProduct(vector: Vec2): number {
		return vector.vec[0] * this.vec[0] + vector.vec[1] * this.vec[1];
	}

	// aliases
	["·"] = this.dotProduct;
	dot = this.dotProduct;

	reciprocate() {
		return Vec2.of(
			this.vec[0] === 0 ? 0 : 1 / this.vec[0],
			this.vec[1] === 0 ? 0 : 1 / this.vec[1]
		);
	}
	flip = this.reciprocate;

	/** Turns the Vec2 instance into  a Vector type instance [number, number] */
	toTuple(): Vector {
		return [this.vec[0], this.vec[1]];
	}
	toVector = this.toTuple;

	dist(vec: Vec2) {
		return Math.sqrt(
			(this.vec[0] - vec.vec[0]) ** 2 + (this.vec[1] - vec.vec[1]) ** 2
		);
	}

	manhattanDist(vec: Vec2) {
		return (
			Math.abs(this.vec[0] - vec.vec[0]) + Math.abs(this.vec[1] - vec.vec[1])
		);
	}

	toString() {
		return `Vec2(${this.vec[0]},${this.vec[1]})`;
	}
}
