// Leaves drifting down in front of the campus on the title screen.

const COLORS = ["#f4b528", "#e57c3a", "#c9572c"];
const FALL_HEIGHT = 228;

/** @param {number} ground how far down the screen the grass is */
export function drawFallingLeaves(context, width, ground, now) {
  for (let i = 0; i < width / 12; i++) {
    const fallTime = 10000 + (i % 4) * 1900;
    const fallen = (now / fallTime + i * 0.37) % 1;
    const sway = Math.sin(fallen * 18 + i) * 8;
    const x = Math.trunc((i * 83 + fallen * 90 + sway) % width);
    const turned = (Math.trunc(now / 260 + i) % 3) % 2; // flat, or on its side

    context.fillStyle = COLORS[i % 3];
    const y = Math.trunc(-230 + fallen * FALL_HEIGHT) + ground;
    context.fillRect(x, y, 3 - turned, 1 + turned);
    const stem = Math.trunc(-229 + fallen * FALL_HEIGHT) + ground;
    context.fillRect(x + 1, stem, 2, 1);
  }
}
