'use strict';

class BSError extends Error {
  constructor(line, message) {
    super(message);
    this.line = line;
    this.bsMessage = message;
  }
}

module.exports = { BSError };
