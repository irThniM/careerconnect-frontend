import { useLayoutEffect, useRef } from 'react';

export function useJobPanelHeight() {
  const panelRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const grid = panel?.parentElement;
    if (!panel || !grid) return;

    let frame = 0;
    const measure = () => {
      frame = 0;
      const stickyTop = parseFloat(getComputedStyle(panel).top);
      if (!Number.isFinite(stickyTop)) return;

      // Use the grid's natural position so the panel height does not depend on its own sticky position.
      const top = Math.max(grid.getBoundingClientRect().top, stickyTop);
      const trayTop = document.getElementById('job-comparison-tray')?.getBoundingClientRect().top;
      const bottom = Math.min(window.innerHeight, trayTop ?? window.innerHeight);
      panel.style.setProperty('--job-panel-available-height', `${Math.max(160, Math.floor(bottom - top - 16))}px`);
    };
    function scheduleMeasure() {
      if (!frame) frame = window.requestAnimationFrame(measure);
    }

    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(document.body);
    measure();
    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    window.addEventListener('resize', scheduleMeasure);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scheduleMeasure);
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, []);

  return panelRef;
}
