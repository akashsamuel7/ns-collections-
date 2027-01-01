"use strict";
const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let products=[], store=null, cart={}, toastTimer;
const storageKey='ns-collections-bag-v2';
try{const old=JSON.parse(localStorage.getItem(storageKey)||'{}');if(old&&typeof old==='object'&&!Array.isArray(old))cart=old;}catch{}
function notify(message){$('toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',2800);}
function photo(parent,path,alt){
  const src=NS.photo(path);if(!src)return;
  const img=el('img');img.alt=alt;img.loading='lazy';
  img.onload=()=>parent.replaceChildren(img);img.src=src;
}
function renderStore(){
  document.title=store.name+' | Saree Collection';
  document.querySelectorAll('[data-brand]').forEach(node=>node.textContent=store.name);
  $('hero-heading').textContent=store.heading;$('hero-subtitle').textContent=store.subtitle;$('about-text').textContent=store.about;
  photo($('hero-photo'),store.banner_path,store.name+' collection');
  try{const u=new URL(store.instagram);if(u.protocol==='https:'&&['www.instagram.com','instagram.com'].includes(u.hostname)){$('instagram-link').href=u.href;$('instagram-link').hidden=false;}}catch{}
  $('contact-button').disabled=!/^\d{10,15}$/.test(store.whatsapp);
}
function renderProducts(){
  const query=$('search').value.toLowerCase().trim(), category=$('category').value;
  const result=products.filter(p=>(category==='All'||p.category===category)&&[p.name,p.category,p.description].join(' ').toLowerCase().includes(query));
  $('products').replaceChildren();$('result-count').textContent=result.length+' saree'+(result.length===1?'':'s');
  if(!result.length){$('products').append(el('p',null,products.length?'No matching sarees.':'New collections coming soon.'));return;}
  for(const p of result){
    const card=el('article','product'), pic=el('div','product-photo photo-placeholder'), body=el('div','product-body');
    pic.append(el('span',null,'Photo coming soon'));photo(pic,p.image_path,p.name);
    const add=el('button',null,p.stock?'Add to bag':'Sold out');add.disabled=!p.stock;
    add.onclick=()=>{if(changeQuantity(p.id,1))notify(p.name+' added to bag');};
    body.append(el('span','category',p.category),el('h3',null,p.name),el('p','product-description',p.description),el('span','price',money(p.price)),el('span','small',p.stock?'In stock':'Out of stock'),add);
    card.append(pic,body);$('products').append(card);
  }
}
function qty(id){let n=Number(cart[id]);return Number.isInteger(n)&&n>0?Math.min(99,n):0;}
function changeQuantity(id,delta){
  const p=products.find(p=>p.id===id);if(!p)return false;
  const next=qty(id)+delta;
  if(delta>0&&next>Math.min(p.stock,99)){notify('Only '+Math.min(p.stock,99)+' available.');return false;}
  if(next<=0)delete cart[id];else cart[id]=next;renderCart();return true;
}
function renderCart(){
  let count=0,total=0;$('cart-items').replaceChildren();
  for(const id of Object.keys(cart)){const p=products.find(p=>p.id===id);if(!p||!p.stock||!qty(id)){delete cart[id];continue;}cart[id]=Math.min(qty(id),p.stock);}
  for(const p of products){
    const q=qty(p.id);if(!q)continue;count+=q;total+=p.price*q;
    const row=el('div','cart-row');row.append(el('h3',null,p.name),el('p',null,money(p.price*q)));
    const controls=el('div','quantity'),minus=el('button','secondary','−'),plus=el('button','secondary','+'),remove=el('button','secondary','Remove');
    minus.setAttribute('aria-label','Decrease '+p.name);plus.setAttribute('aria-label','Increase '+p.name);
    minus.onclick=()=>changeQuantity(p.id,-1);plus.onclick=()=>changeQuantity(p.id,1);plus.disabled=q>=Math.min(p.stock,99);remove.onclick=()=>changeQuantity(p.id,-q);
    controls.append(minus,el('span',null,String(q)),plus,remove);row.append(controls);$('cart-items').append(row);
  }
  if(!count)$('cart-items').append(el('p',null,'Your shopping bag is empty.'));
  $('cart-count').textContent=count;$('total').textContent=money(total);$('checkout').disabled=!count||!store||!/^\d{10,15}$/.test(store.whatsapp);
  try{localStorage.setItem(storageKey,JSON.stringify(cart));}catch{}
}
function whatsapp(message){if(!/^\d{10,15}$/.test(store?.whatsapp||'')){notify('Business contact has not been set.');return;}window.open('https://wa.me/'+store.whatsapp+'?text='+encodeURIComponent(message),'_blank','noopener,noreferrer');}
$('search').oninput=renderProducts;$('category').onchange=renderProducts;
$('open-cart').onclick=()=>$('cart-dialog').showModal();$('close-cart').onclick=()=>$('cart-dialog').close();
$('contact-button').disabled=true;$('checkout').disabled=true;
$('contact-button').onclick=()=>whatsapp('Hello! I would like to know more about your sarees.');
$('checkout').onclick=()=>{
  const lines=products.filter(p=>qty(p.id)).map(p=>p.name+' × '+qty(p.id)+' — '+money(p.price*qty(p.id)));
  if(!lines.length)return;
  const total=products.reduce((sum,p)=>sum+p.price*qty(p.id),0);
  whatsapp('Hello! I would like to request an order:\n\n'+lines.join('\n')+'\n\nProduct subtotal: '+money(total)+'\nPlease confirm stock, final price and delivery charges.');
};
$('year').textContent=new Date().getFullYear();
(async()=>{
  try{
    [store,products]=await Promise.all([NS.store(),NS.products()]);renderStore();
    for(const category of [...new Set(products.map(p=>p.category))].sort()){const option=el('option',null,category);option.value=category;$('category').append(option);}
    $('shop-status').hidden=true;renderProducts();renderCart();
  }catch(e){$('shop-status').textContent='The collection is temporarily unavailable. Please check again later.';console.error(e.message);}
})();
