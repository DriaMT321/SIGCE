import type { PortalStep, PortalStepObserver } from './portal';

const cursorMarkup = `<svg width="23" height="28" viewBox="0 0 23 28" aria-hidden="true"><path d="M2 2v20l5.3-5.2 3.6 8.2 4.1-1.8-3.6-8.1H20L2 2Z" fill="#B5122B" stroke="#5B0B18" stroke-width="2" stroke-linejoin="round"/><path d="m5 7 9 8" stroke="#E1B43B" stroke-width="1.5" stroke-linecap="round"/></svg>`;

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(value, maximum));
}

export function createVisualCursor(): { show: PortalStepObserver; hide: () => void } {
  const host = document.createElement('div');
  host.id = 'sigce-assistant-visual-cursor';
  host.setAttribute('aria-hidden', 'true');
  Object.assign(host.style, { position: 'fixed', inset: '0', zIndex: '2147483647', pointerEvents: 'none' });
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `
    :host { position: fixed; inset: 0; z-index: 2147483647; pointer-events: none; opacity: 0; transition: opacity 160ms ease; }
    :host(.visible) { opacity: 1; }
    .target { position: fixed; box-sizing: border-box; border: 2px solid #B5122B; border-radius: 8px; background: rgba(181,18,43,.09); box-shadow: 0 0 0 4px rgba(181,18,43,.15); transition: left 280ms ease, top 280ms ease, width 280ms ease, height 280ms ease; }
    .target[data-action="warning"] { border-color: #e11d48; background: rgba(225,29,72,.1); box-shadow: 0 0 0 4px rgba(225,29,72,.18); }
    .pointer { position: fixed; width: 23px; height: 28px; filter: drop-shadow(0 3px 4px rgba(15,23,42,.3)); transition: left 280ms ease, top 280ms ease; }
    .pulse { position: fixed; width: 18px; height: 18px; border: 2px solid #E1B43B; border-radius: 50%; opacity: 0; }
    :host([data-action="click"].visible) .pulse { animation: clickPulse 620ms ease-out; }
    :host([data-action="click"].visible) .pointer { animation: clickPress 620ms ease-in-out; }
    :host([data-action="write"].visible) .target { animation: writePulse 680ms ease-in-out; }
    .label { position: fixed; max-width: 240px; padding: 6px 10px; border-radius: 8px; background: #5B0B18; color: #fff; font: 600 12px/1.35 -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; box-shadow: 0 6px 16px rgba(15,23,42,.25); border: 1px solid rgba(225,180,59,.6); transition: left 280ms ease, top 280ms ease; }
    @keyframes clickPulse { 0% { transform: translate(-5px,-5px) scale(.45); opacity: .9; } 70% { transform: translate(-5px,-5px) scale(2.7); opacity: .38; } 100% { transform: translate(-5px,-5px) scale(3.2); opacity: 0; } }
    @keyframes clickPress { 0%,100% { transform: translateY(0) scale(1); } 30%,65% { transform: translateY(2px) scale(.9); } }
    @keyframes writePulse { 0%,100% { box-shadow: 0 0 0 4px rgba(181,18,43,.15); } 50% { box-shadow: 0 0 0 7px rgba(225,180,59,.28); } }
    @media (prefers-reduced-motion: reduce) { :host, .target, .pointer, .label { transition: none; } :host([data-action="click"].visible) .pulse, :host([data-action="click"].visible) .pointer, :host([data-action="write"].visible) .target { animation: none; } }
  `;
  const target = document.createElement('div');
  target.className = 'target';
  const pointer = document.createElement('div');
  pointer.className = 'pointer';
  pointer.innerHTML = cursorMarkup;
  const pulse = document.createElement('div');
  pulse.className = 'pulse';
  const label = document.createElement('div');
  label.className = 'label';
  shadow.append(style, target, pulse, pointer, label);
  document.documentElement.append(host);

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let hideTimer: number | undefined;

  const hide = () => {
    window.clearTimeout(hideTimer);
    host.classList.remove('visible');
  };

  const show = async (step: PortalStep) => {
    window.clearTimeout(hideTimer);
    if (!step.element.isConnected) return;
    step.element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    await wait(reducedMotion ? 0 : 40);
    const rect = step.element.getBoundingClientRect();
    if (!step.element.isConnected || rect.width === 0 || rect.height === 0) return;

    target.style.left = `${rect.left - 4}px`;
    target.style.top = `${rect.top - 4}px`;
    target.style.width = `${rect.width + 8}px`;
    target.style.height = `${rect.height + 8}px`;
    target.dataset.action = step.action;
    host.dataset.action = step.action;
    pointer.dataset.action = step.action;

    pointer.style.left = `${clamp(rect.left + Math.min(18, rect.width / 2), 4, window.innerWidth - 25)}px`;
    pointer.style.top = `${clamp(rect.top + Math.min(12, rect.height / 2), 4, window.innerHeight - 30)}px`;
    pulse.style.left = `${clamp(rect.left + Math.min(18, rect.width / 2), 4, window.innerWidth - 25)}px`;
    pulse.style.top = `${clamp(rect.top + Math.min(12, rect.height / 2), 4, window.innerHeight - 30)}px`;
    label.textContent = step.label;
    label.style.left = `${clamp(rect.left + 20, 8, Math.max(8, window.innerWidth - 230))}px`;
    label.style.top = `${rect.top > 44 ? rect.top - 42 : Math.min(rect.bottom + 8, window.innerHeight - 38)}px`;
    host.classList.add('visible');

    await wait(reducedMotion ? 80 : step.action === 'click' ? 280 : 540);
    if (step.action === 'done' || step.action === 'warning') {
      hideTimer = window.setTimeout(hide, 2300);
    }
  };

  return { show, hide };
}
