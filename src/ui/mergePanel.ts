import { countWorkers, canMerge, isMergeUnlocked } from '../core/merge';
import { MAX_LEVEL, MERGE_COUNT, TREE_LEVEL_COLORS, UNLOCK_COUNT, levelMultiplier } from '../core/config/levels';
import type { GameState, Role } from '../core/state';

const ROLE_INFO: Partial<Record<Role, { title: string; icon: string }>> = {
  planter: { title: 'Merge Planters', icon: '\u{1F331}' },
  lumberjack: { title: 'Merge Lumberjacks', icon: '\u{1FA93}' },
  carrier: { title: 'Merge Carriers', icon: '\u{1F4E6}' },
};

function multiplierText(level: number): string {
  return `x${levelMultiplier(level).toFixed(1).replace(/\.0$/, '')}`;
}

/** `merge` performs the merge through the game's progression and returns whether it succeeded. */
export function openMergePanel(state: GameState, role: Role, merge: (level: number) => boolean): void {
  const info = ROLE_INFO[role];
  if (!info) return;
  document.getElementById('merge-modal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'merge-modal';
  modal.className = 'blessings-modal';
  modal.innerHTML = `<div class="blessings-backdrop"></div><div class="blessings-panel"><div class="blessings-header"><div class="blessings-title">${info.title}</div><button type="button" class="blessings-close" id="merge-close">&#10006;</button></div><div class="blessings-list merge-list" id="merge-list"></div></div>`;
  document.body.appendChild(modal);
  modal.querySelector('.blessings-backdrop')!.addEventListener('click', () => modal.remove());
  modal.querySelector('#merge-close')!.addEventListener('click', () => modal.remove());
  modal.querySelector('.blessings-panel')!.addEventListener('click', (e) => e.stopPropagation());

  const list = modal.querySelector('#merge-list')!;
  const render = () => {
    list.innerHTML = '';
    for (let level = 0; level <= MAX_LEVEL; level++) {
      const owned = countWorkers(state, role, level);
      const row = document.createElement('div');
      row.className = 'merge-row';

      const badge = document.createElement('span');
      badge.className = 'merge-badge';
      badge.textContent = String(level + 1);
      badge.style.background = TREE_LEVEL_COLORS[level];

      const ownedEl = document.createElement('span');
      ownedEl.className = 'merge-owned';
      ownedEl.textContent = `${info.icon} ${owned}`;

      const valueEl = document.createElement('span');
      valueEl.className = 'merge-value';
      valueEl.textContent = multiplierText(level);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'merge-action';
      if (level === MAX_LEVEL) {
        btn.textContent = 'MAX';
        btn.disabled = true;
      } else if (!isMergeUnlocked(state, role, level)) {
        btn.textContent = `${owned}/${UNLOCK_COUNT}`;
        btn.title = `Own ${UNLOCK_COUNT} to unlock merging`;
        btn.disabled = true;
      } else {
        btn.textContent = `MERGE ${MERGE_COUNT}`;
        btn.disabled = !canMerge(state, role, level);
        btn.onclick = () => { if (merge(level)) render(); };
      }
      row.append(badge, ownedEl, valueEl, btn);
      list.appendChild(row);
    }
  };
  render();
}
