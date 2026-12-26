(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const DB_KEY = 'fitShuffle2D_v1';
  const state = { items: [], outfits: [], board: [], photoData: null, originalPhotoData: null, activeView: 'home', toastTimer: null };
  const views = { home: $('homeView'), wardrobe: $('wardrobeView'), studio: $('studioView'), saved: $('savedView') };

  function load() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) { const data = JSON.parse(raw); state.items = Array.isArray(data.items) ? data.items : []; state.outfits = Array.isArray(data.outfits) ? data.outfits : []; }
    } catch { notify('Could not read saved data. Import a backup if you have one.'); }
  }
  function persist() {
    try { localStorage.setItem(DB_KEY, JSON.stringify({ items: state.items, outfits: state.outfits })); }
    catch { notify('Storage is full. Export a backup and use smaller photos.'); }
    updateCounts();
  }
  function notify(message) {
    const el = $('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }
  function escapeHtml(value='') { return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
  function showView(name) {
    if (!views[name]) return;
    state.activeView = name;
    Object.entries(views).forEach(([key, el]) => el.classList.toggle('active', key === name));
    document.querySelectorAll('.nav-button').forEach(btn => btn.classList.toggle('active', btn.dataset.go === name));
    if (name === 'studio') renderStudioItems();
    if (name === 'saved') renderSaved();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function updateCounts() {
    $('itemCount').textContent = `${state.items.length} ${state.items.length === 1 ? 'item' : 'items'} saved`;
    $('outfitCount').textContent = `${state.outfits.length} ${state.outfits.length === 1 ? 'outfit' : 'outfits'}`;
    $('wardrobeCount').textContent = `${state.items.length} PIECES`;
    $('boardCount').textContent = `${state.board.length} ON BOARD`;
  }
  function imageMarkup(item, extra='') { return item.photo ? `<img ${extra} src="${item.photo}" alt="${escapeHtml(item.name)}" loading="lazy">` : `<span class="no-image">No photo</span>`; }
  function cardMarkup(item, options={}) {
    const meta = [item.category, item.color, item.size ? `Size ${item.size}` : ''].filter(Boolean).join(' · ');
    const tags = [item.fit !== 'Not specified' ? item.fit : '', item.brand || ''].filter(Boolean).map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('');
    const pick = options.pick ? `<button class="pick-toggle" type="button" data-add-board="${item.id}" aria-label="Add ${escapeHtml(item.name)} to board">${state.board.some(p => p.itemId === item.id) ? '✓' : '+'}</button>` : '';
    return `<article class="item-card ${options.pick && state.board.some(p=>p.itemId===item.id) ? 'pick-card added' : options.pick ? 'pick-card' : ''}"><div class="item-image">${imageMarkup(item)}</div>${pick}<div class="item-info"><h3>${escapeHtml(item.name)}</h3><div class="item-meta">${escapeHtml(meta)}</div>${tags ? `<div class="item-tags">${tags}</div>` : ''}</div>${options.pick ? '' : `<div class="card-actions"><button class="small-button" type="button" data-edit="${item.id}">Edit</button><button class="small-button" type="button" data-delete="${item.id}">Delete</button><button class="small-button accent" type="button" data-use="${item.id}">Style</button></div>`}</article>`;
  }
  function renderWardrobe() {
    const search = $('searchItems').value.trim().toLowerCase(); const category = $('filterCategory').value;
    const filtered = state.items.filter(item => (category === 'All' || item.category === category) && [item.name,item.category,item.color,item.brand,item.material,item.notes].join(' ').toLowerCase().includes(search));
    $('wardrobeGrid').innerHTML = filtered.length ? filtered.map(item => cardMarkup(item)).join('') : `<div class="empty-state">${state.items.length ? 'No items match that search.' : 'No pieces yet. Add your first one above.'}</div>`;
    $('recentItems').innerHTML = state.items.length ? state.items.slice(-4).reverse().map(item => cardMarkup(item)).join('') : '<div class="empty-state">Your next favourite outfit starts here.</div>';
  }
  function renderStudioItems() {
    $('studioItems').innerHTML = state.items.length ? state.items.map(item => cardMarkup(item,{pick:true})).join('') : '<div class="empty-state">Add clothes to your wardrobe first.</div>';
    renderBoard(); updateCounts();
  }
  function renderBoard() {
    const board = $('outfitBoard'); board.style.background = $('boardBackground').value;
    $('boardPlaceholder').hidden = state.board.length > 0;
    board.querySelectorAll('.board-piece').forEach(el => el.remove());
    state.board.forEach(piece => {
      const item = state.items.find(i => i.id === piece.itemId); if (!item) return;
      const el = document.createElement('div'); el.className = 'board-piece'; el.dataset.pieceId = piece.id;
      el.style.setProperty('--x', `${piece.x}%`); el.style.setProperty('--y', `${piece.y}%`); el.style.setProperty('--w', `${piece.w}%`); el.style.setProperty('--h', `${piece.h}%`);
      el.innerHTML = `${item.photo ? `<img src="${item.photo}" alt="${escapeHtml(item.name)}" draggable="false">` : ''}<span class="piece-name">${escapeHtml(item.name)}</span><button class="remove-piece" type="button" aria-label="Remove ${escapeHtml(item.name)}">×</button><span class="resize-handle" aria-label="Resize item"></span>`;
      board.appendChild(el); enableDrag(el, piece);
      el.querySelector('.remove-piece').addEventListener('click', event => { event.stopPropagation(); state.board = state.board.filter(p => p.id !== piece.id); renderStudioItems(); });
    });
    $('boardCount').textContent = `${state.board.length} ON BOARD`;
  }
  function enableDrag(el, piece) {
    let action = '', startX = 0, startY = 0, initialX = 0, initialY = 0, initialW = 0, initialH = 0;
    const start = (event, type) => { if (event.target.closest('button')) return; action = type; const rect = $('outfitBoard').getBoundingClientRect(); startX = event.clientX; startY = event.clientY; initialX = piece.x; initialY = piece.y; initialW = piece.w; initialH = piece.h; el.setPointerCapture?.(event.pointerId); event.preventDefault(); el._boardRect = rect; };
    el.addEventListener('pointerdown', e => start(e, e.target.classList.contains('resize-handle') ? 'resize' : 'move'));
    el.addEventListener('pointermove', e => {
      if (!action) return; const rect = el._boardRect; const dx = (e.clientX - startX) / rect.width * 100; const dy = (e.clientY - startY) / rect.height * 100;
      if (action === 'move') { piece.x = Math.max(0, Math.min(95-piece.w, initialX + dx)); piece.y = Math.max(0, Math.min(95-piece.h, initialY + dy)); }
      else { piece.w = Math.max(12, Math.min(90, initialW + dx)); piece.h = Math.max(10, Math.min(75, initialH + dy)); }
      el.style.setProperty('--x', `${piece.x}%`); el.style.setProperty('--y', `${piece.y}%`); el.style.setProperty('--w', `${piece.w}%`); el.style.setProperty('--h', `${piece.h}%`);
    });
    const end = () => { action = ''; }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  function addToBoard(id) {
    if (state.board.some(p => p.itemId === id)) { state.board = state.board.filter(p => p.itemId !== id); }
    else { const n = state.board.length; state.board.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()+Math.random()), itemId:id, x: 4+(n%3)*29, y: 4+(n%4)*21, w: 34, h: 27 }); }
    renderStudioItems();
  }
  function renderSaved() {
    const host = $('savedGrid');
    if (!state.outfits.length) { host.innerHTML = '<div class="empty-state">Saved outfits will appear here.</div>'; return; }
    host.innerHTML = state.outfits.slice().reverse().map(outfit => {
      const pieces = outfit.pieces || [];
      const preview = pieces.map(p => `<img src="${p.photo || ''}" alt="" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%">`).join('');
      return `<article class="saved-card"><div class="saved-preview" style="background:${escapeHtml(outfit.background || '#e9e7e2')}">${preview}</div><h3>${escapeHtml(outfit.name || 'Untitled outfit')}</h3><p>${pieces.length} pieces · ${new Date(outfit.createdAt).toLocaleDateString()}</p><div class="card-actions" style="padding:0"><button class="small-button accent" type="button" data-load-outfit="${outfit.id}">Open in studio</button><button class="small-button" type="button" data-delete-outfit="${outfit.id}">Delete</button></div></article>`;
    }).join('');
  }
  function resetForm() { $('itemForm').reset(); $('editId').value=''; state.photoData=null; state.originalPhotoData=null; $('photoPreview').hidden=true; $('photoPreview').src=''; $('photoLabel').textContent='Add one photo'; $('photoPreview').parentElement.classList.remove('has-image'); $('cutoutTools').hidden=true; $('undoBgBtn').hidden=true; $('cutoutStatus').textContent='This simple tool works best on plain backgrounds; complex backgrounds may need manual editing.'; $('formHeading').textContent='Add a piece'; $('saveItemBtn').textContent='Save to wardrobe'; $('cancelEditBtn').hidden=true; }
  function editItem(id) {
    const item = state.items.find(i => i.id === id); if (!item) return; showView('wardrobe'); $('editId').value=id;
    for (const [field,key] of Object.entries({itemName:'name',itemCategory:'category',itemColor:'color',itemSize:'size',itemFit:'fit',itemBrand:'brand',itemMaterial:'material',itemNotes:'notes'})) $(field).value=item[key] || '';
    state.photoData=item.photo || null; state.originalPhotoData=item.photo || null; if(item.photo){$('photoPreview').src=item.photo;$('photoPreview').hidden=false;$('photoLabel').textContent='Current photo';$('photoPreview').parentElement.classList.add('has-image');$('cutoutTools').hidden=false;$('undoBgBtn').hidden=true;$('cutoutStatus').textContent='You can remove the background again or keep this photo as-is.';}
    $('formHeading').textContent='Edit piece';$('saveItemBtn').textContent='Update piece';$('cancelEditBtn').hidden=false;$('itemForm').scrollIntoView({behavior:'smooth',block:'start'});
  }
  async function compressImage(file) {
    if (!file || !file.type.startsWith('image/')) throw new Error('Choose an image file.');
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve,reject) => { const i = new Image(); i.onload=()=>resolve(i); i.onerror=reject; i.src=url; });
      const max = 1100, scale = Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)); const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',.78);
    } finally { URL.revokeObjectURL(url); }
  }
  $('itemPhoto').addEventListener('change', async e => { const file=e.target.files[0]; if(!file)return; try {state.photoData=await compressImage(file);state.originalPhotoData=state.photoData;$('photoPreview').src=state.photoData;$('photoPreview').hidden=false;$('photoLabel').textContent='Photo ready';$('photoPreview').parentElement.classList.add('has-image');$('cutoutTools').hidden=false;$('undoBgBtn').hidden=true;$('cutoutStatus').textContent='Tip: plain, evenly lit backgrounds give the cleanest cutout.';} catch {notify('Could not load that image. Try another one.');} });
  $('tolerance').addEventListener('input', () => $('toleranceValue').textContent=$('tolerance').value);
  async function removePlainBackground(dataUrl, tolerance) {
    const img = await new Promise((resolve,reject) => { const i=new Image(); i.onload=()=>resolve(i); i.onerror=reject; i.src=dataUrl; });
    const scale=Math.min(1,850/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const frame=ctx.getImageData(0,0,canvas.width,canvas.height),px=frame.data,w=canvas.width,h=canvas.height,visited=new Uint8Array(w*h),stack=[];
    const samples=[[0,0],[w-1,0],[0,h-1],[w-1,h-1],[Math.floor(w/2),0],[Math.floor(w/2),h-1]];
    let r=0,g=0,b=0;for(const [x,y] of samples){const i=(y*w+x)*4;r+=px[i];g+=px[i+1];b+=px[i+2];}r/=samples.length;g/=samples.length;b/=samples.length;
    const threshold=Number(tolerance)*2.1;
    for(const [x,y] of samples){const n=y*w+x;if(!visited[n]){visited[n]=1;stack.push(n);}}
    while(stack.length){const n=stack.pop(),i=n*4,dr=px[i]-r,dg=px[i+1]-g,db=px[i+2]-b;if(Math.sqrt(dr*dr+dg*dg+db*db)>threshold)continue;px[i+3]=0;const x=n%w,y=Math.floor(n/w);for(const q of [x>0?n-1:-1,x<w-1?n+1:-1,y>0?n-w:-1,y<h-1?n+w:-1])if(q>=0&&!visited[q]){visited[q]=1;stack.push(q);}}
    ctx.putImageData(frame,0,0);return canvas.toDataURL('image/png');
  }
  $('removeBgBtn').addEventListener('click', async () => { if(!state.photoData)return;const btn=$('removeBgBtn');btn.disabled=true;btn.textContent='Cutting out…';$('cutoutStatus').textContent='Processing image on this device…';try{state.photoData=await removePlainBackground(state.photoData,$('tolerance').value);$('photoPreview').src=state.photoData;$('photoLabel').textContent='Background removed';$('undoBgBtn').hidden=false;$('cutoutStatus').textContent='Done. Check the edges; increase strength if background remains, or undo if clothing disappeared.';}catch(err){console.error(err);$('cutoutStatus').textContent='Could not process this image. Try another photo.';}finally{btn.disabled=false;btn.textContent='Remove background';} });
  $('undoBgBtn').addEventListener('click', () => {if(!state.originalPhotoData)return;state.photoData=state.originalPhotoData;$('photoPreview').src=state.photoData;$('photoLabel').textContent='Original photo restored';$('undoBgBtn').hidden=true;$('cutoutStatus').textContent='Original photo restored.';});
  $('itemForm').addEventListener('submit', e => {
    e.preventDefault(); const id=$('editId').value; const existing=state.items.find(i=>i.id===id);
    const item={id:id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),name:$('itemName').value.trim(),category:$('itemCategory').value,color:$('itemColor').value.trim(),size:$('itemSize').value.trim(),fit:$('itemFit').value,brand:$('itemBrand').value.trim(),material:$('itemMaterial').value.trim(),notes:$('itemNotes').value.trim(),photo:state.photoData || '',updatedAt:Date.now(),createdAt:existing?.createdAt || Date.now()};
    if(!item.name){notify('Give your piece a name first.');return;} if(existing) state.items=state.items.map(i=>i.id===id?item:i); else state.items.push(item);
    persist();resetForm();renderWardrobe();renderStudioItems();notify(existing?'Piece updated.':'Added to your wardrobe.');
  });
  $('cancelEditBtn').addEventListener('click',resetForm);
  $('searchItems').addEventListener('input',renderWardrobe);$('filterCategory').addEventListener('change',renderWardrobe);
  document.body.addEventListener('click', e => {
    const go=e.target.closest('[data-go]'); if(go){showView(go.dataset.go);return;}
    const add=e.target.closest('[data-add-board]'); if(add){addToBoard(add.dataset.addBoard);return;}
    const edit=e.target.closest('[data-edit]'); if(edit){editItem(edit.dataset.edit);return;}
    const del=e.target.closest('[data-delete]'); if(del){const item=state.items.find(i=>i.id===del.dataset.delete);if(item&&confirm(`Delete “${item.name}” from your wardrobe?`)){state.items=state.items.filter(i=>i.id!==item.id);state.board=state.board.filter(p=>p.itemId!==item.id);persist();renderWardrobe();renderStudioItems();notify('Piece deleted.');}return;}
    const use=e.target.closest('[data-use]'); if(use){showView('studio');if(!state.board.some(p=>p.itemId===use.dataset.use))addToBoard(use.dataset.use);return;}
    const delOutfit=e.target.closest('[data-delete-outfit]');if(delOutfit){state.outfits=state.outfits.filter(o=>o.id!==delOutfit.dataset.deleteOutfit);persist();renderSaved();notify('Outfit deleted.');return;}
    const loadOutfit=e.target.closest('[data-load-outfit]');if(loadOutfit){const outfit=state.outfits.find(o=>o.id===loadOutfit.dataset.loadOutfit);if(outfit){state.board=outfit.pieces.map(p=>({...p, id:crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random())}));$('outfitName').value=outfit.name;$('boardBackground').value=outfit.background||'#e9e7e2';showView('studio');renderStudioItems();}return;}
  });
  $('boardBackground').addEventListener('change',renderBoard);
  $('clearBoardBtn').addEventListener('click',()=>{state.board=[];renderStudioItems();notify('Board cleared.');});
  $('saveOutfitBtn').addEventListener('click',()=>{
    if(!state.board.length){notify('Add at least one piece to the board first.');return;}
    const pieces=state.board.map(p=>({...p,photo:state.items.find(i=>i.id===p.itemId)?.photo||'',name:state.items.find(i=>i.id===p.itemId)?.name||''}));
    state.outfits.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name:$('outfitName').value.trim()||'Untitled outfit',background:$('boardBackground').value,pieces,createdAt:Date.now()});persist();notify('Outfit saved.');
  });
  $('exportBtn').addEventListener('click',()=>{
    const data={format:'FitShuffleBackup',version:1,items:state.items,outfits:state.outfits};const blob=new Blob([JSON.stringify(data)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='fit-shuffle-backup.json';a.click();URL.revokeObjectURL(url);notify('Backup exported.');
  });
  // Import backup through long-pressing / clicking the export icon with Shift, or keyboard shortcut.
  $('exportBtn').addEventListener('contextmenu',e=>{e.preventDefault();$('importFile').click();});
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='i')$('importFile').click();});
  $('importFile').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data.items)||!Array.isArray(data.outfits))throw new Error();if(!confirm('Import this backup and replace the current wardrobe and saved outfits? Export your current data first if you need it.'))return;state.items=data.items;state.outfits=data.outfits;persist();renderWardrobe();renderStudioItems();renderSaved();notify('Backup imported.');}catch{notify('That backup file is not valid.');}finally{e.target.value='';}});
  load();renderWardrobe();renderStudioItems();renderSaved();updateCounts();
})();
