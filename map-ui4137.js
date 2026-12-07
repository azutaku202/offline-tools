/* Keep advanced controls collapsed; open their parent only on explicit navigation. */
(()=>{'use strict';const $=id=>document.getElementById(id),panel=$('mapSettings'),toggle=$('mapSettingsToggle');if(!panel||!toggle)return;
const back=$('mapOfflineReturn');if(back)back.onclick=()=>window.OFFLINE_RASTER395?.useVector();
const sync=()=>toggle.setAttribute('aria-expanded',String(panel.open));panel.addEventListener('toggle',sync);toggle.onclick=()=>{panel.open=!panel.open;sync();if(panel.open)panel.scrollIntoView({block:'start',behavior:'auto'})};
// Legacy actions may request a nested panel; make its ancestors visible without changing IDs.
for(const id of ['detailPanel393','localPanel396']){const el=$(id);el?.addEventListener('toggle',()=>{if(el.open&&!panel.open){panel.open=true;sync()}})}
const manager=$('manager');if(manager)new MutationObserver(()=>{if(!manager.hidden&&!panel.open){panel.open=true;sync()}}).observe(manager,{attributes:true,attributeFilter:['hidden']});
})();
