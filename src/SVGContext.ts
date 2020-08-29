// type F = CanvasRenderingContext2D["stroke"];
// type P = Path2D["moveTo"];

// export class NotImplementedError {
// 	name = "NotImplementedError";
// }

// function element (nodeName, attributes) {

// }

// /** A GenericCanvasPath internally using svg path syntax */
// export class GenericCanvas2DPath implements CanvasPath {
// 	/** Describes the path in terms of SVG */
// 	attrs: {d: string[]} = {d: []};
// 	constructor (path?: string) {
// 		this.attrs.d = path?.split(/\s+/).map(x => x.trim()).filter(x => x !== '').reduce((acc, x: string) => {
// 			if(/[a-zA-Z]+/.test(x)) {
// 				return acc.concat([String(x)]);
// 			} else {
// 				return acc.slice(0,-1).concat([acc[acc.length - 1] + ` ${x}`])
// 			}
// 		}, [] as string[]) ?? [];
// 	}
// 	arc(x: number, y: number, radius: number, startAngle: number, endAngle: number, anticlockwise?: boolean) {
// 		// this._d.push(`M ${x},${y}`, `A ${x},${y} ${},${},${} ${x},${y}`)
// 		throw new NotImplementedError();
// 	};
// 	arcTo(x1: number, y1: number, x2: number, y2: number, radius: number) { throw new NotImplementedError(); };
// 	bezierCurveTo(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number) { throw new NotImplementedError(); };
// 	ellipse(x: number, y: number, radiusX: number, radiusY: number, rotation: number, startAngle: number, endAngle: number, anticlockwise?: boolean) { throw new NotImplementedError(); };
// 	closePath() { this.attrs.d.push('Z') };
// 	lineTo(x: number, y: number) { this.attrs.d.push(`L ${x},${y}`) };
// 	moveTo(x: number, y: number) { this.attrs.d.push(`M ${x},${y}`)};
// 	quadraticCurveTo(cpx: number, cpy: number, x: number, y: number) { throw new NotImplementedError(); }
// 	rect(x: number, y: number, w: number, h: number) { throw new NotImplementedError(); }
// }

// // https://html.spec.whatwg.org/multipage/canvas.html#2dcontext
// // type ISVGContext = CanvasState & CanvasTransform & CanvasCompositing & CanvasImageSmoothing & CanvasFillStrokeStyles & CanvasShadowStyles & CanvasFilters & CanvasRect & CanvasFilters & CanvasRect & CanvasDrawPath & CanvasUserInterface & CanvasText & CanvasDrawImage & CanvasImageData & CanvasPathDrawingStyles & CanvasPath;
// type ICanvasStateItem = {
// 	transformation: 
// };
// type ISVGContext = CanvasDrawPath & CanvasPathDrawingStyles & CanvasState
// export class SVGContext implements ISVGContext {
// 	// A stack of drawing states
// 	canvasStates: ICanvasStateItem = []
// 	context: ICanvasStateItem = {
// 		transformation: new DOMMatrix([1,0,0,1]),
// 	};
// 	currentDefaultPath: GenericCanvas2DPath = new GenericCanvas2DPath();
// 	constructor (SvgElement: SVGElement) {

// 	}

// 	restore () {
// 		const context = this.canvasStates.pop();
// 		if(context) {
// 			this.context = context;
// 		}
// 	}

// 	save () {
// 		return this.canvasStates.push(Object.assign({}, this.context));
// 	}

// 	/** CanvasPathDrawingStyles */
// 	lineWidth = 1;
// 	lineCap: CanvasLineCap = "butt";
// 	lineJoin: CanvasLineJoin = "miter";
// 	miteLimit = 10;

// 	setLineDash (segments: number[]) {
// 		throw new NotImplementedError();
// 	}

// 	getLineDash (): number[] {
// 		throw new NotImplementedError();
// 	}

// 	beginPath () {
// 		this._drawingPath = true;
// 	}

// 	moveTo (x: number, y: number) {
// 		if(this._drawingPath) {
// 			this._d.push(`M ${x},${y}`);
// 		}
// 	}

// 	stroke (SVGPath2D) {
// 		SVGPath2D(path?.addPath)
// 	}


// }
