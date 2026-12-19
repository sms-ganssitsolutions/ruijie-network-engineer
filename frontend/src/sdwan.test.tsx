import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { FunctionalSDWANBuilder } from './App';

afterEach(cleanup);

// The SD-WAN builder is now rendered on the /sdwan page (previously a
// placeholder). This smoke test proves it mounts and shows its spokes
// without throwing.
describe('FunctionalSDWANBuilder', () => {
  it('renders the builder heading and seeded spokes', () => {
    render(<FunctionalSDWANBuilder />);

    expect(screen.getByText('SD-WAN Hub-and-Spoke Builder')).toBeTruthy();
    // A couple of the seeded spoke codes should appear in the SVG topology.
    expect(screen.getAllByText('BR-001').length).toBeGreaterThan(0);
    expect(screen.getAllByText('BR-004').length).toBeGreaterThan(0);
  });

  it('renders the routing policy controls', () => {
    render(<FunctionalSDWANBuilder />);
    expect(screen.getByText(/Apply POS/i)).toBeTruthy();
    expect(screen.getByText(/Guest Local Breakout/i)).toBeTruthy();
  });
});
