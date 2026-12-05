import { MAX_LEVEL, MERGE_COUNT, UNLOCK_COUNT } from '../core/config/levels';
import { canMerge, countWorkers, isMergeUnlocked } from '../core/merge';
import type { GameState, Role } from '../core/state';

export interface MergeButton {
  element: HTMLButtonElement;
  update: (state: GameState) => void;
}

function lowestLevel(state: GameState, role: Role): number {
  for (let l = 0; l <= MAX_LEVEL; l++) {
    if (isMergeUnlocked(state, role, l) && countWorkers(state, role, l) < MERGE_COUNT) return l;
    if (!isMergeUnlocked(state, role, l)) return l;
    if (countWorkers(state, role, l) >= MERGE_COUNT && l < MAX_LEVEL) continue;
    return l;
  }
  return 0;
}

export function createMergeButton(role: Role, onClick: () => void): MergeButton {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'upgrade-btn merge-btn disabled';
  element.id = `ui-merge-${role}`;
  element.disabled = true;
  element.onclick = onClick;

  const label = document.createElement('span');
  const note = document.createElement('span');
  note.className = 'merge-note';
  note.textContent = 'Needs Lv 2 Planter';
  element.append(label, note);

  let last = '';
  return {
    element,
    update(state) {
      const level = lowestLevel(state, role);
      const locked = !isMergeUnlocked(state, role, level);
      const count = countWorkers(state, role, level);
      const key = `${level}:${count}:${locked}`;
      if (key === last) return;
      last = key;
      const enabled = canMerge(state, role, level);
      if (locked) {
        label.textContent = `Need ${UNLOCK_COUNT} to unlock`;
        note.textContent = `${count}/${UNLOCK_COUNT}`;
      } else {
        label.textContent = `MERGE ${count}/${MERGE_COUNT}`;
        note.hidden = true;
      }
      note.hidden = !locked;
      element.disabled = !enabled;
      element.classList.toggle('disabled', !enabled);
    },
  };
}
