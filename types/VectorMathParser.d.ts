
declare module "lex" {
	class Lexer {
		lex():any;
		setInput(input: any): any;
		addRule(input: RegExp, cb: (lexeme: any) => any): void;
	};
	export default Lexer;
}
