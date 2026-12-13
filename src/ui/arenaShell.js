import './arenaShell.css';

/** Only the shell moves. The original controller-owned actions keep their IDs and listeners. */
export function installArenaShell(root, panels) {
  const ui = document.createElement('div');
  ui.id = 'arenaShell';
  ui.innerHTML = `
    <div class="arena-compact" aria-label="Быстрое управление">
      <div class="arena-top">
        <div class="arena-brand"><i aria-hidden="true"></i><span>ГАЗПРОМ АРЕНА<small>Автосходка</small></span></div>
        <div class="arena-top-actions"></div>
      </div>
      <div class="arena-quick">
        <button id="arenaCamera" type="button" aria-controls="full-hud" aria-expanded="false">Камера</button>
      </div>
    </div>
    <nav class="arena-race-nav" aria-label="Меню арены" hidden>
      <span class="arena-brand"><i aria-hidden="true"></i><span>АРЕНА</span></span>
      <button type="button" data-arena-page="play">Площадка</button>
      <button type="button" data-arena-page="garage" aria-controls="vehiclePickerPanel">Гараж</button>
      <button type="button" data-arena-page="friends" aria-controls="multiplayerPanel">Друзья</button>
    </nav>`;
  root.appendChild(ui);
  const find = id => root.querySelector('#'+id);
  ui.querySelector('.arena-top-actions').append(find('multiplayerToggle'),find('hudToggle'));
  ui.querySelector('.arena-quick').prepend(find('vehiclePickerToggle'),find('walk'),find('drive'));
  const compact = ui.querySelector('.arena-compact');
  const nav = ui.querySelector('nav');
  const camera = find('arenaCamera');
  let syncing = false;
  function refresh() {
    const current = Object.keys(panels).find(key=>!panels[key].element.hidden);
    const menu = current === 'garage' || current === 'friends';
    compact.hidden = menu;
    nav.hidden = !menu;
    root.dataset.arenaScreen = menu ? current : 'play';
    camera.setAttribute('aria-expanded',String(current==='settings'));
    for (const button of nav.querySelectorAll('button')) {
      if (button.dataset.arenaPage === current) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    }
  }
  root.addEventListener('arena:panel', event => {
    if(syncing)return;
    const opened=Object.values(panels).find(panel=>panel.element===event.target&&!panel.element.hidden);
    syncing=true;
    try{
      if(opened)for(const panel of Object.values(panels)){
        if(panel!==opened)panel.setOpen(false,{restoreFocus:false});
      }
    }finally{syncing=false;}
    refresh();
  });
  nav.addEventListener('click', event => {
    const page=event.target.closest('button[data-arena-page]')?.dataset.arenaPage;
    if(!page)return;
    if(page==='play'){
      for(const key of ['garage','friends'])panels[key].setOpen(false,{restoreFocus:true});
    }else{
      panels[page].setOpen(true);
    }
  });
  camera.addEventListener('click', () => {
    const wasOpen=!panels.settings.element.hidden;
    panels.settings.setOpen(!wasOpen);
    if(!wasOpen)for(const id of ['reset','day','pause']){
      const button=find(id);
      if(button?.offsetParent&&!button.disabled){button.focus();break;}
    }
  });
  window.addEventListener('keydown', event => {
    if(event.key!=='Escape')return;
    if(!panels.garage.element.hidden){
      event.preventDefault();event.stopImmediatePropagation();panels.garage.setOpen(false);
    }else if(!panels.friends.element.hidden){
      event.preventDefault();event.stopImmediatePropagation();panels.friends.setOpen(false);
    }else if(!panels.settings.element.hidden){
      event.preventDefault();event.stopImmediatePropagation();panels.settings.setOpen(false,{restoreFocus:true});
    }
  },true);
  refresh();
}
