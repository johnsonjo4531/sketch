import React, { useLayoutEffect, useRef } from "react";
// import { interpret, AnyEventObject } from 'xstate';
// import { useMachine } from '@xstate/react';
// import { MyContext, paintMachine, ColorChoices, MyEvent } from './machine/paint.tsx';
// import { drawCanvas } from './sketch.ts';
import { Canvas } from "./Canvas";
import getStroke, { StrokeOptions } from "perfect-freehand";
import { expInterpolate, getSvgPathFromStroke, lerp } from "./utils";
const { useState, useEffect } = React;
import intersection from "path-intersection";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
	faEraser,
	faRotateLeft,
	faRotateRight,
	faUpDownLeftRight,
} from "@fortawesome/free-solid-svg-icons"; // <-- import styles to be used
import { ObjectVector, Vec2 } from "./Vectors";
import { useWindowDimensions } from "./hooks";
import { ReversableStack } from "./reversableAction";
import {
	FullGestureState,
	useDrag,
	useGesture,
	usePinch,
	useScroll,
} from "@use-gesture/react";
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
	undo: faRotateLeft,
	redo: faRotateRight,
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
	const el = document.getElementById(colorChoice);
	return el
		? (el as HTMLInputElement)?.value || getComputedStyle(el)?.backgroundColor
		: "white";
};

const getColor = (colorChoice: string): string => {
	if (colorChoice === "primary") {
		const el = document.getElementById(colorChoice);
		return el
			? (el as HTMLInputElement)?.value || getComputedStyle(el)?.backgroundColor
			: "white";
	}
	return colorChoice;
};

const MAX_DIMENSION = 10000;
function scale(x: number, dimLength: number) {
	return (x / dimLength) * MAX_DIMENSION;
}

function dimensionalScale(q: number) {
	return q * MAX_DIMENSION;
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
		(x: number) => dimensionalScale(x),
		[]
	);
	const [undoStack, setUndoStack] = useState(new ReversableStack());
	const [redoStack, setRedoStack] = useState(new ReversableStack());
	const [zoom, setZoom] = useState(1);
	const scaleWidth = React.useCallback((x: number) => scale(x, width), [width]);
	const scaleHeight = React.useCallback(
		(y: number) => scale(y, height),
		[height]
	);
	const [translate, setTranslate] = useState(new Vec2(0, 0));
	const transformX = (x: number) =>
		scaleWidth(x) - translate.x - (MAX_DIMENSION * (1 - zoom)) / 2;
	const transformY = (y: number) =>
		scaleHeight(y) - translate.y - (MAX_DIMENSION * (1 - zoom)) / 2;
	const [colorChoice, setColorChoice] = useState<ColorChoice>("primary");
	const [erasePoints, setErasePoints] = useState<
		{ x: number; y: number; pressure: number }[]
	>([]);
	const [mode, setMode] = useState<Mode>(Mode.draw);
	const [sizeRatio, setSizeRatio] = useState<number>(20);
	const xmax = MAX_DIMENSION / 2;
	const xmin = xmax * 0.005;
	const maxSizeRatio = 100;
	const size = expInterpolate(xmin, xmax, sizeRatio / maxSizeRatio);
	const pointToVec2 = ({ x, y, pressure }: Point): Vec2<{ pressure }> =>
		new Vec2(x, y, { pressure });
	const [pathState, setPathState] = useState<PathState[]>([]);

	const options: StrokeOptions = {
		size,
		thinning: 0.99,
		smoothing: 0.5,
		streamline: 0.5,
		simulatePressure: false,
		easing: (t) => t,
		start: {
			taper: 0,
			cap: true,
		},
		end: {
			taper: 0,
			cap: true,
		},
	};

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
			setUndoStack(
				undoStack.push({
					name: "erase",
					do() {
						setPathState(pState);
					},
					doReverse() {
						setPathState(pathState);
					},
					timeStamp: ReversableStack.currentTimeStamp(),
				})
			);
		}
	}, [mode, pathState, setPathState, erasePoints, options]);
	const [showSizing, setShowSizing] = useState<boolean>(false);

	useLayoutEffect(() => {
		const timeout = setTimeout(() => {
			setShowSizing(false);
		}, 1500);

		return () => clearTimeout(timeout);
	}, [showSizing]);
	function handleWheel(
		e: Omit<FullGestureState<"scroll">, "event"> & {
			event: UIEvent;
		}
	) {
		if (e.altKey) {
			console.log({ zoom });
			setZoom((zoom) =>
				Math.max(Math.min(zoom - lerp(0, 0.1, e.delta[1] / 50), 10), 0.1)
			);
			return;
		}
		setTranslate(
			translate.add(new Vec2(scaleWidth(-e.delta[0]), scaleHeight(-e.delta[1])))
		);
		e.event.preventDefault();
	}
	const ref = useRef<SVGSVGElement>(null);
	const bindGesture = useGesture(
		{
			onDrag: function handlePointerMove(e) {
				let m = mode;
				if (e.altKey) {
					m = Mode.move;
				}
				if (e.pinching) {
					setZoom(
						(zoom) => Math.max(Math.min(zoom + e.delta[1], width), 0.01) / width
					);
					return;
				}
				const x = lerp(
					0,
					MAX_DIMENSION / zoom,
					transformX(e.xy[0]) / MAX_DIMENSION
				);
				const y = lerp(
					0,
					MAX_DIMENSION / zoom,
					transformY(e.xy[1]) / MAX_DIMENSION
				);
				const pressure =
					(e.event as any)?.pressure === 0
						? (e.event as any)?.pointerType === "pen"
							? (e.event as any)?.pressure
							: 0.5
						: (e.event as any)?.pressure;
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
				} else if (m === Mode.draw) {
					setPathState((pathState) => [
						...pathState.slice(0, -1),
						{
							...pathState[pathState.length - 1],
							points: [
								...pathState[pathState.length - 1].points,
								{
									x,
									y,
									pressure,
								},
							],
						},
					]);
				} else if (m === Mode.move) {
					setTranslate(
						translate.add(
							new Vec2(scaleWidth(e.delta[0]), scaleHeight(e.delta[1]))
						)
					);
				}
			},
			onDragStart: function handlePointerDown(e) {
				let m = mode;
				if (e.altKey) {
					m = Mode.move;
				}
				const x = lerp(
					0,
					MAX_DIMENSION / zoom,
					transformX(e.xy[0]) / MAX_DIMENSION
				);
				const y = lerp(
					0,
					MAX_DIMENSION / zoom,
					transformY(e.xy[1]) / MAX_DIMENSION
				);
				const pressure = (e.event as any)?.pressure ?? 1;
				if (m === Mode.erase) {
					setErasePoints([
						{
							x,
							y,
							pressure,
						},
					]);
					return;
				} else if (m === Mode.draw) {
					setPathState((pathState) => [
						...pathState,
						{
							points: [
								{
									x,
									y,
									pressure,
								},
							],
							color: getColorUnlessPrimary(colorChoice),
							size,
						},
					]);
				} else if (m === Mode.move) {
				}
			},
			onDragEnd: function handlePointerUp(e) {
				if (mode === Mode.draw) {
					const pState = pathState.slice();
					setUndoStack(
						undoStack.push({
							name: Mode.draw,
							do() {
								setPathState(pState);
							},
							doReverse() {
								setPathState([...pState.slice(0, -1)]);
							},
							timeStamp: ReversableStack.currentTimeStamp(),
						})
					);
				} else if (mode === Mode.erase) {
					setErasePoints([]);
					return;
				}
			},
			onWheel: handleWheel,
		},
		{
			eventOptions: {
				passive: true,
			},
			target: ref,
		}
	);

	return (
		<>
			<svg
				ref={ref}
				// height={height}
				// width={width}
				width={width}
				height={height}
				preserveAspectRatio="none"
				style={{
					height: "100vh",
					width: "100vw",
					touchAction: "none",
				}}
				viewBox={`0 0 ${MAX_DIMENSION} ${MAX_DIMENSION}`}
			>
				<g
					style={
						{
							// transformBox: "fill-box",
							// transformOrigin: "center",
						}
					}
					transform={`translate(${(MAX_DIMENSION * (1 - zoom)) / 2} ${
						(MAX_DIMENSION * (1 - zoom)) / 2
					}) scale(${zoom})`}
				>
					{paths &&
						paths.map(({ path, color }, i) => (
							<path
								transform={`translate(${translate.x.toFixed(
									2
								)} ${translate.y.toFixed(2)})`}
								key={i}
								fill={getColor(color)}
								d={path}
							/>
						))}
				</g>
				{showSizing && (
					<circle
						style={{
							touchAction: "none",
							transition: "fill 0.1s",
						}}
						cx={MAX_DIMENSION - 10 - size / 2}
						cy={MAX_DIMENSION - 10 - size / 2}
						fill={getColor(getColorUnlessPrimary(colorChoice))}
						r={size / 2}
					/>
				)}
			</svg>
			<div id="tools">
				<div id="tools-tray">
					<input
						placeholder="stroke size"
						type="range"
						min={0.01}
						max={maxSizeRatio}
						step={0.01}
						value={sizeRatio}
						onChange={(e) => {
							setSizeRatio(parseFloat(e.currentTarget.value));
							setShowSizing(true);
						}}
					/>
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
					className={"btn" + (Mode.move === mode ? ` active` : "")}
					onClick={(e) => {
						setMode(Mode.move);
					}}
				>
					<FontAwesomeIcon icon={Icons.move} />
				</button>
				<button
					title="Undo"
					className={"btn"}
					onClick={(e) => {
						const action = undoStack.peek();
						action?.doReverse();
						setUndoStack(undoStack.pop());
						if (action) setRedoStack(redoStack.push(action));
					}}
				>
					<FontAwesomeIcon icon={Icons.undo} />
				</button>
				<button
					title="Redo"
					className={"btn"}
					onClick={(e) => {
						const action = redoStack.peek();
						action?.do();
						setRedoStack(redoStack.pop());
						if (action) setUndoStack(undoStack.push(action));
					}}
				>
					<FontAwesomeIcon icon={Icons.redo} />
				</button>
				<button
					className={"btn"}
					onClick={(e) => {
						const pState = pathState.slice();
						setUndoStack(
							undoStack.push({
								name: "clear",
								do() {
									setPathState([]);
								},
								doReverse() {
									setPathState(pState);
								},
								timeStamp: ReversableStack.currentTimeStamp(),
							})
						);
						setPathState([]);

						e.preventDefault();
						e.stopPropagation();
						return false;
					}}
				>
					Clear
				</button>
			</div>
		</>
	);
};

export default App;
