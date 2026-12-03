import { describe, expect, it } from 'vitest';
import { dragTurn, keyTurn, wheelZoom } from './view-gestures';
import { initialView } from './view-state';

const view = { ...initialView, fov: 90, yaw: 10, pitch: 5 };

describe('dragTurn', () => {
  it('turns by the horizontal FOV for a drag across the whole width', () => {
    expect(dragTurn(view, 800, 0, 800)).toEqual({ yaw: 10 - 90, pitch: 5 });
  });

  it('looks up when dragging down, at the same degrees per pixel', () => {
    expect(dragTurn(view, 0, 80, 800)).toEqual({ yaw: 10, pitch: 5 + 9 });
  });
});

describe('keyTurn', () => {
  it.each([
    ['ArrowRight', { yaw: 19, pitch: 5 }],
    ['ArrowLeft', { yaw: 1, pitch: 5 }],
    ['ArrowUp', { yaw: 10, pitch: 14 }],
    ['ArrowDown', { yaw: 10, pitch: -4 }],
  ])('turns by a tenth of the FOV for %s', (key, expected) => {
    expect(keyTurn(view, key)).toEqual(expected);
  });

  it('ignores other keys', () => {
    expect(keyTurn(view, 'a')).toBeUndefined();
  });
});

describe('wheelZoom', () => {
  it('widens the FOV when scrolling down and narrows it when scrolling up, by the same ratio', () => {
    const wider = wheelZoom(view, 100, 0).fov ?? NaN;
    const narrower = wheelZoom(view, -100, 0).fov ?? NaN;
    expect(wider).toBeGreaterThan(90);
    expect(wider / 90).toBeCloseTo(90 / narrower, 12);
  });

  it('counts a line of scrolling as 16 pixels', () => {
    expect(wheelZoom(view, 1, 1).fov).toBeCloseTo(wheelZoom(view, 16, 0).fov ?? NaN, 12);
  });
});
