import type { PlayerInputState } from './types';

export interface GamepadConnectionInfo {
  p1Connected: boolean;
  p2Connected: boolean;
  p1Label: string | null;
  p2Label: string | null;
}

export class GamepadManager {
  private prevButtons: Record<number, boolean[]> = {};

  getConnectionInfo(): GamepadConnectionInfo {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) {
      return {
        p1Connected: false,
        p2Connected: false,
        p1Label: null,
        p2Label: null,
      };
    }
    const pads = Array.from(navigator.getGamepads()).filter(
      (gp): gp is Gamepad => Boolean(gp && gp.connected)
    );
    return {
      p1Connected: Boolean(pads[0]),
      p2Connected: Boolean(pads[1]),
      p1Label: pads[0]?.id ?? null,
      p2Label: pads[1]?.id ?? null,
    };
  }

  pollPlayerInput(
    padSlot: 0 | 1
  ): { input: PlayerInputState; pausePressed: boolean } {
    const empty: PlayerInputState = {
      left: false,
      right: false,
      up: false,
      down: false,
      punchPressed: false,
      heavyPressed: false,
      kickPressed: false,
      ragePressed: false,
      berserkPressed: false,
    };

    if (typeof navigator === 'undefined' || !navigator.getGamepads) {
      return { input: empty, pausePressed: false };
    }

    const pads = Array.from(navigator.getGamepads()).filter(
      (gp): gp is Gamepad => Boolean(gp && gp.connected)
    );
    const gp = pads[padSlot];
    if (!gp) {
      return { input: empty, pausePressed: false };
    }

    const prev = this.prevButtons[padSlot] ?? [];
    const cur = gp.buttons.map((b) => b.pressed);
    this.prevButtons[padSlot] = cur;

    const justPressed = (idx: number) => Boolean(cur[idx] && !prev[idx]);

    const axisX = gp.axes[0] ?? 0;
    const axisY = gp.axes[1] ?? 0;
    const deadzone = 0.34;

    const left = axisX < -deadzone || Boolean(cur[14]);
    const right = axisX > deadzone || Boolean(cur[15]);
    const up = axisY < -deadzone || Boolean(cur[12]);
    const down = axisY > deadzone || Boolean(cur[13]);

    // 2 = X/Square (Punch), 3 = Y/Triangle (Heavy), 0 = A/Cross (Kick), 1 or 5 = B/Circle or RB (Rage), 4 or 6 = LB/LT (Mengamuk)
    const punchPressed = justPressed(2);
    const heavyPressed = justPressed(3);
    const kickPressed = justPressed(0);
    const ragePressed = justPressed(1) || justPressed(5);
    const berserkPressed = justPressed(4) || justPressed(6);
    const pausePressed = justPressed(9);

    return {
      input: {
        left,
        right,
        up,
        down,
        punchPressed,
        heavyPressed,
        kickPressed,
        ragePressed,
        berserkPressed,
      },
      pausePressed,
    };
  }
}
