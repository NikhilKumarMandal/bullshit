'use strict';

const { parseProgram } = require('./parser');
const { Interpreter } = require('./interpreter');
const { BSError } = require('./errors');

function runSource(source, opts = {}) {
  const program = parseProgram(source);
  const interp = new Interpreter(opts);
  interp.run(program);
}

module.exports = { runSource, BSError };
