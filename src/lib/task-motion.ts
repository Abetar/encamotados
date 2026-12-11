/** Animate only a confirmed mutation; a failed request always leaves the row intact. */
export async function animateTaskExit(id: string, action: 'complete' | 'delete') {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const row = document.querySelector<HTMLElement>(`[data-task-id="${CSS.escape(id)}"]`);
  if (!row?.animate) return;
  row.dataset.leaving = action;
  const style = getComputedStyle(row);
  const animation = row.animate([
    { height: `${row.getBoundingClientRect().height}px`, opacity: 1, paddingTop: style.paddingTop, paddingBottom: style.paddingBottom, marginTop: '0px', marginBottom: '0px', borderWidth: '1px', transform: 'none' },
    { height: `${row.getBoundingClientRect().height}px`, opacity: .5, offset: .5, transform: action === 'delete' ? 'translateX(18px) scale(.97)' : 'translateY(-4px) scale(.98)' },
    { height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px', marginTop: '-6px', marginBottom: '-6px', borderWidth: '0px', transform: action === 'delete' ? 'translateX(32px) scale(.94)' : 'translateY(-8px) scale(.96)' },
  ], { duration: 380, easing: 'cubic-bezier(.25,.8,.25,1)', fill: 'forwards' });
  await animation.finished.catch(() => {});
}
