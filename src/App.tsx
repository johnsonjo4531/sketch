import React from 'react';
import { interpret, AnyEventObject } from 'xstate';
import { useMachine } from '@xstate/react';
import { MyContext, paintMachine, ColorChoices, MyEvent } from './machine/paint.tsx';
import { drawCanvas } from './sketch.ts';
const {useState, useEffect} = React;


const sendColorChoice = (send: (event: any, payload?: any) => any) => (event: any) => send({type: "colorchoice", color: event?.target.id as ColorChoices});

const sendevent = (send: (event: any, payload?: any) => any) => e => send(e);
const sendTouchEvent = (send: (event: any, payload?: any) => any) => e => {
	e.preventDefault();
	e.stopPropagation();
	send(e)
	return false;
};

const App = () => {
	const canvas = React.useRef();
	const [machine, send] = useMachine(paintMachine);

	useEffect(() => {
		drawCanvas(machine);
	}, [machine])

	useEffect(() => {
		window.addEventListener('resize', () => send("repaint"));
		window.matchMedia("(prefers-color-scheme: dark)").addListener(
			() => send('repaint')
		);
	}, [])

	React.useRef(canvas);

	return (
		<>
			<canvas ref={canvas} id="canvas" style={{width: '100vw', height: '100vh'}}
				onMouseDown={sendevent(send)}
				onMouseMove={sendevent(send)}
				onMouseUp={sendevent(send)}
				onMouseOut={sendevent(send)}
				onTouchStart={sendTouchEvent(send)}
				onTouchEnd={sendTouchEvent(send)}
				onTouchCancel={sendTouchEvent(send)}
				onTouchMove={sendTouchEvent(send)}
			></canvas>
			<div id="tools-tray">
				<div id="tools">
					<div id="pallete">
						<div className="colorchoice" data-selected={machine.context.colorChoice === "primary"} onMouseUp={sendColorChoice(send)} onTouchEnd={sendColorChoice(send)} id="primary"></div>
						<div className="colorchoice" data-selected={machine.context.colorChoice === "darkblue"} onMouseUp={sendColorChoice(send)} onTouchEnd={sendColorChoice(send)} id="darkblue"></div>
						<div className="colorchoice" data-selected={machine.context.colorChoice === "lightblue"} onMouseUp={sendColorChoice(send)} onTouchEnd={sendColorChoice(send)} id="lightblue"></div>
						<div className="colorchoice" data-selected={machine.context.colorChoice === "green"} onMouseUp={sendColorChoice(send)} onTouchEnd={sendColorChoice(send)} id="green"></div>
						<div className="colorchoice" data-selected={machine.context.colorChoice === "red"} onMouseUp={sendColorChoice(send)} onTouchEnd={sendColorChoice(send)} id="red"></div>
						<div className="colorchoice" data-selected={machine.context.colorChoice === "redorange"} onMouseUp={sendColorChoice(send)} onTouchEnd={sendColorChoice(send)} id="redorange"></div>
						<div className="colorchoice" data-selected={machine.context.colorChoice === "yellow"} onMouseUp={sendColorChoice(send)} onTouchEnd={sendColorChoice(send)} id="yellow"></div>
						<input type="color" className="colorchoice" data-selected={machine.context.colorChoice === "custom"} onChange={sendColorChoice(send)} onInput={sendColorChoice(send) as any} id="custom"/>
					</div>
				</div>
			</div>
		</>
		);
}

export default App;
