import { createMachine, AnyEventObject, assign } from "xstate";
import { CatmullRomSpline } from "../vector_drawing.ts";
import { Vec2 } from "../Vectors.ts";
import { tail } from "../vector_drawing.ts";
import { Vector } from "../Vectors";

export type MyContext = {
	splines: ReturnType<typeof CatmullRomSpline>[];
	colorChoice: ColorChoices;
	// sortedVectors: Vector[];
};

export type ColorChoices = "primary"
| "darkblue"
| "lightblue"
| "green"
| "red"
| "redorange"
| "yellow"
| "custom";

const pushVector = assign<MyContext, AnyEventObject>({
	splines: ({ splines }: MyContext, { clientX, clientY, touches, changedTouches, targetTouches, pressure }: AnyEventObject) => {
		clientX = clientX || touches?.[0]?.clientX || changedTouches?.[0]?.clientX || targetTouches?.[0]?.clientX;
		clientY = clientY || touches?.[0]?.clientY || changedTouches?.[0]?.clientY || targetTouches?.[0]?.clientY;
		pressure = pressure || touches?.[0]?.force || changedTouches?.[0]?.force || targetTouches?.[0]?.force || 1;
		const lastPath = tail(splines);
		if (!lastPath) {
			throw new Error("Ooops!");
		}
		return splines
			.slice(0, -1)
			.concat(tail(splines).concat([clientX, clientY, {
				pressure
			}]));
	},
	// sortedVectors: ({ sortedVectors }, { clientX, clientY }) =>
	// 	sortedVectors.concat([[clientX, clientY]]).sort(([x1], [x2]) => x1 - x2),
});

const pushArray = assign<MyContext>({
	splines: ({ splines, colorChoice }) => splines.concat([CatmullRomSpline([], 10, 1/64, 1, 0, {
		strokeStyle: () => {
			const el = document.getElementById(colorChoice);
			return (el as HTMLInputElement).value || getComputedStyle(el).backgroundColor;
		}
	})]),
});

function minDistReq(minDist: number) {
	return function meetsMinDist(
		ctx: MyContext,
		{ clientX, clientY }: AnyEventObject
	) {
		return ctx.splines.length === 0 ||
			ctx.splines[ctx.splines.length - 1].vectors.length === 0
			? true
			: Vec2.from(ctx.splines.slice(-1)[0].vectors.slice(-1)[0] as [number, number]).dist(
					Vec2.of(clientX, clientY)
			  ) > minDist;
	};
}

export type MyEvent = AnyEventObject | {color: ColorChoices, type: 'colorchoice'};

export const paintMachine = createMachine<MyContext, MyEvent>({
	context: {
		splines: [],
		colorChoice: 'primary',
		// sortedVectors: [],
	},
	type: 'parallel',
	states: {
		pathtool: {
			initial: 'idle',
			states: {
				idle: {},
				draw: {
					initial: "waitingForNextPoint",
					entry: pushArray,
					states: {
						waitingForNextPoint: {
							on: {
								mousemove: {
									target: "drawing",
									actions: pushVector,
									// cond: minDistReq(10),
								},
								"touchmove": {
									target: "drawing",
									actions: pushVector,
									// cond: minDistReq(10),
								},
							},
						},
						drawing: {
							after: {
								[1000/144]: 'waitingForNextPoint'
							}
						},
					},
				}
			},
			on: {
				mousedown: "pathtool.draw",
				mouseup: "pathtool.idle",
				mouseout: "pathtool.idle",
				"touchstart": "pathtool.draw",
				"touchend": "pathtool.idle",
				"touchcancel": "pathtool.idle",
				'colorchoice': {
					actions: assign<MyContext, {color: ColorChoices, type: 'colorchoice'}>({
					colorChoice: (ctx, e) => {
						return e.color;
					}
				})
			}
			},
		},
		window: {
			initial: 'idle',
			states: {
				idle: {},
				repaint: {
					after: {
						[1000/144]: 'idle'
					}
				},
			},
			on: {
				repaint: "window.repaint",
			},
		}
	},
}, {
	actions: {
		pushVector,
		pushArray,
	}
});
