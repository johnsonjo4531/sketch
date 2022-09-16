export interface Reversable {
	doReverse: () => void;
	do: () => void;
	name: string;
	timeStamp: string;
}

class ImmutableStack<T> {
	#stack: T[] = [];

	constructor(items?: T[]) {
		this.#stack = items ?? [];
	}

	push(item: T) {
		return new ImmutableStack([...this.#stack, item]);
	}

	pop(): ImmutableStack<T> {
		return new ImmutableStack([...this.#stack.slice(0, -1)]);
	}

	peek(): T | undefined {
		return this.#stack[this.#stack.length - 1];
	}
}

export class ReversableStack {
	#stack!: ImmutableStack<Reversable>;

	constructor(stack?: ImmutableStack<Reversable>) {
		this.#stack = stack ?? new ImmutableStack();
	}
	push(item: Reversable): ReversableStack {
		return new ReversableStack(this.#stack.push(item));
	}
	pop(): ReversableStack {
		return new ReversableStack(this.#stack.pop());
	}
	peek(): Reversable | undefined {
		return this.#stack.peek();
	}
	doAction() {
		return this.peek()?.do();
	}
	doReverseAction() {
		return this.peek()?.doReverse();
	}
	static currentTimeStamp() {
		return new Date().toISOString();
	}
}
