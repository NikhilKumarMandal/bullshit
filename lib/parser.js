'use strict';

const { parseExpr, splitTopLevel } = require('./expr');
const { BSError } = require('./errors');

function stripSuffix(s) {
  let changed = true;
  while (changed) {
    changed = false;
    let t = s.replace(/\s+by eod\s*$/, '');
    if (t !== s) { s = t; changed = true; }
    t = s.replace(/:\s*$/, '');
    if (t !== s) { s = t; changed = true; }
  }
  return s.trim();
}

function classify(text) {
  if (text === "that's a wrap") return { kind: 'WRAP' };
  if (text === 'going forward') return { kind: 'ELSE' };
  if (text === 'best effort') return { kind: 'TRY' };
  if (text === 'take this offline') return { kind: 'BREAK' };
  if (text === 'take out the garbage') return { kind: 'GC' };
  if (text === 'make it agentic') return { kind: 'AGENTIC' };
  if (text === 'touch base') return { kind: 'TOUCHBASE' };
  if (text === 'otherwise') return { kind: 'OTHERWISE' };

  let m;
  if ((m = text.match(/^per my last email\s+(.+)$/))) return { kind: 'IF', cond: m[1] };
  if ((m = text.match(/^as previously discussed\s+(.+)$/))) return { kind: 'ELSEIF', cond: m[1] };
  if ((m = text.match(/^circle back while\s+(.+)$/))) return { kind: 'WHILE', cond: m[1] };
  if ((m = text.match(/^run it up the flagpole\s+(.+)$/))) return { kind: 'SWITCH', expr: m[1] };
  if ((m = text.match(/^case\s+(.+)$/))) return { kind: 'CASE', expr: m[1] };
  if ((m = text.match(/^blow the whistle on\s+(.+)$/))) return { kind: 'WHISTLE', expr: m[1] };
  if ((m = text.match(/^sync up with\s+(.+)$/))) return { kind: 'SYNC', expr: m[1] };
  if ((m = text.match(/^pivot\s+([A-Za-z_]\w*)\s+up by\s+(.+)$/))) return { kind: 'PIVOTUP', name: m[1], delta: m[2] };
  if ((m = text.match(/^pivot\s+([A-Za-z_]\w*)\s+down by\s+(.+)$/))) return { kind: 'PIVOTDOWN', name: m[1], delta: m[2] };
  if ((m = text.match(/^loop in\s+([A-Za-z_]\w*)\s+from\s+(.+?)\s+to\s+(.+)$/))) {
    return { kind: 'FOR', varName: m[1], from: m[2], to: m[3] };
  }
  if ((m = text.match(/^empower\s+([A-Za-z_]\w*)\s+with(?:\s+(.*?))?(?:\s+needs\s+([A-Za-z_]\w*))?$/))) {
    const params = (m[2] || '').split(',').map((s) => s.trim()).filter(Boolean);
    return { kind: 'FUNC', name: m[1], params, effect: m[3] };
  }
  if ((m = text.match(/^secure\s+([A-Za-z_]\w*)\s+as\s+(.+)$/))) return { kind: 'SECURE', effect: m[1], value: m[2] };
  if ((m = text.match(/^deliver(?:\s+(.+))?$/))) return { kind: 'DELIVER', value: m[1] };
  if ((m = text.match(/^blame\s+([A-Za-z_]\w*)$/))) return { kind: 'BLAME', name: m[1] };
  if ((m = text.match(/^let go of\s+([A-Za-z_]\w*)$/))) return { kind: 'LETGO', name: m[1] };
  if ((m = text.match(/^hand over\s+([A-Za-z_]\w*)\s+to\s+([A-Za-z_]\w*)$/))) return { kind: 'HANDOVER', from: m[1], to: m[2] };
  if ((m = text.match(/^align on\s+(.+)$/))) return { kind: 'ALIGN', expr: m[1] };
  if ((m = text.match(/^schedule meeting about\s+(.+)$/))) return { kind: 'SCHEDULE', expr: m[1] };
  if ((m = text.match(/^leverage\s+([A-Za-z_]\w*)\s+as\s+(.+)$/))) return { kind: 'LEVERAGE', name: m[1], value: m[2] };
  if ((m = text.match(/^pivot\s+(.+?)\s+to\s+(.+)$/))) return { kind: 'PIVOT', target: m[1], value: m[2] };
  if ((m = text.match(/^announce\s+(.+)$/))) return { kind: 'ANNOUNCE', argsSrc: m[1] };
  if (/^[A-Za-z_]\w*\s*\(.*\)$/.test(text)) return { kind: 'CALL', raw: text };
  return { kind: 'UNKNOWN', raw: text };
}

function exprAt(src, line) {
  try {
    return parseExpr(src);
  } catch (e) {
    throw new BSError(line, "Don't have the bandwidth");
  }
}

class StatementParser {
  constructor(lines) {
    this.lines = lines; // [{ lineNo, text }]
    this.pos = 0;
  }

  atEnd() { return this.pos >= this.lines.length; }

  current() { return this.lines[this.pos]; }

  classifyCurrent() {
    const { text } = this.current();
    return classify(stripSuffix(text));
  }

  advance() { return this.lines[this.pos++]; }

  lastLineNo() {
    return this.lines.length ? this.lines[this.lines.length - 1].lineNo : 1;
  }

  parseProgram() {
    const stmts = this.parseStatements(new Set(['EOF']));
    if (!this.atEnd()) {
      throw new BSError(this.current().lineNo, "Don't have the bandwidth");
    }
    return stmts;
  }

  parseStatements(stopKinds) {
    const stmts = [];
    for (;;) {
      if (this.atEnd()) {
        if (stopKinds.has('EOF')) return stmts;
        throw new BSError(this.lastLineNo(), 'This block never ends');
      }
      const k = this.classifyCurrent();
      if (stopKinds.has(k.kind)) return stmts;
      stmts.push(this.parseOneStatement(k));
    }
  }

  expectWrap() {
    if (this.atEnd() || this.classifyCurrent().kind !== 'WRAP') {
      throw new BSError(this.lastLineNo(), 'This block never ends');
    }
    this.advance();
  }

  parseOneStatement(k) {
    const { lineNo } = this.current();
    switch (k.kind) {
      case 'IF': {
        this.advance();
        return this.parseIfChain(lineNo, k);
      }
      case 'SWITCH': {
        this.advance();
        return this.parseSwitch(lineNo, k);
      }
      case 'WHILE': {
        this.advance();
        const body = this.parseStatements(new Set(['WRAP']));
        this.expectWrap();
        return { type: 'While', cond: exprAt(k.cond, lineNo), body, line: lineNo };
      }
      case 'FOR': {
        this.advance();
        const body = this.parseStatements(new Set(['WRAP']));
        this.expectWrap();
        return {
          type: 'For',
          varName: k.varName,
          from: exprAt(k.from, lineNo),
          to: exprAt(k.to, lineNo),
          body,
          line: lineNo,
        };
      }
      case 'FUNC': {
        this.advance();
        const body = this.parseStatements(new Set(['WRAP']));
        this.expectWrap();
        return { type: 'FuncDef', name: k.name, params: k.params, effect: k.effect || null, body, line: lineNo };
      }
      case 'SECURE': {
        this.advance();
        const body = this.parseStatements(new Set(['WRAP']));
        this.expectWrap();
        return { type: 'Secure', effect: k.effect, value: exprAt(k.value, lineNo), body, line: lineNo };
      }
      case 'TRY': {
        this.advance();
        const tryBody = this.parseStatements(new Set(['BLAME']));
        if (this.atEnd() || this.classifyCurrent().kind !== 'BLAME') {
          throw new BSError(this.lastLineNo(), 'This block never ends');
        }
        const bk = this.classifyCurrent();
        this.advance();
        const catchBody = this.parseStatements(new Set(['WRAP']));
        this.expectWrap();
        return { type: 'Try', tryBody, errName: bk.name, catchBody, line: lineNo };
      }
      case 'AGENTIC': {
        this.advance();
        const body = this.parseStatements(new Set(['WRAP']));
        this.expectWrap();
        return { type: 'Agentic', body, line: lineNo };
      }
      case 'LEVERAGE':
        this.advance();
        return { type: 'Leverage', name: k.name, value: exprAt(k.value, lineNo), line: lineNo };
      case 'PIVOT': {
        this.advance();
        const target = exprAt(k.target, lineNo);
        if (target.type !== 'Var' && target.type !== 'Index') {
          throw new BSError(lineNo, "Don't have the bandwidth");
        }
        return { type: 'Pivot', target, value: exprAt(k.value, lineNo), line: lineNo };
      }
      case 'ANNOUNCE':
        this.advance();
        return { type: 'Announce', args: splitTopLevel(k.argsSrc).map((s) => exprAt(s, lineNo)), line: lineNo };
      case 'BREAK':
        this.advance();
        return { type: 'Break', line: lineNo };
      case 'DELIVER':
        this.advance();
        return { type: 'Return', value: k.value ? exprAt(k.value, lineNo) : null, line: lineNo };
      case 'LETGO':
        this.advance();
        return { type: 'LetGo', name: k.name, line: lineNo };
      case 'HANDOVER':
        this.advance();
        return { type: 'HandOver', from: k.from, to: k.to, line: lineNo };
      case 'GC':
        this.advance();
        return { type: 'GC', line: lineNo };
      case 'ALIGN':
        this.advance();
        return { type: 'Align', expr: exprAt(k.expr, lineNo), source: k.expr, line: lineNo };
      case 'SCHEDULE':
        this.advance();
        return { type: 'Schedule', expr: exprAt(k.expr, lineNo), line: lineNo };
      case 'CALL':
        this.advance();
        return { type: 'ExprStmt', expr: exprAt(k.raw, lineNo), line: lineNo };
      case 'TOUCHBASE':
        this.advance();
        return { type: 'TouchBase', line: lineNo };
      case 'WHISTLE':
        this.advance();
        return { type: 'Whistle', expr: exprAt(k.expr, lineNo), line: lineNo };
      case 'SYNC':
        this.advance();
        return { type: 'Sync', expr: exprAt(k.expr, lineNo), line: lineNo };
      case 'PIVOTUP':
        this.advance();
        return {
          type: 'Pivot',
          target: { type: 'Var', name: k.name },
          value: { type: 'Bin', op: '+', left: { type: 'Var', name: k.name }, right: exprAt(k.delta, lineNo) },
          line: lineNo,
        };
      case 'PIVOTDOWN':
        this.advance();
        return {
          type: 'Pivot',
          target: { type: 'Var', name: k.name },
          value: { type: 'Bin', op: '-', left: { type: 'Var', name: k.name }, right: exprAt(k.delta, lineNo) },
          line: lineNo,
        };
      default:
        throw new BSError(lineNo, "Don't have the bandwidth");
    }
  }

  parseSwitch(switchLine, switchK) {
    const subject = exprAt(switchK.expr, switchLine);
    const cases = [];
    while (!this.atEnd() && this.classifyCurrent().kind === 'CASE') {
      const ck = this.classifyCurrent();
      const caseLine = this.current().lineNo;
      this.advance();
      const body = this.parseStatements(new Set(['CASE', 'OTHERWISE', 'WRAP']));
      cases.push({ match: exprAt(ck.expr, caseLine), body });
    }
    let defaultBody = null;
    if (!this.atEnd() && this.classifyCurrent().kind === 'OTHERWISE') {
      this.advance();
      defaultBody = this.parseStatements(new Set(['WRAP']));
    }
    this.expectWrap();
    return { type: 'Switch', subject, cases, defaultBody, line: switchLine };
  }

  parseIfChain(ifLine, ifK) {
    const branches = [];
    const firstBody = this.parseStatements(new Set(['ELSEIF', 'ELSE', 'WRAP']));
    branches.push({ cond: exprAt(ifK.cond, ifLine), body: firstBody });

    while (!this.atEnd() && this.classifyCurrent().kind === 'ELSEIF') {
      const ek = this.classifyCurrent();
      const elseifLine = this.current().lineNo;
      this.advance();
      const body = this.parseStatements(new Set(['ELSEIF', 'ELSE', 'WRAP']));
      branches.push({ cond: exprAt(ek.cond, elseifLine), body });
    }

    let elseBody = null;
    if (!this.atEnd() && this.classifyCurrent().kind === 'ELSE') {
      this.advance();
      elseBody = this.parseStatements(new Set(['WRAP']));
    }

    this.expectWrap();
    return { type: 'If', branches, elseBody, line: ifLine };
  }
}

function preprocess(source) {
  const rawLines = source.split('\n');
  const all = rawLines.map((raw, idx) => ({ lineNo: idx + 1, text: raw.trim() }));

  const isTrivial = (l) => l.text === '' || l.text.startsWith('btw');
  const significantIdx = [];
  for (let i = 0; i < all.length; i++) if (!isTrivial(all[i])) significantIdx.push(i);

  if (significantIdx.length === 0) {
    throw new BSError(1, 'Good morning to you too');
  }

  const firstIdx = significantIdx[0];
  const lastIdx = significantIdx[significantIdx.length - 1];

  if (all[firstIdx].text !== 'hi team') {
    throw new BSError(all[firstIdx].lineNo, 'Good morning to you too');
  }
  if (all[lastIdx].text !== 'best regards') {
    throw new BSError(all[lastIdx].lineNo, 'HR has been notified');
  }

  const body = [];
  for (let i = firstIdx + 1; i < lastIdx; i++) {
    if (!isTrivial(all[i])) body.push(all[i]);
  }
  return body;
}

function parseProgram(source) {
  const lines = preprocess(source);
  const parser = new StatementParser(lines);
  return parser.parseProgram();
}

module.exports = { parseProgram, stripSuffix, classify, preprocess };
