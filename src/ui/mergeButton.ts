import { MERGE_COUNT, UNLOCK_COUNT } from '../core/config/levels';
import { canMerge, countWorkers, isMergeUnlocked, mergeTargetLevel } from '../core/merge';
import type { GameState, Role } from '../core/state';

export interface MergeButton {
  element: HTMLButtonElement;
  update: (state: GameState) => void;
}

export function createMergeButton(role: Role, onClick: () => void): MergeButton {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'upgrade-btn merge-btn locked';
  element.id = `ui-merge-${role}`;
  element.onclick = onClick;

  const label = document.createElement('span');
  const note = document.createElement('span');
  note.className = 'merge-note';
  element.append(label, note);

  let last = '';
  return {
    element,
    update(state) {
      const level = mergeTargetLevel(state, role);
      const unlocked = isMergeUnlocked(state, role, level);
      const count = countWorkers(state, role, level);
      const ready = canMerge(state, role, level);
      const key = `${level}:${count}:${unlocked}:${ready}`;
      if (key === last) return;
      last = key;
      if (unlocked) {
        label.textContent = `MERGE ${MERGE_COUNT} → 1`;
        note.textContent = `Lv ${level + 1}: ${count} owned`;
      } else {
        label.textContent = `Need ${UNLOCK_COUNT} to unlock`;
        note.textContent = `${count}/${UNLOCK_COUNT}`;
      }
      element.classList.toggle('locked', !ready);
    },
  };
}
