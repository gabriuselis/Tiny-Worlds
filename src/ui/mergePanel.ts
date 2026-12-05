import { countWorkers, canMerge, doMerge, isMergeUnlocked } from '../core/merge';
import { TREE_LEVEL_COLORS, VALUE_MULT } from '../core/config/levels';
import { MAX_LEVEL } from '../core/config/levels';
import type { GameState, Role } from '../core/state';

const ROLE_COLOR: Record<Role, string> = { planter: '#3b82f6', lumberjack: '#ef4444', carrier: '#eab308', miner: '#888', prospector: '#888', engineer: '#888' };
const ROLE_TITLE: Record<Role, string> = { planter: 'Merge Planters', lumberjack: 'Merge Lumberjacks', carrier: 'Merge Carriers', miner: '', prospector: '', engineer: '' };
const ROLE_ICON: Record<Role, string> = { planter: '🌱', lumberjack: '🪓', carrier: '📦', miner: '', prospector: '', engineer: '' };

export function openMergePanel(state: GameState, role: Role, onChange: () => void): void {
  const existing = document.getElementById('merge-modal');
  if (existing) existing.remove();
  const modal = document.createElement('div');
  modal.id = 'merge-modal';
  modal.className = 'blessings-modal';
  modal.innerHTML = `<div class="blessings-backdrop"></div><div class="blessings-panel"><div class="blessings-header"><div class="blessings-title">${ROLE_TITLE[role]}</div><button type="button" class="blessings-close" id="merge-close">&#10006;</button></div><div class="blessings-list" id="merge-list"></div></div>`;
  document.body.appendChild(modal);
  modal.querySelector('.blessings-backdrop')!.addEventListener('click', () => modal.remove());
  modal.querySelector('#merge-close')!.addEventListener('click', () => modal.remove());
  modal.querySelector('.blessings-panel')!.addEventListener('click', (e) => e.stopPropagation());

  const render = () => {
    const list = modal.querySelector('#merge-list')!;
    list.innerHTML = '';
    for (let level = 0; level <= MAX_LEVEL; level++) {
      const owned = countWorkers(state, role, level);
      const unlocked = isMergeUnlocked(state, role, level);
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.alignItems = 'center';
      row.style.gap = '8px';
      row.style.padding = '6px 0';
      const icon = document.createElement('span');
      icon.textContent = ROLE_ICON[role];
      icon.style.color = ROLE_COLOR[role];
      const badge = document.createElement('span');
      badge.textContent = String(level + 1);
      badge.style.background = TREE_LEVEL_COLORS[level];
      badge.style.borderRadius = '50%';
      badge.style.padding = '0 4px';
      icon.appendChild(badge);
      const ownedEl = document.createElement('span');
      ownedEl.textContent = String(owned);
      const valueEl = document.createElement('span');
      valueEl.textContent = `x${Math.pow(VALUE_MULT, level).toFixed(1).replace(/\.0$/, '')}`;
      // fix formatting: keep one decimal-ish as examples: x1, x3.2, x10.2, x32.8, x104.9
      valueEl.textContent = `x${[1, 3.2, 10.24, 32.768, 104.8576][level].toFixed(1).replace(/\.0$/, '')}`.replace('x1.0','x1');
      const treeEl = document.createElement('span');
      treeEl.textContent = role === 'planter' ? '🌲' : (role === 'lumberjack' ? 'chops' : 'carries');
      treeEl.style.color = TREE_LEVEL_COLORS[level];
      const btn = document.createElement('button');
      btn.type = 'button';
      if (level === MAX_LEVEL) {
        btn.textContent = 'MAX';
        btn.disabled = true;
      } else if (!unlocked) {
        btn.textContent = `Have ${owned}/${45} to unlock`;
        btn.disabled = true;
      } else {
        btn.textContent = 'MERGE 3';
        btn.disabled = !canMerge(state, role, level);
        btn.onclick = () => { doMerge(state, role, level); onChange(); render(); };
      }
      row.append(icon, ownedEl, valueEl, treeEl, btn);
      list.appendChild(row);
    }
  };
  render();
}
