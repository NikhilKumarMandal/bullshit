'use strict';

const { parseProgram } = require('./parser');
const { Interpreter } = require('./interpreter');
const { BSError } = require('./errors');

function runSource(source) {
  const program = parseProgram(source);
  const interp = new Interpreter();
  interp.run(program);
}

module.exports = { runSource, BSError };
