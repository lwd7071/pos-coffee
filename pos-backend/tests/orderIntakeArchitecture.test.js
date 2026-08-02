import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as orderIntake from '../src/services/orderIntake.js';

const controllerSource = readFileSync(
  new URL('../src/controllers/orderController.js', import.meta.url),
  'utf8'
);

describe('Order intake Module architecture', () => {
  it('presents only create and transition at its Interface', () => {
    expect(Object.keys(orderIntake).sort()).toEqual(['create', 'transition']);
  });

  it('keeps Order reads on the query Module', () => {
    expect(controllerSource).toContain(
      "import * as orderQuery from '../services/orderQueryService.js'"
    );
    expect(controllerSource).toContain(
      "import * as orderIntake from '../services/orderIntake.js'"
    );
    expect(controllerSource).not.toContain('orderService');
  });
});
