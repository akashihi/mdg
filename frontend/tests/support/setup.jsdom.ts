import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';
import { vi } from 'vitest';

// The default second is not enough for a page that waits for several chained requests
configure({ asyncUtilTimeout: 8_000 });

// jsdom can't draw: no canvas (used by Highcharts to measure text) and no SVG transforms (used by the gauge)
HTMLCanvasElement.prototype.getContext = () => null;
vi.mock('react-d3-speedometer', () => ({ default: () => null }));
