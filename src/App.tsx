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
import { Vec2 } from "./Vectors";
// const sendColorChoice = (send: (event: any, payload?: any) => any) => (event: any) => send({type: "colorchoice", color: event?.target.id as ColorChoices});

const sendevent = (send: (event: any, payload?: any) => any) => (e) => send(e);
const sendTouchEvent = (send: (event: any, payload?: any) => any) => (e) => {
	e.preventDefault();
	e.stopPropagation();
	send(e);
	return false;
};

enum Mode {
	erase = "erase",
	draw = "draw",
	move = "move",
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
const cache = new WeakMap<any, any>();
type PathState = { color: ColorChoice; translate: Vec2; size: number };
const App = () => {
	// const canvas = React.useRef();
	const [colorChoice, setColorChoice] = useState("primary");
	const [erasePoints, setErasePoints] = useState<
		{ x: number; y: number; pressure: number }[]
	>([]);
	const [colorChoices, setColorChoices] = useState<ColorChoice[]>([]);
	const [mode, setMode] = useState<Mode>(Mode.draw);
	const [sizes, setSizes] = useState([]);
	const [size, setSize] = useState(12);
	const [translate, setTranslate] = useState(new Vec2(0, 0));

	const [points, setPoints] = useState<
		{ x: number; y: number; pressure: number }[][]
	>([]);
	const [pathState, setPathState] = useState<PathState[]>([]);

	const options: StrokeOptions = {
		size,
		thinning: 0.5,
		smoothing: 0.5,
		streamline: 0.5,
		simulatePressure: true,
		easing: (t) => t,
		start: {
			taper: 0,
			easing: (t) => t,
			cap: true,
		},
		end: {
			taper: 25,
			easing: (t) => t,
			cap: true,
		},
	};

	function handlePointerDown(e) {
		e.target.setPointerCapture(e.pointerId);
		if (mode === Mode.erase) {
			setErasePoints([{ x: e.pageX, y: e.pageY, pressure: e.pressure }]);
			return;
		} else if (mode === Mode.draw) {
			setPoints([
				...points,
				[
					{
						x: e.pageX,
						y: e.pageY,
						pressure: e.pressure,
					},
				],
			]);
			setPathState([
				...pathState,
				{
					color: getColorUnlessPrimary(colorChoice),
					size,
					translate: [0, 0],
				},
			]);
		} else if (mode === Mode.move) {
		}
	}

	function handlePointerMove(e) {
		if (e.buttons !== 1) return;
		if (mode === Mode.erase) {
			setErasePoints([
				...erasePoints,
				{ x: e.pageX, y: e.pageY, pressure: e.pressure },
			]);
			return;
		} else if (mode === Mode.draw) {
			setPoints([
				...points.slice(0, -1),
				[
					...points.slice(-1)[0],
					{ x: e.pageX, y: e.pageY, pressure: e.pressure },
				],
			]);
		} else if (mode === Mode.move) {
			setTranslate(new Vec2(e.pageX, e.pageY).add(translate));
		}
	}

	function handlePointerUp(e) {
		if (mode === Mode.erase) {
			setErasePoints([]);
			return;
		}
	}

	const paths: (PathState & { path: string })[] = [];
	for (let i = 0; i < points.length; ++i) {
		const point = points[i];
		const size = pathState[i].size;
		const stroke = getStroke(point, { ...options, size });
		paths.push({
			...pathState[i],
			path: getSvgPathFromStroke(stroke),
		});
	}

	useEffect(() => {
		if (mode !== Mode.erase || erasePoints.length <= 1) {
			return;
		}
		const stroke = getStroke(erasePoints, options);
		const epath = getSvgPathFromStroke(stroke);
		const p = points.filter((_points, i) => {
			const { path } = paths[i];
			return intersection(path, epath).length === 0;
		});
		const pState = pathState.filter((_paths, i) => {
			const { path } = paths[i];
			return intersection(path, epath).length === 0;
		});

		if (points.length !== p.length) {
			setPoints(p);
			setPathState(pState);
		}
	}, [mode, points, setPoints, pathState, setPathState, erasePoints, options]);

	return (
		<>
			<svg
				onPointerUp={handlePointerUp}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				style={{ height: "100vh", width: "100vw" }}
			>
				{paths &&
					paths.map(({ path, color }, i) => (
						<path key={i} fill={getColor(color)} d={path} />
					))}
			</svg>
			<div id="tools">
				<div id="tools-tray">
					<div id="pallete">
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "primary"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id);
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
								setColorChoice(e.currentTarget.id);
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
								setColorChoice(e.currentTarget.id);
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
								setColorChoice(e.currentTarget.id);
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
								setColorChoice(e.currentTarget.id);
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
								setColorChoice(e.currentTarget.id);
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
								setColorChoice(e.currentTarget.id);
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
							style={{
								"touch-actions": "none",
							}}
							onClick={(e) => {
								e.currentTarget.children[0].click();
								e.preventDefault();
								e.stopPropagation();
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
					className={Mode.erase === mode ? "erasing" : ""}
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
						Mode.draw === mode && colorChoice === "eraser" ? "erasing" : ""
					}
					onClick={(e) => {
						setMode(Mode.draw);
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
					className={"clear"}
					onClick={(e) => {
						setMode(Mode.move);
					}}
				>
					<FontAwesomeIcon icon={Icons.move} />
				</button>
				<button
					className={"clear"}
					onClick={(e) => {
						setPoints([]);
						setColorChoices([]);
						setSizes([]);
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
					min={1}
					max={100}
					step={1}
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
