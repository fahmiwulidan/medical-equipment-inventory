/**
 * Apple-Style Custom Dropdown Helper (Vanilla JS, Zero Dependencies)
 * Menggantikan tampilan <select> bawaan browser dengan custom dropdown ala Apple
 * sambil tetap menyinkronkan nilai & event "change" ke <select> asli.
 */
(function (global) {
  'use strict';

  const CHEVRON_SVG =
    '<svg class="apple-select-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="6 9 12 15 18 9"></polyline>' +
    '</svg>';

  const CHECK_SVG =
    '<svg class="apple-select-check" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="20 6 9 17 4 12"></polyline>' +
    '</svg>';

  const registry = new Map(); // selectEl -> instance
  let activeInstance = null;
  const nativeValueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');

  function closeActive() {
    if (!activeInstance) return;
    const inst = activeInstance;
    activeInstance = null;
    inst.wrapper.classList.remove('is-open');
    inst.trigger.setAttribute('aria-expanded', 'false');
    inst.menu.classList.remove('is-open', 'open-up');
    setTimeout(() => {
      if (activeInstance !== inst && inst.menu.parentNode === document.body) {
        inst.menu.style.display = 'none';
      }
    }, 180);
  }

  function positionMenu(inst) {
    const rect = inst.trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const gap = 6;
    const maxMenuH = 240;

    // Ensure width fits comfortably and never clips off screen
    const desiredW = Math.max(rect.width, inst.isCompact ? 132 : rect.width);
    const width = Math.min(desiredW, vw - margin * 2);
    let left = rect.left;
    if (left + width > vw - margin) left = vw - margin - width;
    if (left < margin) left = margin;

    inst.menu.style.display = 'block';
    inst.menu.style.width = `${width}px`;
    inst.menu.style.left = `${left}px`;

    const spaceBelow = vh - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;
    const openUp = spaceBelow < 170 && spaceAbove > spaceBelow;

    if (openUp) {
      const avail = Math.min(maxMenuH, Math.max(120, spaceAbove));
      inst.menu.style.maxHeight = `${avail}px`;
      inst.menu.style.top = 'auto';
      inst.menu.style.bottom = `${vh - rect.top + gap}px`;
      inst.menu.classList.add('open-up');
    } else {
      const avail = Math.min(maxMenuH, Math.max(120, spaceBelow));
      inst.menu.style.maxHeight = `${avail}px`;
      inst.menu.style.bottom = 'auto';
      inst.menu.style.top = `${rect.bottom + gap}px`;
      inst.menu.classList.remove('open-up');
    }
  }

  function openMenu(inst) {
    if (inst.select.disabled) return;
    if (activeInstance && activeInstance !== inst) {
      closeActive();
    }
    buildOptions(inst);
    activeInstance = inst;
    if (inst.menu.parentNode !== document.body) {
      document.body.appendChild(inst.menu);
    }
    positionMenu(inst);

    inst.wrapper.classList.add('is-open');
    inst.trigger.setAttribute('aria-expanded', 'true');

    // Trigger CSS transition on next frame
    requestAnimationFrame(() => {
      if (activeInstance === inst) {
        inst.menu.classList.add('is-open');
        const selectedOpt = inst.menu.querySelector('.apple-select-option.is-selected');
        if (selectedOpt) selectedOpt.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function syncSelection(select) {
    const inst = registry.get(select);
    if (!inst) return;
    const selected = select.options[select.selectedIndex];
    const labelText = selected ? selected.textContent : '';
    inst.label.textContent = labelText || 'Pilih...';
    inst.label.classList.toggle('is-placeholder', !select.value && Boolean(selected));

    const currentVal = nativeValueDesc.get.call(select);
    inst.menu.querySelectorAll('.apple-select-option').forEach(btn => {
      const isSel = btn.dataset.value === currentVal;
      btn.classList.toggle('is-selected', isSel);
      btn.setAttribute('aria-selected', isSel ? 'true' : 'false');
    });
  }

  function buildOptions(inst) {
    const { select, menu } = inst;
    const currentVal = nativeValueDesc.get.call(select);
    menu.innerHTML = '';

    Array.from(select.options).forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'apple-select-option';
      btn.setAttribute('role', 'option');
      btn.dataset.value = opt.value;
      btn.dataset.index = String(idx);
      if (opt.disabled) btn.disabled = true;

      const isSelected = opt.value === currentVal && select.selectedIndex === idx;
      if (isSelected) {
        btn.classList.add('is-selected');
        btn.setAttribute('aria-selected', 'true');
      } else {
        btn.setAttribute('aria-selected', 'false');
      }

      const span = document.createElement('span');
      span.className = 'apple-select-option-text';
      span.textContent = opt.textContent;
      btn.appendChild(span);

      const checkWrap = document.createElement('span');
      checkWrap.className = 'apple-select-option-check';
      checkWrap.innerHTML = CHECK_SVG;
      btn.appendChild(checkWrap);

      btn.addEventListener('click', e => {
        e.stopPropagation();
        if (opt.disabled) return;
        const prevIdx = select.selectedIndex;
        select.selectedIndex = idx;
        syncSelection(select);
        closeActive();
        if (prevIdx !== idx) {
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
        inst.trigger.focus({ preventScroll: true });
      });

      menu.appendChild(btn);
    });
  }

  function enhance(select) {
    if (!select || registry.has(select)) return;

    const isCompact = select.id === 'pageSizeSelect' || select.classList.contains('is-compact');
    const wrapper = document.createElement('div');
    wrapper.className = 'apple-select' + (isCompact ? ' is-compact' : '');
    if (select.style.width === 'auto') {
      wrapper.classList.add('is-auto');
    }

    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);
    select.classList.add('apple-select-native');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'apple-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    if (select.getAttribute('aria-label')) {
      trigger.setAttribute('aria-label', select.getAttribute('aria-label'));
    }

    const label = document.createElement('span');
    label.className = 'apple-select-label';
    trigger.appendChild(label);

    const iconWrap = document.createElement('span');
    iconWrap.className = 'apple-select-icon';
    iconWrap.innerHTML = CHEVRON_SVG;
    trigger.appendChild(iconWrap);

    wrapper.appendChild(trigger);

    const menu = document.createElement('div');
    menu.className = 'apple-select-menu';
    menu.setAttribute('role', 'listbox');
    menu.style.display = 'none';

    const inst = { select, wrapper, trigger, label, menu, isCompact };
    registry.set(select, inst);

    // Keep UI synced whenever JS programmatically reads/sets select.value
    if (nativeValueDesc && nativeValueDesc.configurable) {
      Object.defineProperty(select, 'value', {
        configurable: true,
        get() {
          return nativeValueDesc.get.call(this);
        },
        set(val) {
          nativeValueDesc.set.call(this, val);
          syncSelection(this);
        }
      });
    }

    // Rebuild custom options automatically when <select> children change (e.g. populateUnitDropdowns)
    const observer = new MutationObserver(() => {
      syncSelection(select);
      if (activeInstance === inst) buildOptions(inst);
    });
    observer.observe(select, { childList: true, subtree: true });

    select.addEventListener('change', () => syncSelection(select));

    trigger.addEventListener('click', e => {
      e.stopPropagation();
      if (activeInstance === inst) closeActive();
      else openMenu(inst);
    });

    trigger.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMenu(inst);
      }
    });

    syncSelection(select);
  }

  function enhanceAll(root = document) {
    root.querySelectorAll('select.form-control').forEach(enhance);
  }

  document.addEventListener('click', e => {
    if (!activeInstance) return;
    if (activeInstance.wrapper.contains(e.target) || activeInstance.menu.contains(e.target)) return;
    closeActive();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && activeInstance) {
      const trigger = activeInstance.trigger;
      closeActive();
      trigger.focus({ preventScroll: true });
    }
  });

  window.addEventListener('resize', () => {
    if (activeInstance) positionMenu(activeInstance);
  });

  window.addEventListener('scroll', e => {
    if (!activeInstance) return;
    if (e.target && activeInstance.menu.contains(e.target)) return;
    positionMenu(activeInstance);
  }, true);

  document.addEventListener('DOMContentLoaded', () => enhanceAll());

  global.AppleSelect = {
    enhance,
    enhanceAll,
    sync: syncSelection,
    closeAll: closeActive
  };
})(window);
