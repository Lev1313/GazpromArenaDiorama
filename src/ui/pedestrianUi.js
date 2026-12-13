import './pedestrianUi.css';

export function installPedestrianUi(root, pedestrian, modes, hud, canvas) {
  const button = document.createElement('button');
  button.id = 'walk'; button.type = 'button';
  root.querySelector('#drive').after(button);
  const panel = document.createElement('section');
  panel.id = 'pedestrianPanel'; panel.setAttribute('aria-label', 'Прогулка');
  panel.innerHTML = `<strong>Прогулка по парковке</strong>
    <p>WASD — ходьба · Shift — быстрее<br>Перетаскивай сцену — повернуть камеру</p>
    <p id="walkStatus" role="status"></p>
    <button type="button" id="walkReset">Вернуться</button>
    <button type="button" id="walkExit">Завершить прогулку</button>`;
  root.appendChild(panel);
  const stick = document.createElement('div');
  stick.className = 'arena-walk-stick';
  stick.setAttribute('aria-hidden','true');
  stick.innerHTML = '<span></span>';
  root.appendChild(stick);
  const keyboard = new Set(), touch = new Set();
  const movement = ['KeyW','KeyA','KeyS','KeyD'];
  const codes = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight']);
  function render() {
    const active = pedestrian.state.active;
    button.textContent = active ? 'К обзору' : 'Прогулка';
    button.setAttribute('aria-pressed', String(active)); panel.hidden = !active;
    root.querySelector('#full-hud').classList.toggle('walking', active);
    stick.hidden = !active || pedestrian.state.mode !== 'onFoot' || root.dataset.arenaScreen !== 'play';
    if(stick.hidden && stickPointer!==null)releaseStick();
    if (active) root.querySelector('#hint').textContent = 'WASD — ходьба · Shift — быстрее · мышь — камера · Esc — обзор';
    const status = panel.querySelector('#walkStatus');
    status.textContent = !hud.state.running ? 'Пауза'
      : pedestrian.state.contact ? 'Препятствие — обойди сбоку' : 'Осмотри автомобили';
    status.hidden = hud.state.running && !pedestrian.state.contact;
  }
  button.addEventListener('click', () => { modes.walk(!pedestrian.state.active); render(); });
  panel.querySelector('#walkExit').addEventListener('click', () => { modes.walk(false); render(); });
  panel.querySelector('#walkReset').addEventListener('click', () => { pedestrian.resetPosition(); render(); });
  const typing = e => ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName) || e.target?.isContentEditable;
  function keydown(e) {
    if (!pedestrian.state.active || typing(e) || e.ctrlKey || e.altKey || e.metaKey) return;
    if (codes.has(e.code)) {
      e.preventDefault();
      if(hud.state.running){keyboard.add(e.code);refreshKey(e.code);}
    }
    if (e.code === 'Escape' && !e.repeat) { modes.walk(false); render(); }
  }
  const refreshKey = code => pedestrian.setKey(code,keyboard.has(code)||touch.has(code));
  function keyup(e) { if(codes.has(e.code)){keyboard.delete(e.code);refreshKey(e.code);} }
  let stickPointer = null;
  function releaseStick(event) {
    if(event && event.pointerId!==stickPointer)return;
    const id=stickPointer;
    stickPointer=null;
    if(id!==null&&stick.hasPointerCapture(id))stick.releasePointerCapture(id);
    touch.clear();
    movement.forEach(refreshKey);
    stick.style.removeProperty('--stick-x');stick.style.removeProperty('--stick-y');
  }
  function moveStick(e) {
    if(e.pointerId!==stickPointer)return;
    const box=stick.getBoundingClientRect();
    const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2;
    const max=26,scale=Math.min(1,max/(Math.hypot(x,y)||1));
    stick.style.setProperty('--stick-x',x*scale+'px');stick.style.setProperty('--stick-y',y*scale+'px');
    touch.clear();
    if(hud.state.running) {
      if(x<-9)touch.add('KeyA');
      if(x>9)touch.add('KeyD');
      if(y<-9)touch.add('KeyW');
      if(y>9)touch.add('KeyS');
    }
    movement.forEach(refreshKey);
  }
  function startStick(e) {
    if(stickPointer!==null||!e.isPrimary||stick.hidden)return;
    e.preventDefault();stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);
    moveStick(e);
  }
  stick.addEventListener('pointerdown',startStick);
  stick.addEventListener('pointermove',moveStick);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(name,releaseStick);
  const clear = () => { keyboard.clear();releaseStick();pedestrian.clearKeys(); };
  const visibility = () => { if (document.hidden) clear(); };
  let pointer = null;
  function down(e) {
    if (!pedestrian.state.active || e.button !== 0) return;
    pointer = { id: e.pointerId, x: e.clientX }; canvas.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!pointer || pointer.id !== e.pointerId) return;
    pedestrian.rotateCamera((e.clientX - pointer.x) * -.006); pointer.x = e.clientX;
  }
  const release = () => { pointer = null; };
  window.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup);
  window.addEventListener('blur', clear); document.addEventListener('visibilitychange', visibility);
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, release);
  render();
  return { render, dispose() {
    clear(); button.remove(); panel.remove(); stick.remove();
    window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup);
    window.removeEventListener('blur', clear); document.removeEventListener('visibilitychange', visibility);
    canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.removeEventListener(event, release);
  } };
}
