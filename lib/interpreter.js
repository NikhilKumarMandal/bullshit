'use strict';

const { BSError } = require('./errors');

class BList {
  constructor(items) { this.items = items; }
}

class FunctionValue {
  constructor(name, params, effect, body, closureScope) {
    this.name = name;
    this.params = params;
    this.effect = effect;
    this.body = body;
    this.closureScope = closureScope;
  }
}

class NativeFn {
  constructor(name, fn) { this.name = name; this.fn = fn; }
}

class ReturnSignal {
  constructor(value) { this.value = value; }
}

class BreakSignal {}

class Scope {
  constructor(parent) {
    this.vars = new Map();
    this.parent = parent;
  }

  declare(name, value) {
    this.vars.set(name, { value, state: 'alive' });
  }

  findBinding(name) {
    let s = this;
    while (s) {
      if (s.vars.has(name)) return s.vars.get(name);
      s = s.parent;
    }
    return null;
  }
}

function truthy(v) {
  return !(v === false || v === null || v === 0 || v === '');
}

function stringify(v) {
  if (v instanceof BList) return `[${v.items.map(stringify).join(', ')}]`;
  if (v === null || v === undefined) return 'tbd';
  if (v === true) return 'aligned';
  if (v === false) return 'blocked';
  return String(v);
}

const BUZZWORDS = [
  'synergize core competencies',
  'leverage best-in-class paradigms',
  'circle back on actionable insights',
  'move the needle on bandwidth',
  'operationalize thought leadership',
  'unlock stakeholder value',
  'double-click on the deliverables',
  'boil the ocean, then pivot',
];

const AI_ANSWERS = [
  '42, obviously',
  'yes, and also no',
  'it depends, probably not',
  'the cloud will handle it',
  'definitely blockchain',
  'according to my training data, tbd',
];

class Interpreter {
  constructor() {
    this.global = new Scope(null);
    this.secureStack = [];
    this.aliveLists = new Set();
    this.invoiceTotal = 0;
    this.currentLine = 0;
    this.out = (s) => process.stdout.write(s + '\n');
    this.installBuiltins();
  }

  installBuiltins() {
    const def = (name, fn) => this.global.declare(name, new NativeFn(name, fn));

    def('headcount', (args, line) => {
      const x = args[0];
      if (x instanceof BList) return x.items.length;
      if (typeof x === 'string') return x.length;
      throw new BSError(line, "Don't have the bandwidth");
    });

    def('onboard', (args, line) => {
      const [list, x] = args;
      if (!(list instanceof BList)) throw new BSError(line, "Don't have the bandwidth");
      list.items.push(x);
      return list;
    });

    def('layoff', (args, line) => {
      const [list] = args;
      if (!(list instanceof BList) || list.items.length === 0) throw new BSError(line, 'Hiring freeze');
      return list.items.pop();
    });

    def('ballpark', (args) => Math.round(args[0]));
    def('lowball', (args) => Math.floor(args[0]));
    def('estimate', (args) => args[0] * 3);
    def('vibes', () => Math.random());
    def('rebrand', (args) => stringify(args[0]));
    def('escalate', (args) => stringify(args[0]).toUpperCase() + '!!!');
    def('buzzword', () => BUZZWORDS[Math.floor(Math.random() * BUZZWORDS.length)]);

    def('ai', (args) => {
      this.invoiceTotal += 100 + Math.floor(Math.random() * 900);
      return AI_ANSWERS[Math.floor(Math.random() * AI_ANSWERS.length)];
    });

    def('hallucinate', (args) => {
      const x = args[0];
      if (typeof x === 'number') return x + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 5));
      if (typeof x === 'string') return x.split('').reverse().join('');
      if (typeof x === 'boolean') return !x;
      if (x instanceof BList) {
        const copy = x.items.slice().reverse();
        const l = new BList(copy);
        this.aliveLists.add(l);
        return l;
      }
      return 'definitely not tbd';
    });

    def('invoice', () => this.invoiceTotal);
    def('clutter', () => this.aliveLists.size);
  }

  run(statements) {
    this.execBlock(statements, this.global);
  }

  execBlock(statements, scope) {
    for (const stmt of statements) this.execStmt(stmt, scope);
  }

  checkAlive(binding, line) {
    if (binding.state === 'ghost') throw new BSError(line, 'Was let go, ghost employee');
    if (binding.state === 'moved') throw new BSError(line, 'Was handed over');
  }

  execStmt(stmt, scope) {
    this.currentLine = stmt.line;
    switch (stmt.type) {
      case 'Leverage': {
        const v = this.evalExpr(stmt.value, scope);
        scope.declare(stmt.name, v);
        return;
      }
      case 'Pivot': {
        const value = this.evalExpr(stmt.value, scope);
        if (stmt.target.type === 'Var') {
          const binding = scope.findBinding(stmt.target.name);
          if (!binding) throw new BSError(stmt.line, "You can't pivot");
          this.checkAlive(binding, stmt.line);
          binding.value = value;
        } else {
          const { listObj, idx } = this.resolveIndexTarget(stmt.target, scope, stmt.line);
          listObj.items[idx] = value;
        }
        return;
      }
      case 'Announce': {
        const vals = stmt.args.map((a) => this.evalExpr(a, scope));
        this.out(vals.map(stringify).join(' '));
        return;
      }
      case 'If': {
        for (const branch of stmt.branches) {
          if (truthy(this.evalExpr(branch.cond, scope))) {
            this.execBlock(branch.body, scope);
            return;
          }
        }
        if (stmt.elseBody) this.execBlock(stmt.elseBody, scope);
        return;
      }
      case 'While': {
        while (truthy(this.evalExpr(stmt.cond, scope))) {
          try {
            this.execBlock(stmt.body, scope);
          } catch (e) {
            if (e instanceof BreakSignal) break;
            throw e;
          }
        }
        return;
      }
      case 'For': {
        const fromV = this.evalExpr(stmt.from, scope);
        const toV = this.evalExpr(stmt.to, scope);
        scope.declare(stmt.varName, fromV);
        const binding = scope.findBinding(stmt.varName);
        for (let i = fromV; i <= toV; i++) {
          binding.value = i;
          try {
            this.execBlock(stmt.body, scope);
          } catch (e) {
            if (e instanceof BreakSignal) break;
            throw e;
          }
        }
        return;
      }
      case 'FuncDef': {
        const fn = new FunctionValue(stmt.name, stmt.params, stmt.effect, stmt.body, scope);
        scope.declare(stmt.name, fn);
        return;
      }
      case 'Secure': {
        const value = this.evalExpr(stmt.value, scope);
        this.secureStack.push({ name: stmt.effect, value });
        try {
          this.execBlock(stmt.body, scope);
        } finally {
          this.secureStack.pop();
        }
        return;
      }
      case 'Return': {
        throw new ReturnSignal(stmt.value ? this.evalExpr(stmt.value, scope) : null);
      }
      case 'Try': {
        try {
          this.execBlock(stmt.tryBody, scope);
        } catch (e) {
          if (e instanceof ReturnSignal || e instanceof BreakSignal) throw e;
          const msg = e instanceof BSError ? e.bsMessage : String(e.message || e);
          scope.declare(stmt.errName, msg);
          this.execBlock(stmt.catchBody, scope);
        }
        return;
      }
      case 'Break': {
        throw new BreakSignal();
      }
      case 'LetGo': {
        const binding = scope.findBinding(stmt.name);
        if (!binding) throw new BSError(stmt.line, 'Not on the invite');
        if (binding.value instanceof BList) this.aliveLists.delete(binding.value);
        binding.state = 'ghost';
        binding.value = undefined;
        return;
      }
      case 'HandOver': {
        const binding = scope.findBinding(stmt.from);
        if (!binding) throw new BSError(stmt.line, 'Not on the invite');
        this.checkAlive(binding, stmt.line);
        scope.declare(stmt.to, binding.value);
        binding.state = 'moved';
        binding.value = undefined;
        return;
      }
      case 'GC': {
        this.out('Gary takes out the garbage. Nothing was found, but he felt productive.');
        return;
      }
      case 'Align': {
        const v = this.evalExpr(stmt.expr, scope);
        if (!truthy(v)) throw new BSError(stmt.line, `Assertion failed: ${stmt.source}`);
        return;
      }
      case 'Agentic': {
        this.out('[agent] thinking very hard about this...');
        this.execBlock(stmt.body, scope);
        this.out('[agent] done. please leave a 5-star review.');
        return;
      }
      case 'Schedule': {
        const v = this.evalExpr(stmt.expr, scope);
        this.out(`Scheduled a meeting about ${stringify(v)}. This could have been an email.`);
        return;
      }
      case 'ExprStmt': {
        this.evalExpr(stmt.expr, scope);
        return;
      }
      default:
        throw new BSError(stmt.line, "Don't have the bandwidth");
    }
  }

  resolveIndexTarget(node, scope, line) {
    const baseVal = this.evalExpr(node.base, scope);
    if (!(baseVal instanceof BList)) throw new BSError(line, 'Hiring freeze');
    const idx = this.evalExpr(node.index, scope);
    if (typeof idx !== 'number' || idx < 0 || idx >= baseVal.items.length) throw new BSError(line, 'Hiring freeze');
    return { listObj: baseVal, idx };
  }

  evalExpr(node, scope) {
    switch (node.type) {
      case 'Num': return node.value;
      case 'Str': return node.value;
      case 'Bool': return node.value;
      case 'Null': return null;
      case 'Var': {
        const binding = scope.findBinding(node.name);
        if (!binding) throw new BSError(this.currentLine, 'Not on the invite');
        this.checkAlive(binding, this.currentLine);
        return binding.value;
      }
      case 'List': {
        const items = node.items.map((i) => this.evalExpr(i, scope));
        const l = new BList(items);
        this.aliveLists.add(l);
        return l;
      }
      case 'Index': {
        const base = this.evalExpr(node.base, scope);
        const idx = this.evalExpr(node.index, scope);
        if (base instanceof BList) {
          if (typeof idx !== 'number' || idx < 0 || idx >= base.items.length) throw new BSError(this.currentLine, 'Hiring freeze');
          return base.items[idx];
        }
        if (typeof base === 'string') {
          if (typeof idx !== 'number' || idx < 0 || idx >= base.length) throw new BSError(this.currentLine, 'Hiring freeze');
          return base[idx];
        }
        throw new BSError(this.currentLine, 'Hiring freeze');
      }
      case 'Call': {
        let fnVal;
        if (node.callee.type === 'Var') {
          const binding = scope.findBinding(node.callee.name);
          if (!binding) throw new BSError(this.currentLine, 'Nobody has been empowered');
          this.checkAlive(binding, this.currentLine);
          fnVal = binding.value;
        } else {
          fnVal = this.evalExpr(node.callee, scope);
        }
        const args = node.args.map((a) => this.evalExpr(a, scope));
        return this.callFunction(fnVal, args, this.currentLine);
      }
      case 'Unary': {
        if (node.op === 'not') return !truthy(this.evalExpr(node.expr, scope));
        if (node.op === '-') {
          const v = this.evalExpr(node.expr, scope);
          return -v;
        }
        throw new BSError(this.currentLine, "Don't have the bandwidth");
      }
      case 'Bin': {
        if (node.op === 'and') {
          const l = this.evalExpr(node.left, scope);
          if (!truthy(l)) return false;
          return truthy(this.evalExpr(node.right, scope));
        }
        if (node.op === 'or') {
          const l = this.evalExpr(node.left, scope);
          if (truthy(l)) return true;
          return truthy(this.evalExpr(node.right, scope));
        }
        const l = this.evalExpr(node.left, scope);
        const r = this.evalExpr(node.right, scope);
        return this.evalBin(node.op, l, r);
      }
      default:
        throw new BSError(this.currentLine, "Don't have the bandwidth");
    }
  }

  evalBin(op, l, r) {
    const line = this.currentLine;
    switch (op) {
      case '+': {
        if (l instanceof BList && r instanceof BList) {
          const res = new BList(l.items.concat(r.items));
          this.aliveLists.add(res);
          return res;
        }
        if (typeof l === 'number' && typeof r === 'number') return l + r;
        return stringify(l) + stringify(r);
      }
      case '-': return this.numOp(l, r, (a, b) => a - b, line);
      case '*': return this.numOp(l, r, (a, b) => a * b, line);
      case '/': {
        if (Number(r) === 0) return 'infinite growth';
        return this.numOp(l, r, (a, b) => a / b, line);
      }
      case '%': {
        if (Number(r) === 0) return 'infinite growth';
        return this.numOp(l, r, (a, b) => a % b, line);
      }
      case '==': return this.bsEquals(l, r);
      case '!=': return !this.bsEquals(l, r);
      case '<': return l < r;
      case '>': return l > r;
      case '<=': return l <= r;
      case '>=': return l >= r;
      default:
        throw new BSError(line, "Don't have the bandwidth");
    }
  }

  numOp(l, r, fn, line) {
    if (typeof l !== 'number' || typeof r !== 'number') throw new BSError(line, "Don't have the bandwidth");
    return fn(l, r);
  }

  bsEquals(a, b) {
    if (a instanceof BList || b instanceof BList) return a === b;
    return a === b;
  }

  callFunction(fnVal, args, line) {
    if (fnVal instanceof NativeFn) return fnVal.fn(args, line);
    if (fnVal instanceof FunctionValue) {
      const callScope = new Scope(fnVal.closureScope);
      fnVal.params.forEach((p, i) => callScope.declare(p, args[i] !== undefined ? args[i] : null));
      if (fnVal.effect) {
        let frame = null;
        for (let i = this.secureStack.length - 1; i >= 0; i--) {
          if (this.secureStack[i].name === fnVal.effect) { frame = this.secureStack[i]; break; }
        }
        if (!frame) throw new BSError(line, 'Nobody has secured');
        callScope.declare(fnVal.effect, frame.value);
      }
      try {
        this.execBlock(fnVal.body, callScope);
      } catch (e) {
        if (e instanceof ReturnSignal) return e.value;
        throw e;
      }
      return null;
    }
    throw new BSError(line, 'Nobody has been empowered');
  }
}

module.exports = { Interpreter, BList, FunctionValue, NativeFn, stringify, truthy };
