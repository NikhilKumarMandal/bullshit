'use strict';

const fs = require('fs');
const path = require('path');
const { BSError } = require('./errors');

class BList {
  constructor(items) { this.items = items; }
}

class BDict {
  constructor(map) { this.map = map; } // Map<string, value>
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
  if (v instanceof BDict) {
    const parts = [];
    for (const [k, val] of v.map.entries()) parts.push(`${k}: ${stringify(val)}`);
    return `{${parts.join(', ')}}`;
  }
  if (v instanceof FunctionValue) return `[empowered ${v.name}]`;
  if (v instanceof NativeFn) return `[empowered ${v.name}]`;
  if (v === null || v === undefined) return 'tbd';
  if (v === true) return 'aligned';
  if (v === false) return 'blocked';
  return String(v);
}

function jobtitle(v) {
  if (v instanceof BList) return 'list';
  if (v instanceof BDict) return 'dict';
  if (v instanceof FunctionValue || v instanceof NativeFn) return 'function';
  if (v === null || v === undefined) return 'tbd';
  if (typeof v === 'boolean') return v ? 'aligned' : 'blocked';
  if (typeof v === 'number') return 'number';
  if (typeof v === 'string') return 'string';
  return 'unknown';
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
  'socialize the roadmap with stakeholders',
  'take this offline and ideate',
  'disrupt the disruption',
  'put a pin in it and action the follow-ups',
];

const AI_ANSWERS = [
  '42, obviously',
  'yes, and also no',
  'it depends, probably not',
  'the cloud will handle it',
  'definitely blockchain',
  'according to my training data, tbd',
  'have you tried turning the quarter off and on again',
  'per my last hallucination, yes',
];

const GC_LINES = [
  'Gary takes out the garbage. Nothing was found, but he felt productive.',
  'Gary circles back on the garbage. It remains garbage.',
  'Gary synergizes with the dumpster. No bandwidth was recovered.',
  "Gary takes out the garbage and immediately regrets it by eod.",
];

const AGENTIC_OPENERS = [
  '[agent] thinking very hard about this...',
  '[agent] consulting the roadmap...',
  '[agent] spinning up an agentic workflow...',
];

const AGENTIC_CLOSERS = [
  '[agent] done. please leave a 5-star review.',
  '[agent] task complete. escalating success to leadership.',
  '[agent] finished. invoicing stakeholders shortly.',
];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

class Interpreter {
  constructor(opts = {}) {
    this.global = new Scope(null);
    this.secureStack = [];
    this.aliveLists = new Set();
    this.invoiceTotal = 0;
    this.currentLine = 0;
    this.baseDir = opts.baseDir || process.cwd();
    this.importing = new Set();
    this.out = (s) => process.stdout.write(s + '\n');
    this.installBuiltins();
  }

  installBuiltins() {
    const def = (name, fn) => this.global.declare(name, new NativeFn(name, fn));

    def('headcount', (args, line) => {
      const x = args[0];
      if (x instanceof BList) return x.items.length;
      if (x instanceof BDict) return x.map.size;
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
    def('buzzword', () => pick(BUZZWORDS));
    def('jobtitle', (args) => jobtitle(args[0]));

    def('ai', (args) => {
      this.invoiceTotal += 100 + Math.floor(Math.random() * 900);
      return pick(AI_ANSWERS);
    });

    def('hallucinate', (args) => {
      const x = args[0];
      if (typeof x === 'number') return x + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 5));
      if (typeof x === 'string') return x.split('').reverse().join('');
      if (typeof x === 'boolean') return !x;
      if (x instanceof BList) {
        const l = new BList(x.items.slice().reverse());
        this.aliveLists.add(l);
        return l;
      }
      return 'definitely not tbd';
    });

    def('invoice', () => this.invoiceTotal);
    def('clutter', () => this.aliveLists.size);

    // --- Power features: higher-order list functions ---
    def('synergize', (args, line) => {
      const [list, fn] = args;
      if (!(list instanceof BList)) throw new BSError(line, "Don't have the bandwidth");
      const out = list.items.map((item) => this.callFunction(fn, [item], line));
      const l = new BList(out);
      this.aliveLists.add(l);
      return l;
    });

    def('prioritize', (args, line) => {
      const [list, fn] = args;
      if (!(list instanceof BList)) throw new BSError(line, "Don't have the bandwidth");
      const out = list.items.filter((item) => truthy(this.callFunction(fn, [item], line)));
      const l = new BList(out);
      this.aliveLists.add(l);
      return l;
    });

    def('consolidate', (args, line) => {
      const [list, fn, initial] = args;
      if (!(list instanceof BList)) throw new BSError(line, "Don't have the bandwidth");
      let acc = initial !== undefined ? initial : null;
      for (const item of list.items) acc = this.callFunction(fn, [acc, item], line);
      return acc;
    });

    def('rank', (args, line) => {
      const [list, fn] = args;
      if (!(list instanceof BList)) throw new BSError(line, "Don't have the bandwidth");
      const keyed = list.items.map((item) => [item, fn ? this.callFunction(fn, [item], line) : item]);
      keyed.sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
      const l = new BList(keyed.map((p) => p[0]));
      this.aliveLists.add(l);
      return l;
    });

    def('flip', (args, line) => {
      const x = args[0];
      if (x instanceof BList) {
        const l = new BList(x.items.slice().reverse());
        this.aliveLists.add(l);
        return l;
      }
      if (typeof x === 'string') return x.split('').reverse().join('');
      throw new BSError(line, "Don't have the bandwidth");
    });

    def('clone', (args, line) => {
      const x = args[0];
      if (x instanceof BList) {
        const l = new BList(x.items.slice());
        this.aliveLists.add(l);
        return l;
      }
      if (x instanceof BDict) return new BDict(new Map(x.map));
      return x;
    });

    // --- Office-themed math ---
    def('tenx', (args) => args[0] * 10);
    def('moonshot', (args) => args[0] ** 2);
    def('unicorn', (args) => args[0] ** 3);
    def('winner', (args) => Math.max(args[0], args[1]));
    def('loser', (args) => Math.min(args[0], args[1]));
    def('rightsize', (args) => Math.min(Math.max(args[0], args[1]), args[2]));
    def('rollcall', (args) => {
      const [a, b] = args;
      return a + Math.floor(Math.random() * (b - a + 1));
    });

    // --- String/list utilities ---
    def('downsize', (args, line) => {
      if (typeof args[0] !== 'string') throw new BSError(line, "Don't have the bandwidth");
      return args[0].toLowerCase();
    });
    def('declutter', (args, line) => {
      if (typeof args[0] !== 'string') throw new BSError(line, "Don't have the bandwidth");
      return args[0].trim();
    });
    def('glue', (args, line) => {
      const [list, sep] = args;
      if (!(list instanceof BList)) throw new BSError(line, "Don't have the bandwidth");
      return list.items.map(stringify).join(sep !== undefined ? stringify(sep) : '');
    });
    def('breakout', (args, line) => {
      const [str, sep] = args;
      if (typeof str !== 'string') throw new BSError(line, "Don't have the bandwidth");
      const parts = str.split(sep !== undefined ? stringify(sep) : '');
      const l = new BList(parts);
      this.aliveLists.add(l);
      return l;
    });

    // --- Dictionaries ---
    def('hire', (args, line) => {
      const [dict, key, value] = args;
      if (!(dict instanceof BDict)) throw new BSError(line, "Don't have the bandwidth");
      dict.map.set(stringify(key), value);
      return dict;
    });
    def('fire', (args, line) => {
      const [dict, key] = args;
      if (!(dict instanceof BDict)) throw new BSError(line, "Don't have the bandwidth");
      const k = stringify(key);
      const existed = dict.map.get(k);
      dict.map.delete(k);
      return existed !== undefined ? existed : null;
    });
    def('keyholders', (args, line) => {
      const [dict] = args;
      if (!(dict instanceof BDict)) throw new BSError(line, "Don't have the bandwidth");
      const l = new BList([...dict.map.keys()]);
      this.aliveLists.add(l);
      return l;
    });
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
          this.assignIndexTarget(stmt.target, scope, stmt.line, value);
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
      case 'Switch': {
        const subjVal = this.evalExpr(stmt.subject, scope);
        for (const c of stmt.cases) {
          if (this.bsEquals(subjVal, this.evalExpr(c.match, scope))) {
            this.execBlock(c.body, scope);
            return;
          }
        }
        if (stmt.defaultBody) this.execBlock(stmt.defaultBody, scope);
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
        this.out(pick(GC_LINES));
        return;
      }
      case 'TouchBase': {
        this.out(`Touched base. ${pick(BUZZWORDS)}. Nothing was decided.`);
        return;
      }
      case 'Align': {
        const v = this.evalExpr(stmt.expr, scope);
        if (!truthy(v)) throw new BSError(stmt.line, `Assertion failed: ${stmt.source}`);
        return;
      }
      case 'Whistle': {
        const v = this.evalExpr(stmt.expr, scope);
        throw new BSError(stmt.line, stringify(v));
      }
      case 'Sync': {
        const target = this.evalExpr(stmt.expr, scope);
        if (typeof target !== 'string') throw new BSError(stmt.line, "Don't have the bandwidth");
        const fullPath = path.resolve(this.baseDir, target);
        if (this.importing.has(fullPath)) throw new BSError(stmt.line, 'Going in circles');
        if (!fs.existsSync(fullPath)) throw new BSError(stmt.line, 'Not on the invite');
        const { parseProgram } = require('./parser');
        const source = fs.readFileSync(fullPath, 'utf8');
        this.importing.add(fullPath);
        try {
          const importedStatements = parseProgram(source);
          this.execBlock(importedStatements, scope);
        } finally {
          this.importing.delete(fullPath);
        }
        return;
      }
      case 'Agentic': {
        this.out(pick(AGENTIC_OPENERS));
        this.execBlock(stmt.body, scope);
        this.out(pick(AGENTIC_CLOSERS));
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

  assignIndexTarget(node, scope, line, value) {
    const baseVal = this.evalExpr(node.base, scope);
    if (baseVal instanceof BDict) {
      const key = stringify(this.evalExpr(node.index, scope));
      baseVal.map.set(key, value);
      return;
    }
    if (!(baseVal instanceof BList)) throw new BSError(line, 'Hiring freeze');
    const idx = this.evalExpr(node.index, scope);
    if (typeof idx !== 'number' || idx < 0 || idx >= baseVal.items.length) throw new BSError(line, 'Hiring freeze');
    baseVal.items[idx] = value;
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
      case 'Dict': {
        const map = new Map();
        for (const entry of node.entries) map.set(entry.key, this.evalExpr(entry.value, scope));
        return new BDict(map);
      }
      case 'Index': {
        const base = this.evalExpr(node.base, scope);
        const idx = this.evalExpr(node.index, scope);
        if (base instanceof BList) {
          if (typeof idx !== 'number' || idx < 0 || idx >= base.items.length) throw new BSError(this.currentLine, 'Hiring freeze');
          return base.items[idx];
        }
        if (base instanceof BDict) {
          const key = stringify(idx);
          if (!base.map.has(key)) throw new BSError(this.currentLine, 'Hiring freeze');
          return base.map.get(key);
        }
        if (typeof base === 'string') {
          if (typeof idx !== 'number' || idx < 0 || idx >= base.length) throw new BSError(this.currentLine, 'Hiring freeze');
          return base[idx];
        }
        throw new BSError(this.currentLine, 'Hiring freeze');
      }
      case 'Slice': {
        const base = this.evalExpr(node.base, scope);
        const isList = base instanceof BList;
        const isStr = typeof base === 'string';
        if (!isList && !isStr) throw new BSError(this.currentLine, 'Hiring freeze');
        const length = isList ? base.items.length : base.length;
        let from = node.from ? this.evalExpr(node.from, scope) : 0;
        let to = node.to ? this.evalExpr(node.to, scope) : length - 1;
        from = Math.max(0, from);
        to = Math.min(length - 1, to);
        if (from > to) {
          return isList ? (() => { const l = new BList([]); this.aliveLists.add(l); return l; })() : '';
        }
        if (isList) {
          const l = new BList(base.items.slice(from, to + 1));
          this.aliveLists.add(l);
          return l;
        }
        return base.slice(from, to + 1);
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
      case '**': return this.numOp(l, r, (a, b) => a ** b, line);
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
    const result = fn(l, r);
    if (!Number.isFinite(result)) return 'infinite growth';
    return result;
  }

  bsEquals(a, b) {
    if (a instanceof BList || b instanceof BList) return a === b;
    if (a instanceof BDict || b instanceof BDict) return a === b;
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

module.exports = { Interpreter, BList, BDict, FunctionValue, NativeFn, stringify, truthy, jobtitle };
