// Turn the points returned from perfect-freehand into SVG path data.
const average = (a, b) => (a + b) / 2;

export function getSvgPathFromStroke(points) {
	const len = points.length;

	if (!len) {
		return "";
	}

	const first = points[0];
	let result = `M${first[0].toFixed(3)},${first[1].toFixed(3)}Q`;

	for (let i = 0, max = len - 1; i < max; i++) {
		const a = points[i];
		const b = points[i + 1];
		result += `${a[0].toFixed(3)},${a[1].toFixed(3)} ${average(
			a[0],
			b[0]
		).toFixed(3)},${average(a[1], b[1]).toFixed(3)} `;
	}

	result += "Z";

	return result;
}

export function lerp(a: number, b: number, t: number) {
	return a + t * (b - a);
}

export function expInterpolate(x1: number, x2: number, f: number) {
	return x2 ** f * x1 ** (1 - f);
}
