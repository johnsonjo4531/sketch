import { DrawSettings, sketch, Settings } from "./vector_drawing";
import { Vec2 } from "./Vectors";

const sketcher = sketch(
	{
		draw(ctx, settings) {
			ctx.clearRect(0, 0, settings.dimensions[0], settings.dimensions[1]);
		},
		setup(ctx, settings) {},
		vectors: [],
	},
	DrawSettings({
		strokeStyle: "tomato",
		fillStyle: "tomato",
		lineJoin: "round",
		lineCap: "round",
		lineWidth: 15,
		// lineWidth: (ctx, settings) => Math.min(...Vec2.from(settings.dimensions)["*"](Vec2.from(settings.scale)).vec) * 0.01
	})
);

function getAnimationFrame() {
	return new Promise((res) => {
		requestAnimationFrame(res);
	});
}
let first = true;
let lastSketch = sketcher;

// const pathCache = new WeakMap<Drawable, Path2D>();
export const drawCanvas = async (state) => {
	if (state.matches("window.repaint")) {
		await getAnimationFrame();
		lastSketch
			.copyWith(
				Settings({
					fromOrigin: () => (vector) => vector,
					dimensions: [window.innerWidth, window.innerHeight],
					scale: (_, settings) => {
						const vec = Vec2.from(settings.dimensions as [number, number]);
						return [1, 1];
					},
				})
			)
			.draw();
	}
	if (
		state.matches("window.repaint") ||
		(state.changed && state.matches("pathtool.draw.drawing")) ||
		state.matches("drawing")
	) {
		const drawables = state.context.splines
			.map((splinePath) => [
				Settings({
					fromOrigin: () => (vector) => vector,
					dimensions: [window.innerWidth, window.innerHeight],
					scale: (_, settings) => {
						return [1, 1];
					},
				}),
				DrawSettings({
					fillStyle: "tomato",
					strokeStyle: "tomato",
					lineJoin: "round",
					lineCap: "round",
				}),
				splinePath,
				// DrawSettings({
				// 	fillStyle: "steelblue",
				// 	lineWidth: 5
				// }),
				// Points(...splinePath.vectors)
			])
			.flat();
		try {
			const newSketch = sketcher.copyWith(
				{
					draw(ctx, settings) {
						ctx.clearRect(0, 0, settings.dimensions[0], settings.dimensions[1]);
					},
					setup(ctx, settings) {},
					vectors: [],
				},
				...drawables
			);
			newSketch.prep();
			lastSketch = newSketch;
			await getAnimationFrame();
			newSketch.draw();
		} catch (err) {
			console.log(err);
		}

		first = false;
	}
};
