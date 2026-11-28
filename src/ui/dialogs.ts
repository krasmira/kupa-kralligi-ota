let supportsDisplayTransition: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
  return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

export async function closeTopLayer(dialog: HTMLDialogElement): Promise<void> {
  if (!dialog.open) return;

  if (!supportsTopLayerExit()) {
    if (dialog.hasAttribute('data-closing')) return;
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }

  dialog.close();
}

const LIST_SELECTOR =
  '#questsList, #achievementsList, #statsGrid, #loginCalendarGrid, #leaderboardList, #bestiaryGrid, #bpTiersList, #mapSeasonsList';

export function openTopLayer(dialog: HTMLDialogElement): void {
  dialog.removeAttribute('data-closing');
  if (!dialog.open) {
    dialog.showModal();
    // UX: one-shot staggered entrance for list rows (only on open, never on re-render)
    const lists = dialog.querySelectorAll<HTMLElement>(LIST_SELECTOR);
    lists.forEach((el) => {
      el.classList.remove('ui-enter');
      void el.offsetWidth;
      el.classList.add('ui-enter');
      window.setTimeout(() => el.classList.remove('ui-enter'), 900);
    });
  }
}

export function wireLightDismissDialog(dialog: HTMLDialogElement, onDismiss?: () => void): void {
  // Route native cancel (Esc / closedby light dismiss) through closeTopLayer for animated exit
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    void closeTopLayer(dialog);
  });

  dialog.addEventListener('close', () => {
    onDismiss?.();
  });

  // Fallback for browsers without native <dialog closedby="any"> support (e.g., Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const insideContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (insideContent) return;
      void closeTopLayer(dialog);
    });
  }
}
