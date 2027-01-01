"use strict";
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let products=[],store=null,editingId=null,photoPath='',bannerPath='',signedIn=false,busy=false,generation=0;
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
function status(id,message){$(id).textContent=message;}
function showImage(id,path,file,placeholder){
  const node=$(id);node.replaceChildren(el('span',null,placeholder));
  const src=file?URL.createObjectURL(file):NS.photo(path);if(!src)return;
  const img=el('img');img.alt='Photo preview';img.onload=()=>{if(file)URL.revokeObjectURL(src);};img.onerror=()=>{if(file)URL.revokeObjectURL(src);node.replaceChildren(el('span',null,'Photo unavailable'));};img.src=src;node.replaceChildren(img);
}
function setBusy(form,on){busy=on;for(const control of form.elements)control.disabled=on;$('logout').disabled=on;$('new-product').disabled=on;$('close-editor').disabled=on;document.querySelectorAll('.actions button').forEach(b=>b.disabled=on);}
function accountError(e){return e.status===401?'Your session has expired. Sign out and sign in again.':e.message;}
function renderProducts(){
  $('stat-total').textContent=products.length;$('stat-active').textContent=products.filter(p=>p.active).length;$('stat-out').textContent=products.filter(p=>!p.stock).length;
  const q=$('admin-search').value.toLowerCase();const found=products.filter(p=>(p.name+' '+p.category).toLowerCase().includes(q));
  const container=$('product-list');container.replaceChildren();
  if(!found.length){container.append(el('p','muted',products.length?'No matching products.':'No sarees yet. Click Add saree to create your first product.'));return;}
  for(const p of found){
    const row=el('div','inventory-row'),thumb=el('div','thumb','No photo'),info=el('div','product-info');
    if(p.image_path){const image=el('img');image.alt=p.name;image.src=NS.photo(p.image_path);thumb.replaceChildren(image);}
    info.append(el('strong',null,p.name),el('span','small',p.category),el('span','state-label',p.active?'Published':'Draft · hidden'));
    const actions=el('div','actions'),edit=el('button','secondary','Edit'),del=el('button','secondary','Delete');
    edit.onclick=()=>{if(!busy)openEditor(p);};del.onclick=()=>removeProduct(p);edit.disabled=del.disabled=busy;actions.append(edit,del);
    row.append(thumb,info,el('strong',null,money(p.price)),el('span','stock-cell',p.stock+' in stock'),actions);container.append(row);
  }
}
function fillSettings(){
  $('store-name').value=store.name;$('admin-brand').textContent=store.name;$('store-heading').value=store.heading;$('store-subtitle').value=store.subtitle;$('store-about').value=store.about;$('store-whatsapp').value=store.whatsapp;$('store-instagram').value=store.instagram;
  bannerPath=store.banner_path;$('banner-file').value='';showImage('banner-preview',bannerPath,null,'No banner yet');
}
async function loadDashboard(){
  const current=generation;const data=await Promise.all([NS.products(),NS.store()]);
  if(!signedIn||current!==generation)return;[products,store]=data;renderProducts();fillSettings();
}
function openEditor(p){
  editingId=p?.id||null;photoPath=p?.image_path||'';
  $('editor-title').textContent=p?'Edit saree':'Add saree';$('p-name').value=p?.name||'';$('p-category').value=p?.category||'';$('p-price').value=p?.price??'';$('p-stock').value=p?.stock??0;$('p-description').value=p?.description||'';$('p-active').checked=p?.active??false;$('p-file').value='';status('editor-status','');showImage('product-preview',photoPath,null,'No photo yet');$('product-dialog').showModal();
}
async function removeProduct(p){
  if(busy||!confirm('Delete '+p.name+' from the catalogue? This cannot be undone.'))return;
  setBusy($('product-form'),true);status('dashboard-status','Deleting…');
  try{await NS.deleteProduct(p.id);products=products.filter(x=>x.id!==p.id);renderProducts();status('dashboard-status','Product deleted.');}
  catch(e){status('dashboard-status',accountError(e));}
  finally{setBusy($('product-form'),false);}
}
$('login-form').onsubmit=async e=>{
  e.preventDefault();const form=e.currentTarget;const email=$('email').value.trim(),password=$('password').value;setBusy(form,true);status('login-status','Signing in…');
  try{
    await NS.login(email,password);signedIn=true;generation++;await loadDashboard();$('password').value='';$('login-panel').hidden=true;$('dashboard').hidden=false;$('logout').hidden=false;status('dashboard-status','');
  }catch(e){signedIn=false;try{await NS.logout();}catch{}status('login-status',accountError(e));}
  finally{setBusy(form,false);$('password').value='';}
};
$('logout').onclick=async()=>{
  if(busy)return;generation++;signedIn=false;$('logout').disabled=true;
  try{await NS.logout();}catch{}
  products=[];store=null;editingId=null;photoPath=bannerPath='';$('product-list').replaceChildren();$('settings-form').reset();$('product-form').reset();$('dashboard').hidden=true;$('logout').hidden=true;$('login-panel').hidden=false;$('logout').disabled=false;status('login-status','Signed out.');if($('product-dialog').open)$('product-dialog').close();
};
$('new-product').onclick=()=>{if(!busy)openEditor();};$('close-editor').onclick=()=>{if(!busy)$('product-dialog').close();};
$('product-dialog').addEventListener('cancel',e=>{if(busy)e.preventDefault();});
$('admin-search').oninput=renderProducts;
$('p-file').onchange=()=>showImage('product-preview',photoPath,$('p-file').files[0],'No photo yet');
$('clear-photo').onclick=()=>{photoPath='';$('p-file').value='';showImage('product-preview','',null,'No photo yet');};
$('banner-file').onchange=()=>showImage('banner-preview',bannerPath,$('banner-file').files[0],'No banner yet');
$('clear-banner').onclick=()=>{bannerPath='';$('banner-file').value='';showImage('banner-preview','',null,'No banner yet');};
$('product-form').onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const form=e.currentTarget,file=$('p-file').files[0];
  const data={name:$('p-name').value.trim(),category:$('p-category').value.trim(),price:Number($('p-price').value),stock:Number($('p-stock').value),description:$('p-description').value.trim(),image_path:photoPath,active:$('p-active').checked};
  if(!data.name||!data.category){status('editor-status','Enter the name and category.');return;}
  if(data.active&&!file&&!data.image_path){status('editor-status','Add a product photo before publishing.');return;}
  setBusy(form,true);status('editor-status','Saving…');
  try{
    if(file){data.image_path=await NS.upload(file);photoPath=data.image_path;$('p-file').value='';}
    const saved=await NS.saveProduct(editingId,data);products=products.filter(p=>p.id!==saved.id);products.unshift(saved);renderProducts();$('product-dialog').close();status('dashboard-status','Saree saved. Published items are visible to customers.');
  }catch(e){status('editor-status',accountError(e));}
  finally{setBusy(form,false);}
};
$('settings-form').onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const form=e.currentTarget,file=$('banner-file').files[0];
  const data={name:$('store-name').value.trim(),heading:$('store-heading').value.trim(),subtitle:$('store-subtitle').value.trim(),about:$('store-about').value.trim(),whatsapp:$('store-whatsapp').value.trim(),instagram:$('store-instagram').value.trim(),banner_path:bannerPath};
  if(!data.name||!data.heading){status('settings-status','Enter your brand name and heading.');return;}
  if(data.instagram){try{const u=new URL(data.instagram);if(u.protocol!=='https:'||!['instagram.com','www.instagram.com'].includes(u.hostname))throw Error();}catch{status('settings-status','Use a valid HTTPS Instagram profile URL.');return;}}
  setBusy(form,true);status('settings-status','Saving…');
  try{if(file){data.banner_path=await NS.upload(file);bannerPath=data.banner_path;$('banner-file').value='';}store=await NS.saveStore(data);fillSettings();status('settings-status','Store settings saved.');}
  catch(e){status('settings-status',accountError(e));}
  finally{setBusy(form,false);}
};
if(!NS.configured){status('login-status','Connect your Supabase project using the setup guide before signing in.');$('login-button').disabled=true;}
