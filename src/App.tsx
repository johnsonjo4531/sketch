import React from "react";
// import { interpret, AnyEventObject } from 'xstate';
// import { useMachine } from '@xstate/react';
// import { MyContext, paintMachine, ColorChoices, MyEvent } from './machine/paint.tsx';
// import { drawCanvas } from './sketch.ts';
import { Canvas } from "./Canvas";
import getStroke, { StrokeOptions } from "perfect-freehand";
import { getSvgPathFromStroke } from "./utils";
const { useState, useEffect } = React;
import intersection from "path-intersection";
import svgpath from "svgpath";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
	faE,
	faEraser,
	faUpDownLeftRight,
} from "@fortawesome/free-solid-svg-icons"; // <-- import styles to be used
import { VectorMathParser } from "./VectorMathParser";
import { ObjectVector, Vec2 } from "./Vectors";
import { useWindowDimensions } from "./hooks";
import { recursivelyFlattenTail } from "./vector_drawing";
import SVGO from "svgo/dist/svgo.browser.js";
// const sendColorChoice = (send: (event: any, payload?: any) => any) => (event: any) => send({type: "colorchoice", color: event?.target.id as ColorChoices});

const sendevent = (send: (event: any, payload?: any) => any) => (e) => send(e);
const sendTouchEvent = (send: (event: any, payload?: any) => any) => (e) => {
	e.preventDefault();
	e.stopPropagation();
	send(e);
	return false;
};

enum Mode {
	draw = "draw",
	move = "move",
	erase = "erase",
}

const Icons = {
	eraser: faEraser,
	move: faUpDownLeftRight,
};

type ColorChoice =
	| "primary"
	| "darkblue"
	| "lightblue"
	| "green"
	| "red"
	| "tomato"
	| "yellow"
	| "custom"
	| "eraser";
const getColorUnlessPrimary = (colorChoice: ColorChoice): string => {
	if (colorChoice === "primary") return "primary";
	const el = document.getElementById(colorChoice) as NonNullable<Element>;
	return (el as HTMLInputElement).value || getComputedStyle(el).backgroundColor;
};

const getColor = (colorChoice: string): string => {
	if (colorChoice === "primary") {
		const el = document.getElementById(colorChoice) as NonNullable<Element>;
		return (
			(el as HTMLInputElement).value || getComputedStyle(el).backgroundColor
		);
	}
	return colorChoice;
};

function scale(x: number, dimLength: number) {
	return (x / dimLength) * 100;
}

function unscale(x: number, dimLength: number) {
	return (x / 100) * dimLength;
}
const cache = new WeakMap<any, any>();
type Point = ObjectVector<{ pressure?: number }>;
// type PathVecState = {
// 	color: string;
// 	size: number;
// 	points: Vec2<{ pressure: number }>[];
// };
type PathState = {
	color: string;
	size: number;
	points: Point[];
};
const App = () => {
	// const canvas = React.useRef();
	const { height, width } = useWindowDimensions();
	const scaleDimless = React.useCallback(
		(x: number) => scale(x, width),
		[width]
	);
	const scaleWidth = React.useCallback((x: number) => scale(x, width), [width]);
	const scaleHeight = React.useCallback(
		(y: number) => scale(y, height),
		[height]
	);
	const [translate, setTranslate] = useState(new Vec2(0, 0));
	const transformX = (x: number) => scaleWidth(x) - translate.x;
	const transformY = (y: number) => scaleHeight(y) - translate.y;
	const untransformX = (x: number) => x + translate.x;
	const untransformY = (y: number) => y + translate.y;
	const [colorChoice, setColorChoice] = useState<ColorChoice>("primary");
	const [erasePoints, setErasePoints] = useState<
		{ x: number; y: number; pressure: number }[]
	>([]);
	const [mode, setMode] = useState<Mode>(Mode.draw);
	const [size, setSize] = useState(scaleDimless(12));
	const pointToVec2 = ({ x, y, pressure }: Point): Vec2<{ pressure }> =>
		new Vec2(x, y, { pressure });
	const vec2ToPoint = (vec2: Vec2<{ pressure: number }>): Point => ({
		x: vec2.x,
		y: vec2.y,
		pressure: vec2.data?.pressure ?? 0,
	});

	const [pathState, setPathState] = useState<PathState[]>([]);

	const options: StrokeOptions = {
		size,
		thinning: 0.5,
		smoothing: 0.5,
		streamline: 0.5,
		simulatePressure: false,
		easing: (t) => t,
		start: {
			taper: scaleDimless(0),
			easing: (t) => t,
			cap: true,
		},
		end: {
			taper: scaleDimless(25),
			easing: (t) => t,
			cap: true,
		},
	};

	function handlePointerDown(e) {
		e.target.setPointerCapture(e.pointerId);
		const x = transformX(e.pageX);
		const y = transformY(e.pageY);
		const pressure = e.pressure;
		if (mode === Mode.erase) {
			setErasePoints([
				{
					x,
					y,
					pressure,
				},
			]);
			return;
		} else if (mode === Mode.draw) {
			setPathState([
				...pathState,
				{
					points: [
						pointToVec2({
							x,
							y,
							pressure,
						}),
					],
					color: getColorUnlessPrimary(colorChoice),
					size,
				},
			]);
		} else if (mode === Mode.move) {
		}
	}

	function handlePointerMove(e: React.PointerEvent) {
		if (e.buttons !== 1) return;
		const x = transformX(e.pageX);
		const y = transformY(e.pageY);
		const pressure = e.pressure;
		if (mode === Mode.erase) {
			setErasePoints([
				...erasePoints,
				{
					x,
					y,
					pressure,
				},
			]);
			return;
		} else if (mode === Mode.draw) {
			const lastPathState = pathState[pathState.length - 1];
			setPathState([
				...pathState.slice(0, -1),
				{
					...lastPathState,
					points: [
						...lastPathState.points,
						pointToVec2({
							x,
							y,
							pressure,
						}),
					],
				},
			]);
		} else if (mode === Mode.move) {
			setTranslate(
				translate.add(
					new Vec2(scaleWidth(e.movementX), scaleHeight(e.movementY))
				)
			);
		}
	}

	function handlePointerUp(e: React.PointerEvent<SVGSVGElement>) {
		if (mode === Mode.erase) {
			setErasePoints([]);
			return;
		}
	}

	const paths: (PathState & { path: string })[] = React.useMemo(() => {
		const paths: (PathState & { path: string })[] = [];
		for (const state of pathState) {
			const { size, points } = state;
			const stroke = getStroke(points, { ...options, size });
			paths.push({
				...state,
				path: getSvgPathFromStroke(stroke),
			});
		}
		return paths;
	}, [pathState]);

	useEffect(() => {
		if (mode !== Mode.erase || erasePoints.length <= 1) {
			return;
		}
		const stroke = getStroke(erasePoints, options);
		const epath = getSvgPathFromStroke(stroke);
		const pState = pathState.filter((_pathState, i) => {
			const { path } = paths[i];
			return intersection(path, epath).length === 0;
		});

		if (paths.length !== pState.length) {
			setPathState(pState);
		}
	}, [mode, pathState, setPathState, erasePoints, options]);

	return (
		<>
			<svg
				onPointerUp={handlePointerUp}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				// height={height}
				// width={width}
				preserveAspectRatio="none"
				style={{ height: "100vh", width: "100vw" }}
				viewBox={`0 0 100 100`}
			>
				<g
					transform={`
          translate(${translate.x.toFixed(2)} ${translate.y.toFixed(2)})`}
				>
					{paths &&
						paths.map(({ path, color }, i) => (
							<path key={i} fill={getColor(color)} d={path} />
						))}
				</g>
			</svg>
			<div id="tools">
				<div id="tools-tray">
					<div id="pallete">
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "primary"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id as ColorChoice);
								e.preventDefault();
								e.stopPropagation();
								return false;
							}}
							id="primary"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "darkblue"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id as ColorChoice);
								e.preventDefault();
								e.stopPropagation();
								return false;
							}}
							id="darkblue"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "lightblue"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id as ColorChoice);
								e.preventDefault();
								e.stopPropagation();
								return false;
							}}
							id="lightblue"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "green"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id as ColorChoice);
								e.preventDefault();
								e.stopPropagation();
								return false;
							}}
							id="green"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "red"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id as ColorChoice);
								e.preventDefault();
								e.stopPropagation();
								return false;
							}}
							id="red"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "tomato"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id as ColorChoice);
								e.preventDefault();
								e.stopPropagation();
								return false;
							}}
							id="tomato"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "yellow"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id as ColorChoice);
								e.preventDefault();
								e.stopPropagation();
								return false;
							}}
							id="yellow"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "custom"}
							id="custom"
							style={{}}
							onClick={(e) => {
								for (const item of Array.from(e.currentTarget.children)) {
									if (item instanceof HTMLInputElement) {
										item.click();
									}
								}
								return false;
							}}
						>
							<input
								placeholder="color picker"
								type="color"
								className="colorchoice"
								data-selected={mode === Mode.draw && colorChoice === "custom"}
								style={{ opacity: 0 }}
								onChange={(e) => {
									(
										document.getElementById(
											"custom"
										) as NonNullable<HTMLElement>
									).style.background = e.currentTarget.value;
									setMode(Mode.draw);
									setColorChoice("custom");
								}}
							/>
						</div>
						<div className="colorchoice" id="eraser" />
					</div>
				</div>

				<button
					title="erase object"
					className={
						Mode.erase === mode ? "active btn btn-erase" : "btn btn-erase"
					}
					onClick={(e) => {
						setMode(mode === Mode.draw ? Mode.erase : Mode.draw);
						e.preventDefault();
						e.stopPropagation();
						return false;
					}}
				>
					<FontAwesomeIcon icon={Icons.eraser} /> Object
				</button>
				<button
					title="Erase"
					className={
						Mode.draw === mode && colorChoice === "eraser"
							? "active btn btn-erase"
							: "btn btn-erase"
					}
					onClick={(e) => {
						setMode(Mode.erase);
						setColorChoice("eraser");
						e.preventDefault();
						e.stopPropagation();
						return false;
					}}
				>
					<FontAwesomeIcon icon={Icons.eraser} />
				</button>
				<button
					title="Move"
					className={"btn"}
					onClick={(e) => {
						setMode(Mode.move);
					}}
				>
					<FontAwesomeIcon icon={Icons.move} />
				</button>
				<button
					className={"btn"}
					onClick={(e) => {
						setPathState([]);
						e.preventDefault();
						e.stopPropagation();
						return false;
					}}
				>
					Clear
				</button>
				<input
					placeholder="stroke size"
					type="range"
					min={scaleDimless(1)}
					max={scaleDimless(100)}
					step={scaleDimless(1)}
					value={size}
					onChange={(e) => {
						setSize(parseFloat(e.currentTarget.value));
					}}
				/>
			</div>
		</>
	);
};

export default App;
