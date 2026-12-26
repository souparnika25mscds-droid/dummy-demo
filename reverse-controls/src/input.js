/**
 * Handles keyboard input and supports toggling reversed controls.
 */
export class InputHandler {
  constructor() {
    this.keys = new Set();
    this.reversed = false;

    const gameKeys = new Set([
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space',
    ]);

    window.addEventListener('keydown', (e) => {
      if (gameKeys.has(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  /**
   * Returns normalized movement vector { x, y }, inverted when reversed is true.
   */
  getMovementVector() {
    let x = 0;
    let y = 0;

    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;

    if (this.reversed) {
      x = -x;
      y = -y;
    }

    return { x, y };
  }
}
