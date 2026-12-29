/* Erro com texto que pode ser mostrado para a pessoa */
export class Erro extends Error { constructor(st, code, message) { super(message); this.st = st; this.code = code; } }
