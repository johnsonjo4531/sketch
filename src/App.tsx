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
}

type ColorChoice =
	| "primary"
	| "darkblue"
	| "lightblue"
	| "green"
	| "red"
	| "tomato"
	| "yellow"
	| "custom";
const getColor = (colorChoice: ColorChoice) => {
	const el = document.getElementById(colorChoice);
	return (el as HTMLInputElement).value || getComputedStyle(el).backgroundColor;
};
const cache = new WeakMap<any, any>();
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

	const [points, setPoints] = useState<
		{ x: number; y: number; pressure: number }[][]
	>([]);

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
		if (mode === Mode.erase) {
			e.target.setPointerCapture(e.pointerId);
			setErasePoints([{ x: e.pageX, y: e.pageY, pressure: e.pressure }]);
			return;
		}
		e.target.setPointerCapture(e.pointerId);
		setPoints([...points, [{ x: e.pageX, y: e.pageY, pressure: e.pressure }]]);
		setColorChoices([...colorChoices, colorChoice]);
		setSizes([...sizes, size]);
	}

	function handlePointerMove(e) {
		if (mode === Mode.erase) {
			if (e.buttons !== 1) return;
			setErasePoints([
				...erasePoints,
				{ x: e.pageX, y: e.pageY, pressure: e.pressure },
			]);
			return;
		}
		if (e.buttons !== 1) return;
		setPoints([
			...points.slice(0, -1),
			[
				...points.slice(-1)[0],
				{ x: e.pageX, y: e.pageY, pressure: e.pressure },
			],
		]);
	}

	function handlePointerUp(e) {
		if (mode === Mode.erase) {
			setErasePoints([]);
			return;
		}
	}

	const pathData = [];
	for (let i = 0; i < points.length; ++i) {
		const point = points[i];
		const size = sizes[i];
		const stroke = getStroke(point, { ...options, size });
		pathData.push(getSvgPathFromStroke(stroke));
	}

	useEffect(() => {
		if (mode !== Mode.erase || erasePoints.length <= 1) {
			return;
		}
		const stroke = getStroke(erasePoints, options);
		const epath = getSvgPathFromStroke(stroke);
		const p = points.filter((_point, i) => {
			const path = pathData[i];
			return intersection(path, epath).length === 0;
		});
		const c = colorChoices.filter((_color, i) => {
			const path = pathData[i];
			return intersection(path, epath).length === 0;
		});

		if (points.length !== p.length) {
			setPoints(p);
			setColorChoices(c);
		}
	}, [pathData, mode, points, setPoints, erasePoints]);

	return (
		<>
			<svg
				onPointerUp={handlePointerUp}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				style={{ height: "100vh", width: "100vw" }}
			>
				{pathData &&
					pathData.map((pathData, i) => (
						<path key={i} fill={getColor(colorChoices[i])} d={pathData} />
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
							}}
							id="primary"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "darkblue"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id);
							}}
							id="darkblue"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "lightblue"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id);
							}}
							id="lightblue"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "green"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id);
							}}
							id="green"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "red"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id);
							}}
							id="red"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "tomato"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id);
							}}
							id="tomato"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "yellow"}
							onPointerDown={(e) => {
								setMode(Mode.draw);
								setColorChoice(e.currentTarget.id);
							}}
							id="yellow"
						></div>
						<div
							className="colorchoice"
							data-selected={mode === Mode.draw && colorChoice === "custom"}
							id="custom"
						>
							<input
								type="color"
								className="colorchoice"
								data-selected={mode === Mode.draw && colorChoice === "custom"}
								style={{ opacity: 0 }}
								onChange={(e) => {
									setMode(Mode.draw);
									setColorChoice("custom");
									document.getElementById("custom").style.background =
										e.currentTarget.value;
								}}
							/>
						</div>
					</div>
				</div>

				<button
					className={Mode.erase === mode && "erasing"}
					onClick={(e) => {
						setMode(mode === Mode.draw ? Mode.erase : Mode.draw);
						e.preventDefault();
						e.stopPropagation();
						return false;
					}}
				>
					Erase
				</button>
				<button
					className={Mode.erase === mode && "erasing"}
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
					type="range"
					min={1}
					max={32}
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
