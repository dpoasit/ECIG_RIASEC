import { doors, lamps, type AModel } from './model';

export function aHudState(m: AModel) {
  const goal = !m.broken ? '击碎脚下平台，进入金色剧场'
    : m.secondDone ? '前往右侧出口，继续旅程'
    : m.active !== null ? (m.active === 0 ? '沿光路跳跃，抵达中央安全平台' : '沿光路跳跃，抵达右下方出口')
    : m.hubLit ? '自由探索职业空间，或前往右侧路灯'
    : '找到第一盏路灯，点亮前方的路';
  let action: { key: 'KeyE' | 'KeyX'; label: string; x: number; y: number } | null = null;
  if (m.mode === 'walk') {
    if (!m.broken && m.support === 'hatch') action = { key: 'KeyX', label: '击碎脚下平台', x: 220, y: 95 };
    else if (m.broken && m.support === 'start' && Math.abs(m.player.x - lamps[0].x) < 85)
      action = { key: 'KeyE', label: m.active === 0 ? '重新点亮光路' : '点亮第一盏路灯', x: lamps[0].x, y: lamps[0].y - 130 };
    else if (m.hubLit && m.support === 'relay' && Math.abs(m.player.x - lamps[2].x) < 85)
      action = { key: 'KeyE', label: '点亮出口方向的光路', x: lamps[2].x, y: lamps[2].y - 130 };
    else if (m.hubLit && m.support === 'hub' && Math.abs(m.player.x - lamps[1].x) < 85)
      action = { key: 'KeyE', label: '回望职业圆环', x: lamps[1].x, y: lamps[1].y - 130 };
    else if (m.hubLit) {
      const index = doors.findIndex((d, i) => m.support === `door-${i}` && Math.abs(m.player.x - d.x) < 65);
      if (index >= 0) {
        const d = doors[index];
        action = { key: 'KeyE', label: `${m.visited.has(index) ? '再次进入' : '进入'}${d.name}`, x: d.x + 95, y: d.y - 85 };
      } else if (m.support === 'finish' && m.secondDone)
        action = { key: 'KeyE', label: '前往下一关', x: 3170, y: 1210 };
    }
  }
  const note = m.mode === 'overview' ? '职业圆环已点亮 · Esc 跳过远景'
    : m.active !== null ? '光路会逐渐熄灭 · 跌落后可返回本段路灯重试'
    : m.secondDone ? '这一段旅程已完成'
    : m.hubLit ? `已进入 ${m.visited.size} / 4 个空间 · 可以自由选择，也可以直接离开`
    : m.broken ? '靠近路灯后可以互动' : '从这里开始探索';
  return { goal, action, note };
}
