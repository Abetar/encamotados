export function captureViewport(layoutHeight: number, viewport: { height: number; offsetTop: number }) {
  return { height: Math.max(0, viewport.height), bottom: Math.max(0, layoutHeight - viewport.height - viewport.offsetTop) };
}
