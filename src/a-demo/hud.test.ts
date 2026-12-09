import { describe, expect, it } from 'vitest';
import { AModel, lamps, doors } from './model';
import { aHudState } from './hud';

describe('A HUD mirrors existing interaction conditions without mutating play', () => {
  it('only shows smash on the intact supported hatch', () => {
    const m = new AModel();
    expect(aHudState(m).action?.key).toBe('KeyX');
    m.support = null;
    expect(aHudState(m).action).toBeNull();
  });
  it('requires the same support and distance as lamp interaction', () => {
    const m = new AModel(); m.broken = true; m.support = 'start'; m.player.x = lamps[0].x;
    expect(aHudState(m).action?.label).toContain('第一盏');
    m.player.x += 85;
    expect(aHudState(m).action).toBeNull();
    m.player.x = lamps[0].x; m.support = null;
    expect(aHudState(m).action).toBeNull();
  });
  it('labels repeat entrances, not completed assessments, and never demands all four', () => {
    const m = new AModel(); m.broken = true; m.hubLit = true;
    m.support = 'door-0'; m.player.x = doors[0].x;
    expect(aHudState(m).action?.label).toBe('进入音乐空间');
    m.visited.add(0);
    expect(aHudState(m).action?.label).toBe('再次进入音乐空间');
    expect(aHudState(m).goal).toContain('或');
    m.mode = 'room'; expect(aHudState(m).action).toBeNull();
  });
  it('suppresses unreachable exits and does not change the model', () => {
    const m = new AModel(); m.hubLit = true; m.support = 'finish';
    const before = JSON.stringify(m);
    expect(aHudState(m).action).toBeNull();
    expect(JSON.stringify(m)).toBe(before);
    m.secondDone = true;
    expect(aHudState(m).action?.label).toBe('前往下一关');
  });
});
