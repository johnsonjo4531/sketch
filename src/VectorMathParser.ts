// Most all credit goes to this excellent stackoverflow answer: https://stackoverflow.com/a/23326544/2066736
import Lexer from "lex";
import { Vector, Vec2 } from "./Vectors";

function Parser(
	_table: Record<
		string,
		{ precedence: number; associativity: "left" | "right" }
	>
) {
	return function (input) {
		var length = input.length,
			table = _table,
			output: any[] = [],
			stack: any[] = [],
			index = 0;

		while (index < length) {
			var token = input[index++];

			switch (token) {
				case "(":
					stack.unshift(token);
					break;
				case ")":
					while (stack.length) {
						var token = stack.shift();
						if (token === "(") break;
						else output.push(token);
					}

					if (token !== "(") throw new Error("Mismatched parentheses.");
					break;
				default:
					if (table.hasOwnProperty(token)) {
						while (stack.length) {
							var punctuator = stack[0];

							if (punctuator === "(") break;

							var operator = table[token],
								precedence = operator.precedence,
								antecedence = table[punctuator].precedence;

							if (
								precedence > antecedence ||
								(precedence === antecedence &&
									operator.associativity === "right")
							)
								break;
							else output.push(stack.shift());
						}

						stack.unshift(token);
					} else output.push(token);
			}
		}

		while (stack.length) {
			var token: any = stack.shift();
			if (token !== "(") output.push(token);
			else {
				throw new Error("Mismatched parentheses.");
			}
		}

		return output;
	};
}

var lexer = new Lexer();

lexer.addRule(/\s+/, function () {
	/* skip whitespace */
});

lexer.addRule(/[a-zA-Z]+\d*/, function (lexeme) {
	return lexeme; // symbols
});

lexer.addRule(/\-?\d+(?:\.\d+)?/, function (lexeme) {
	return parseFloat(lexeme); // symbols
});

lexer.addRule(/[\(\+\-\*\^\/\)]/, function (lexeme) {
	return lexeme; // punctuation (i.e. "(", "+", "-", "*", "/", "^", ")")
});

const factor = Object.freeze({
	precedence: 2,
	associativity: "left" as "left",
});

var term = {
	precedence: 1,
	associativity: "left" as "left",
};

const exponent = {
	precedence: 3,
	associativity: "left" as "left",
};

var parser = Parser({
	"+": term,
	"-": term,
	"*": factor,
	"/": factor,
	"^": exponent,
});

function parse(input) {
	lexer.setInput(input);
	var tokens: any[] = [],
		token;
	while ((token = lexer.lex())) tokens.push(token);
	return parser(tokens);
}

var operator = {
	"+": function (A: Vec2, B: Vec2): Vec2 | number {
		let result;
		if (A instanceof Vec2 && B instanceof Vec2) {
			result = A["+"](B);
		} else if (typeof A === "number" && typeof B === "number") {
			result = A + B;
		} else {
			throw new Error(
				`VectorMathParser Error: Cannot add A and B. A and B must be of same type. Values of A and B follow A=${A}, B=${B}`
			);
		}
		if (!result) throw new Error("Undefined VectorMathParser");

		return result;
	},
	"-": function (A: Vec2 | number, B: Vec2 | number): Vec2 | number {
		let result;
		if (A instanceof Vec2 && B instanceof Vec2) {
			result = A["-"](B);
		} else if (typeof A === "number" && typeof B === "number") {
			result = A + B;
		} else {
			throw new Error(
				`VectorMathParser Error: Cannot subtract A and B. A and B must be of same type. Values of A and B follow A=${A}, B=${B}`
			);
		}

		if (!result) throw new Error("Undefined VectorMathParser");

		return result;
	},
	//
	"*": function (a: Vec2 | number, _b: Vec2 | number): Vec2 | number {
		let result;
		const A = a instanceof Vec2 ? a : _b;
		const b = a instanceof Vec2 ? _b : a;
		if (A instanceof Vec2 && (typeof b === "number" || b instanceof Vec2)) {
			result = A.HadamardProduct(b);
		} else if (typeof A === "number" && typeof b === "number") {
			const a = A;
			result = a * b;
		}

		if (!result) throw new Error("Undefined VectorMathParser" + a + _b);

		return result;
	},
	"/": function (A: Vec2 | number, B: Vec2 | number): Vec2 | number {
		let result;
		if (A instanceof Vec2 && typeof B === "number") {
			const b = B;
			return A instanceof Vec2 ? A.HadamardProduct(1 / b) : A / b;
		} else if (typeof A === "number" && B instanceof Vec2) {
			const a = A;
			return B.reciprocate().HadamardProduct(a);
		} else if (typeof A === "number" && typeof B === "number") {
			const [a, b] = [A, B];
			return a / b;
		} else {
			throw new Error("Cannot divide two vectors!");
			// return A["/"](B);
		}

		if (!result) throw new Error("Undefined VectorMathParser");

		return result;
	},
	"^": function (A: Vec2, b: number): Vec2 {
		const result = A["^"](b);

		if (!result) throw new Error("Undefined VectorMathParser");

		return result;
	},
};

// There's only a limited number of expressions let's memoize them all!!
const parsedExpressionMemo = new Map<string, ReturnType<typeof parse>>();
export function VectorMathParser(
	expression: string,
	context: Record<string, Vec2 | number>,
	{ memoizeValues = false } = {}
): Vec2 | number {
	if (!parsedExpressionMemo.has(expression)) {
		parsedExpressionMemo.set(expression, parse(expression));
	}
	const stack: (Vec2 | number)[] = [];
	parsedExpressionMemo.get(expression)?.forEach(function (c) {
		switch (c) {
			case "+":
			case "-":
			case "*":
			case "/":
			case "^":
				var b = stack.pop() as any; //?
				var a = stack.pop() as any; //?
				stack.push((operator[c] as any)(a, b));
				break;
			default:
				// pass unknown symbols to context or assume the lexer has converted them to numbers.
				stack.push(context.hasOwnProperty(c) ? context[c] : c);
		}
	});
	const value: Vec2 | number = stack.pop() as Vec2 | number;
	return value;
}

String(
	VectorMathParser(
		`((1.0 - tension) *
(p2 - p1 + t12 * ((p3 - p2) / t23 - (p3 - p1) / (t12 + t23))))`,
		{
			p0: Vec2.from([698, 130]),
			p1: Vec2.from([694, 129]),
			p2: Vec2.from([691, 128]),
			p3: Vec2.from([688, 127]),
			t01: 2,
			t12: 3,
			t23: 3,
			alpha: 1,
			tension: 0,
		}
	)
); //?
