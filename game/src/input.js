// input.js — keyboard + mouse for the open world: WASD/arrows move or sail, Shift
// sprints, E boards/steps ashore, M opens the sea chart, 1/2 pick the delivery
// route, Space rings the ferry bell, mouse click sets a walk waypoint / sail course.
'use strict';
var NF = window.NF;

NF.createInputState = function createInputState() {
  return { keys: {}, mouseX: 0, mouseY: 0, mouseWorldX: 0, mouseWorldY: 0, mouseDown: false };
};

NF.attachInputHandlers = function attachInputHandlers(game, canvas) {
  var input = game.input;
  var keyMap = { KeyW: 'w', ArrowUp: 'w', KeyA: 'a', ArrowLeft: 'a', KeyS: 's', ArrowDown: 's',
    KeyD: 'd', ArrowRight: 'd', ShiftLeft: 'shift', ShiftRight: 'shift' };
  window.addEventListener('keydown', function onKeyDown(event) {
    if (keyMap[event.code]) { input.keys[keyMap[event.code]] = true; event.preventDefault(); }
    if (event.repeat) return;
    if (event.code === 'KeyE') NF.toggleBoardingTheFerry(game);
    if (event.code === 'KeyM') game.chartOpen = !game.chartOpen;
    if (event.code === 'Escape') game.chartOpen = false;
    if (event.code === 'Digit1') NF.chooseRoute(game, 'safe');
    if (event.code === 'Digit2') NF.chooseRoute(game, 'reef');
    if (event.code === 'Space') {
      event.preventDefault();
      game.ferry.bellRungAt = game.time;
      NF.showToast(game, game.player.aboardFerry ? '🔔 The ferry bell rings across the water — gulls scatter!' : '🔔 You ring the dock bell. Somewhere, a recipient looks up.');
    }
    if (event.code === 'KeyH') game.helpOpen = !game.helpOpen;
  });
  window.addEventListener('keyup', function onKeyUp(event) {
    if (keyMap[event.code]) input.keys[keyMap[event.code]] = false;
  });
  function trackMouse(event) {
    var rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
    input.mouseWorldX = game.camera.x + (input.mouseX - canvas.width / 2) / game.camera.zoom;
    input.mouseWorldY = game.camera.y + (input.mouseY - canvas.height / 2) / game.camera.zoom;
  }
  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', function onMouseDown(event) {
    trackMouse(event); input.mouseDown = true;
    var mm = game.minimapRect;
    if (mm && input.mouseX >= mm.x && input.mouseX <= mm.x + mm.w && input.mouseY >= mm.y && input.mouseY <= mm.y + mm.h) {
      game.chartOpen = true; return; // click the minimap to open the full chart
    }
    if (!game.player.aboardFerry && !game.chartOpen) {
      game.player.waypoint = { x: input.mouseWorldX, y: input.mouseWorldY };
      NF.showToast(game, 'Waypoint set — Wren walks there (WASD overrides)');
    }
  });
  window.addEventListener('mouseup', function onMouseUp() { input.mouseDown = false; });
};
