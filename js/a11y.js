/**
 * Minimal accessibility helpers: focus trap and dialog ARIA.
 */

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Trap focus inside `root` while it is open.
 * Returns a cleanup function that removes the listener and restores focus.
 * @param {HTMLElement} root
 * @param {{ initial?: HTMLElement|null, onEscape?: () => void }} opts
 */
export function trapFocus(root, opts = {}) {
  if (!root) return () => {};

  const previouslyFocused = document.activeElement;
  root.setAttribute('role', root.getAttribute('role') || 'dialog');
  root.setAttribute('aria-modal', 'true');

  const focusables = () =>
    Array.from(root.querySelectorAll(FOCUSABLE)).filter(
      (el) => el.offsetParent !== null || el === document.activeElement
    );

  const initial =
    opts.initial ||
    focusables().find((el) => !el.disabled && el.tabIndex !== -1) ||
    root;

  // Defer so the element is visible/painted
  requestAnimationFrame(() => {
    try {
      initial.focus({ preventScroll: true });
    } catch {
      /* ignore */
    }
  });

  function onKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (typeof opts.onEscape === 'function') opts.onEscape();
      return;
    }
    if (e.key !== 'Tab') return;

    const list = focusables();
    if (list.length === 0) {
      e.preventDefault();
      return;
    }
    const first = list[0];
    const last = list[list.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || !root.contains(document.activeElement)) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last || !root.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  root.addEventListener('keydown', onKey);

  return function release() {
    root.removeEventListener('keydown', onKey);
    root.removeAttribute('aria-modal');
    try {
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus({ preventScroll: true });
      }
    } catch {
      /* ignore */
    }
  };
}

/**
 * Mark a modal container as a dialog for screen readers.
 * Call once at setup; trapFocus will reinforce while open.
 */
export function markDialog(el, label) {
  if (!el) return;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  if (label) el.setAttribute('aria-label', label);
}
