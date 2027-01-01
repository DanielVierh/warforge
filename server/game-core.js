'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({ console });
for (const name of ['util', 'data', 'map', 'game', 'ai']) {
  const filename = path.join(__dirname, '..', 'js', name + '.js');
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, { filename });
}

module.exports = vm.runInContext('({ Game, BUILDINGS, UNITS, TECHS, PROD_LISTS, PLAYER_COLORS, TS })', context);
