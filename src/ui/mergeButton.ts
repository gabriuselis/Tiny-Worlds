import { BASE_LEVEL, MERGE_COUNT } from '../core/config/levels';
import { canMerge, countWorkers, isMergeUnlocked } from '../core/merge';
import type { GameState, Role } from '../core/state';

export interface MergeButton {
  element: HTMLButtonElement;
  update: (state: GameState) => void;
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
      const count = countWorkers(state, role, BASE_LEVEL);
      const locked = !isMergeUnlocked(state, role);
      const key = `${count}:${locked}`;
      if (key === last) return;
      last = key;
      const enabled = canMerge(state, role);
      label.textContent = `MERGE ${count}/${MERGE_COUNT}`;
      note.hidden = !locked;
      element.disabled = !enabled;
      element.classList.toggle('disabled', !enabled);
    },
  };
}
