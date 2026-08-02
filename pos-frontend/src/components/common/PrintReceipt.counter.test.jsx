// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import PrintReceipt from './PrintReceipt.jsx';

describe('counter receipt projection', () => {
  afterEach(cleanup);

  it('prints the counter label without a fake table value', () => {
    const { container } = render(<PrintReceipt order={{ id: 1, orderType: 'IN_STORE', tableId: null, items: [] }} />);
    expect(container.textContent).toContain('Mang \u0111i t\u1ea1i qu\u1ea7y');
    expect(container.textContent).not.toMatch(/N\/A|undefined|B\u00e0n null/);
  });
});
