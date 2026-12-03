import type { CpuDifficulty, FighterState, PlayerInputState } from './types';

export class CpuController {
  private decisionCooldown = 0;
  private currentAction: Partial<PlayerInputState> = {};

  computeInput(
    cpu: FighterState,
    opponent: FighterState,
    difficulty: CpuDifficulty
  ): PlayerInputState {
    const input: PlayerInputState = {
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

    const dist = Math.abs(opponent.x - cpu.x);
    const towardLeft = opponent.x < cpu.x;

    // CPU triggers Mengamuk when HP is below 65% and Power >= 50
    if (
      !cpu.hasUsedBerserk &&
      cpu.rage >= 55 &&
      cpu.hp < cpu.maxHp * 0.65 &&
      cpu.grounded &&
      Math.random() < (difficulty === 'HARD' ? 0.35 : 0.15)
    ) {
      input.berserkPressed = true;
      return input;
    }

    const oppAttacking =
      opponent.action === 'PUNCH' ||
      opponent.action === 'HEAVY' ||
      opponent.action === 'KICK' ||
      opponent.action === 'LOW_KICK' ||
      opponent.action === 'RAGE_ART';

    const blockChance =
      difficulty === 'HARD' ? 0.72 : difficulty === 'NORMAL' ? 0.45 : 0.2;

    if (oppAttacking && dist < 155 && Math.random() < blockChance) {
      if (towardLeft) input.right = true;
      else input.left = true;
      if (opponent.action === 'LOW_KICK') {
        input.down = true;
      }
      return input;
    }

    if (this.decisionCooldown > 0) {
      this.decisionCooldown -= 1;
      return {
        ...input,
        left: Boolean(this.currentAction.left),
        right: Boolean(this.currentAction.right),
        down: Boolean(this.currentAction.down),
      };
    }

    const reactionDelay =
      difficulty === 'HARD' ? 8 : difficulty === 'NORMAL' ? 14 : 24;
    this.decisionCooldown = reactionDelay + Math.floor(Math.random() * 10);
    this.currentAction = {};

    if (cpu.rage >= 100 && dist < 158 && Math.random() < 0.55) {
      input.ragePressed = true;
      return input;
    }

    if (dist > 125) {
      if (towardLeft) this.currentAction.left = true;
      else this.currentAction.right = true;

      if (Math.random() < 0.08) {
        input.up = true;
      }
    } else if (dist > 78) {
      const roll = Math.random();
      if (roll < 0.32) {
        input.kickPressed = true;
      } else if (roll < 0.54) {
        input.down = true;
        input.kickPressed = true;
      } else if (roll < 0.72) {
        if (towardLeft) this.currentAction.left = true;
        else this.currentAction.right = true;
      } else if (roll < 0.85) {
        input.heavyPressed = true;
      } else {
        if (towardLeft) this.currentAction.right = true;
        else this.currentAction.left = true;
      }
    } else {
      const roll = Math.random();
      if (roll < 0.42) {
        input.punchPressed = true;
      } else if (roll < 0.66) {
        input.heavyPressed = true;
      } else if (roll < 0.82) {
        input.down = true;
        input.kickPressed = true;
      } else {
        if (towardLeft) this.currentAction.right = true;
        else this.currentAction.left = true;
      }
    }

    return {
      ...input,
      left: Boolean(this.currentAction.left),
      right: Boolean(this.currentAction.right),
      down: Boolean(this.currentAction.down),
    };
  }
}
