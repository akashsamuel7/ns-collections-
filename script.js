"use strict";
const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(n);
const byId = new Map(products.map(p=>[p.id,p]));
const storageKey = "saree-store-bag-v1";
let cart = {};
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
  for(const p of products){
    const q = Number(saved?.[p.id]);
    if(Number.isInteger(q) && q>0) cart[p.id]=Math.min(q,99);
  }
} catch {}
function el(tag, className, text){
  const node=document.createElement(tag); if(className)node.className=className;
  if(text!==undefined)node.textContent=text; return node;
}
function photo(parent,src,alt){
  if(!src)return;
  const img=el("img");img.alt=alt;
  img.addEventListener("load",()=>{parent.replaceChildren(img);});
  img.addEventListener("error",()=>img.remove());
  img.src=src;
}
document.title=store.name+" | Saree Collection";
document.querySelectorAll("[data-brand]").forEach(node=>node.textContent=store.name);
$("year").textContent=new Date().getFullYear();
$("about-text").textContent=store.about;
$("demo-note").hidden=!store.demo;
photo($("hero-photo"),store.banner,"Saree collection banner");
if(/^https:\/\/(www\.)?instagram\.com\//i.test(store.instagram)){
  $("instagram-link").href=store.instagram;$("instagram-link").hidden=false;
}
for(const category of [...new Set(products.map(p=>p.category))]){
  const option=el("option",null,category);option.value=category;$("category").append(option);
}
function renderProducts(){
  const query=$("search").value.trim().toLowerCase();const category=$("category").value;
  const results=products.filter(p=>(category==="All"||category===p.category)&&[p.name,p.category,p.description].join(" ").toLowerCase().includes(query));
  $("products").replaceChildren();$("result-count").textContent=results.length+" saree"+(results.length===1?"":"s");
  if(!results.length){$("products").append(el("p",null,"No sarees match your search."));return;}
  for(const p of results){
    const card=el("article","product"), image=el("div","product-photo photo-placeholder"), body=el("div","product-body");
    image.append(el("span",null,"Add your product photo"));photo(image,p.image,p.name);
    const add=el("button",null,"Add to bag");add.addEventListener("click",()=>{changeQuantity(p.id,1);notify(p.name+" added to bag");});
    body.append(el("span","category",p.category),el("h3",null,p.name),el("p","product-description",p.description),el("span","price",money(p.price)),add);
    card.append(image,body);$("products").append(card);
  }
}
let toastTimer;
function notify(message){$("toast").textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").textContent="",2600);}
function changeQuantity(id,delta){
  if(!byId.has(id))return;
  const next=Math.min(99,(cart[id]||0)+delta);
  if(next<=0)delete cart[id];else cart[id]=next;
  renderCart();
}
function renderCart(){
  let count=0,total=0;$("cart-items").replaceChildren();
  for(const p of products){
    const qty=cart[p.id]||0;if(!qty)continue;
    count+=qty;total+=p.price*qty;
    const row=el("div","cart-row");row.append(el("h3",null,p.name),el("p",null,money(p.price*qty)));
    const controls=el("div","quantity");
    const minus=el("button","secondary","−");minus.setAttribute("aria-label","Decrease "+p.name);minus.onclick=()=>changeQuantity(p.id,-1);
    const plus=el("button","secondary","+");plus.setAttribute("aria-label","Increase "+p.name);plus.onclick=()=>changeQuantity(p.id,1);plus.disabled=qty>=99;
    const remove=el("button","secondary","Remove");remove.onclick=()=>changeQuantity(p.id,-qty);
    controls.append(minus,el("span",null,String(qty)),plus,remove);row.append(controls);$("cart-items").append(row);
  }
  if(!count)$("cart-items").append(el("p",null,"Your shopping bag is empty."));
  $("cart-count").textContent=count;$("total").textContent=money(total);$("checkout").disabled=count===0;$("cart-status").textContent="";
  try{localStorage.setItem(storageKey,JSON.stringify(cart));}catch{}
}
function whatsapp(message,inCart=false){
  if(!/^\d{10,15}$/.test(store.whatsapp)){
    const message="Business WhatsApp is not configured yet. Please update products.js.";
    if(inCart)$("cart-status").textContent=message;else notify(message);return;
  }
  const url="https://wa.me/"+store.whatsapp+"?text="+encodeURIComponent(message);
  window.open(url,"_blank","noopener,noreferrer");
}
$("search").addEventListener("input",renderProducts);
$("category").addEventListener("change",renderProducts);
$("open-cart").onclick=()=>$("cart-dialog").showModal();
$("close-cart").onclick=()=>$("cart-dialog").close();
$("contact-button").onclick=()=>whatsapp("Hello! I would like to know more about your sarees.");
$("checkout").onclick=()=>{
  if(store.demo){$("cart-status").textContent="This is a sample catalogue. Real orders are not enabled.";return;}
  const items=products.filter(p=>cart[p.id]).map(p=>p.name+" × "+cart[p.id]+" — "+money(p.price*cart[p.id]));
  if(!items.length)return;
  const total=products.reduce((sum,p)=>sum+p.price*(cart[p.id]||0),0);
  whatsapp("Hello! I would like to request an order:\n\n"+items.join("\n")+"\n\nProduct subtotal: "+money(total)+"\nPlease confirm stock, final price and delivery charges.",true);
};
renderProducts();renderCart();
