// Keyboard and mouse input for Emberfall Vale. WASD or arrows to move,
// Shift to sprint, Space or click to swing the axe, E to gather, Q to eat,
// C to cook by a fire, B for the build menu, 1-4 to pick a recipe, Esc to
// pause. The mouse position is tracked in world coordinates for aiming
// and for the build ghost preview.
export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    mouseX: 0,
    mouseY: 0,
    mouseWorldX: 0,
    mouseWorldY: 0,
    mouseDown: false,
    clicked: false,
    pressedKeys: new Set(),
  };

  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };

  window.addEventListener('keydown', (event) => {
    const mapped = keyMap[event.code];
    if (mapped) {
      input[mapped] = true;
      event.preventDefault();
    }
    if (event.code === 'Space') event.preventDefault();
    input.pressedKeys.add(event.code);
  });

  window.addEventListener('keyup', (event) => {
    const mapped = keyMap[event.code];
    if (mapped) input[mapped] = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });

  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      input.mouseDown = true;
      input.clicked = true;
    }
  });

  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });

  return input;
}

export function consumeKey(input, code) {
  if (input.pressedKeys.has(code)) {
    input.pressedKeys.delete(code);
    return true;
  }
  return false;
}

export function consumeClick(input) {
  if (input.clicked) {
    input.clicked = false;
    return true;
  }
  return false;
}
