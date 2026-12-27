'use strict';

// Tokenizer + expression parser for Bullshit expression fragments.

function tokenize(src) {
  const toks = [];
  const n = src.length;
  let i = 0;
  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t') { i++; continue; }
    if (c === '"') {
      let j = i + 1;
      let buf = '';
      while (j < n && src[j] !== '"') {
        if (src[j] === '\\') {
          const nx = src[j + 1];
          if (nx === 'n') buf += '\n';
          else if (nx === 't') buf += '\t';
          else if (nx === '"') buf += '"';
          else if (nx === '\\') buf += '\\';
          else buf += nx === undefined ? '' : nx;
          j += 2;
        } else {
          buf += src[j];
          j++;
        }
      }
      if (j >= n) throw new Error('Unterminated string literal');
      toks.push({ type: 'STRING', value: buf });
      i = j + 1;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < n && /[0-9.]/.test(src[j])) j++;
      toks.push({ type: 'NUMBER', value: parseFloat(src.slice(i, j)) });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
      toks.push({ type: 'IDENT', value: src.slice(i, j) });
      i = j;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (['==', '!=', '<=', '>=', '**'].includes(two)) {
      toks.push({ type: 'OP', value: two });
      i += 2;
      continue;
    }
    if ('()[]{},+-*/%<>:'.includes(c)) {
      toks.push({ type: 'OP', value: c });
      i++;
      continue;
    }
    throw new Error(`Unexpected character '${c}'`);
  }
  toks.push({ type: 'EOF', value: null });
  return toks;
}

class ExprParser {
  constructor(tokens) {
    this.toks = tokens;
    this.pos = 0;
  }

  peek() { return this.toks[this.pos]; }

  next() { return this.toks[this.pos++]; }

  isOp(v) { const t = this.peek(); return t.type === 'OP' && t.value === v; }

  isIdent(v) { const t = this.peek(); return t.type === 'IDENT' && t.value === v; }

  expectOp(v) {
    if (!this.isOp(v)) throw new Error(`Expected '${v}'`);
    return this.next();
  }

  parse() {
    const node = this.parseOr();
    if (this.peek().type !== 'EOF') throw new Error('Unexpected trailing input');
    return node;
  }

  parseOr() {
    let left = this.parseAnd();
    while (this.isIdent('or')) {
      this.next();
      const right = this.parseAnd();
      left = { type: 'Bin', op: 'or', left, right };
    }
    return left;
  }

  parseAnd() {
    let left = this.parseNot();
    while (this.isIdent('and')) {
      this.next();
      const right = this.parseNot();
      left = { type: 'Bin', op: 'and', left, right };
    }
    return left;
  }

  parseNot() {
    if (this.isIdent('not')) {
      this.next();
      const expr = this.parseNot();
      return { type: 'Unary', op: 'not', expr };
    }
    return this.parseEquality();
  }

  parseEquality() {
    let left = this.parseRel();
    while (this.isOp('==') || this.isOp('!=')) {
      const op = this.next().value;
      const right = this.parseRel();
      left = { type: 'Bin', op, left, right };
    }
    return left;
  }

  parseRel() {
    let left = this.parseAdd();
    while (this.isOp('<') || this.isOp('>') || this.isOp('<=') || this.isOp('>=')) {
      const op = this.next().value;
      const right = this.parseAdd();
      left = { type: 'Bin', op, left, right };
    }
    return left;
  }

  parseAdd() {
    let left = this.parseMul();
    while (this.isOp('+') || this.isOp('-')) {
      const op = this.next().value;
      const right = this.parseMul();
      left = { type: 'Bin', op, left, right };
    }
    return left;
  }

  parseMul() {
    let left = this.parseUnary();
    while (this.isOp('*') || this.isOp('/') || this.isOp('%')) {
      const op = this.next().value;
      const right = this.parseUnary();
      left = { type: 'Bin', op, left, right };
    }
    return left;
  }

  parseUnary() {
    if (this.isOp('-')) {
      this.next();
      const expr = this.parseUnary();
      return { type: 'Unary', op: '-', expr };
    }
    return this.parsePow();
  }

  parsePow() {
    const base = this.parsePostfix();
    if (this.isOp('**')) {
      this.next();
      const exp = this.parseUnary();
      return { type: 'Bin', op: '**', left: base, right: exp };
    }
    return base;
  }

  parsePostfix() {
    let node = this.parsePrimary();
    for (;;) {
      if (this.isOp('[')) {
        this.next();
        if (this.isOp(':')) {
          this.next();
          let to = null;
          if (!this.isOp(']')) to = this.parseOr();
          this.expectOp(']');
          node = { type: 'Slice', base: node, from: null, to };
        } else {
          const first = this.parseOr();
          if (this.isOp(':')) {
            this.next();
            let to = null;
            if (!this.isOp(']')) to = this.parseOr();
            this.expectOp(']');
            node = { type: 'Slice', base: node, from: first, to };
          } else {
            this.expectOp(']');
            node = { type: 'Index', base: node, index: first };
          }
        }
      } else if (this.isOp('(')) {
        this.next();
        const args = [];
        if (!this.isOp(')')) {
          args.push(this.parseOr());
          while (this.isOp(',')) {
            this.next();
            args.push(this.parseOr());
          }
        }
        this.expectOp(')');
        node = { type: 'Call', callee: node, args };
      } else {
        break;
      }
    }
    return node;
  }

  parseDictKey() {
    const t = this.peek();
    if (t.type === 'STRING') { this.next(); return t.value; }
    if (t.type === 'IDENT') { this.next(); return t.value; }
    throw new Error('Expected a dictionary key');
  }

  parsePrimary() {
    const t = this.peek();
    if (t.type === 'NUMBER') { this.next(); return { type: 'Num', value: t.value }; }
    if (t.type === 'STRING') { this.next(); return { type: 'Str', value: t.value }; }
    if (t.type === 'IDENT') {
      if (t.value === 'aligned') { this.next(); return { type: 'Bool', value: true }; }
      if (t.value === 'blocked') { this.next(); return { type: 'Bool', value: false }; }
      if (t.value === 'tbd') { this.next(); return { type: 'Null' }; }
      this.next();
      return { type: 'Var', name: t.value };
    }
    if (t.type === 'OP' && t.value === '(') {
      this.next();
      const e = this.parseOr();
      this.expectOp(')');
      return e;
    }
    if (t.type === 'OP' && t.value === '[') {
      this.next();
      const items = [];
      if (!this.isOp(']')) {
        items.push(this.parseOr());
        while (this.isOp(',')) {
          this.next();
          items.push(this.parseOr());
        }
      }
      this.expectOp(']');
      return { type: 'List', items };
    }
    if (t.type === 'OP' && t.value === '{') {
      this.next();
      const entries = [];
      if (!this.isOp('}')) {
        for (;;) {
          const key = this.parseDictKey();
          this.expectOp(':');
          const value = this.parseOr();
          entries.push({ key, value });
          if (this.isOp(',')) { this.next(); continue; }
          break;
        }
      }
      this.expectOp('}');
      return { type: 'Dict', entries };
    }
    throw new Error('Unexpected token in expression');
  }
}

function parseExpr(src) {
  const toks = tokenize(src);
  const p = new ExprParser(toks);
  return p.parse();
}

function splitTopLevel(s) {
  const parts = [];
  let depth = 0;
  let cur = '';
  let inStr = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      cur += c;
      if (c === '\\') { cur += s[++i] || ''; }
      else if (c === '"') { inStr = false; }
      continue;
    }
    if (c === '"') { inStr = true; cur += c; continue; }
    if (c === '(' || c === '[' || c === '{') { depth++; cur += c; continue; }
    if (c === ')' || c === ']' || c === '}') { depth--; cur += c; continue; }
    if (c === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  if (cur.trim() !== '') parts.push(cur.trim());
  return parts;
}

module.exports = { parseExpr, splitTopLevel, tokenize, ExprParser };
