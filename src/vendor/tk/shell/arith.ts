// Small integer arithmetic evaluator for $(( ... )). No eval().
export function arith(expr: string, getVar: (name: string) => string): number {
  const toks = expr.match(/\d+|[A-Za-z_]\w*|\*\*|==|!=|<=|>=|&&|\|\||[-+*/%()<>!]/g) ?? [];
  let p = 0;
  const peek = () => toks[p];
  const next = () => toks[p++];
  const primary = (): number => {
    const t = next();
    if (t === undefined) throw new Error('syntax');
    if (t === '(') {
      const v = or();
      if (next() !== ')') throw new Error('syntax');
      return v;
    }
    if (t === '-') return -primary();
    if (t === '+') return primary();
    if (t === '!') return primary() ? 0 : 1;
    if (/^\d+$/.test(t)) return Number(t);
    if (/^[A-Za-z_]/.test(t)) {
      const v = getVar(t);
      const n = Number(v || 0);
      return Number.isFinite(n) ? Math.trunc(n) : 0;
    }
    throw new Error('syntax');
  };
  const pow = (): number => {
    const b = primary();
    if (peek() === '**') {
      next();
      return b ** pow();
    }
    return b;
  };
  const mul = (): number => {
    let v = pow();
    while (['*', '/', '%'].includes(peek())) {
      const op = next();
      const r = pow();
      if ((op === '/' || op === '%') && r === 0) throw new Error('division by 0');
      v = op === '*' ? v * r : op === '/' ? Math.trunc(v / r) : v % r;
    }
    return v;
  };
  const add = (): number => {
    let v = mul();
    while (['+', '-'].includes(peek())) v = next() === '+' ? v + mul() : v - mul();
    return v;
  };
  const cmp = (): number => {
    let v = add();
    while (['<', '>', '<=', '>=', '==', '!='].includes(peek())) {
      const op = next();
      const r = add();
      v = Number(op === '<' ? v < r : op === '>' ? v > r : op === '<=' ? v <= r : op === '>=' ? v >= r : op === '==' ? v === r : v !== r);
    }
    return v;
  };
  const and = (): number => {
    let v = cmp();
    while (peek() === '&&') {
      next();
      const r = cmp();
      v = Number(!!v && !!r);
    }
    return v;
  };
  const or = (): number => {
    let v = and();
    while (peek() === '||') {
      next();
      const r = and();
      v = Number(!!v || !!r);
    }
    return v;
  };
  const v = or();
  if (p < toks.length) throw new Error('syntax');
  return v;
}
