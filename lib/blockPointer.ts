export function blockPointerAnchor(x: number, y: number, left: number, top: number, cellSize: number, width: number, height: number, lift = 0) {
  return {
    col: Math.round((x - left) / cellSize - width / 2),
    row: Math.round((y - top - lift) / cellSize - height / 2),
  };
}
