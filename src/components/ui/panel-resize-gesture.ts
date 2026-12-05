let activeResize: (() => void) | null = null;

/** Pointer lifetime shared by the two workspace panel edges. Width writes stay
 * synchronous and outside React; only the final width is committed by callers. */
export function beginPanelResize(
  event: { pointerId: number; currentTarget: HTMLElement },
  onMove: (event: PointerEvent) => void,
  onEnd: (released: boolean) => void,
): (() => void) | null {
  // Two fingers on different panel edges still represent one resize gesture.
  if (activeResize) return null;
  const handle = event.currentTarget;
  const { pointerId } = event;
  const { cursor, userSelect } = document.body.style;
  let ended = false;
  const move = (next: PointerEvent) => {
    if (next.pointerId === pointerId) onMove(next);
  };
  const finish = (released = false) => {
    if (ended) return;
    ended = true;
    activeResize = null;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("blur", dispose);
    document.body.style.cursor = cursor;
    document.body.style.userSelect = userSelect;
    handle.removeAttribute("data-resizing");
    onEnd(released);
  };
  const up = (next: PointerEvent) => {
    if (next.pointerId === pointerId) finish(true);
  };
  const cancel = (next: PointerEvent) => {
    if (next.pointerId === pointerId) finish();
  };
  const dispose = () => finish();
  activeResize = dispose;
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("blur", dispose);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
  handle.setAttribute("data-resizing", "");
  return dispose;
}
