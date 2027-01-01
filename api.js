"use strict";
const NS = (() => {
  const {url='',key=''}=window.NS_CONFIG||{};
  const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
  let token='';
  async function request(path,options={}){
    if(!configured)throw new Error('Store setup is incomplete. Follow the setup guide first.');
    const {method='GET',body,headers={}}=options;
    const h={apikey:key,...headers};
    if(token)h.Authorization='Bearer '+token;
    if(body!==undefined && !(body instanceof Blob)){h['Content-Type']='application/json';}
    let response;
    try{response=await fetch(url+path,{method,headers:h,body:body instanceof Blob?body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});}
    catch{throw new Error('Could not connect to the store. Check your internet and database status.');}
    const raw=await response.text();let data;
    try{data=raw?JSON.parse(raw):null;}catch{data=raw;}
    if(!response.ok){const e=new Error(data?.message||data?.msg||data?.error_description||'Request failed ('+response.status+').');e.status=response.status;throw e;}
    return data;
  }
  const rows=(table,filter='')=>request('/rest/v1/'+table+'?select=*'+filter);
  const write=(table,method,filter,body)=>request('/rest/v1/'+table+(filter?'?'+filter:''),{method,body,headers:{Prefer:'return=representation'}});
  return {
    configured,
    async login(email,password){
      token='';
      const result=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
      token=result.access_token;
      try{
        if(await request('/rest/v1/rpc/ns_is_owner',{method:'POST',body:{}})!==true)throw new Error('This account is not the store owner.');
      }catch(e){token='';throw e;}
      return result.user;
    },
    async logout(){try{if(token)await request('/auth/v1/logout',{method:'POST'});}finally{token='';}},
    products:()=>rows('ns_products','&order=created_at.desc'),
    async store(){const result=await rows('ns_store','&id=eq.1');if(!result[0])throw new Error('Store details have not been created.');return result[0];},
    async saveProduct(id,data){const result=await write('ns_products',id?'PATCH':'POST',id?'id=eq.'+encodeURIComponent(id):'',data);if(!result?.length)throw new Error('Product was not saved. Check your owner access.');return result[0];},
    async deleteProduct(id){const result=await write('ns_products','DELETE','id=eq.'+encodeURIComponent(id));if(!result?.length)throw new Error('Product was not deleted.');},
    async saveStore(data){const result=await write('ns_store','PATCH','id=eq.1',data);if(!result?.length)throw new Error('Store settings were not saved.');return result[0];},
    async upload(file){
      const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
      if(!ext)throw new Error('Choose a JPG, PNG or WebP image.');
      if(file.size>5242880)throw new Error('Photo must be under 5 MB.');
      const path='catalogue/'+crypto.randomUUID()+'.'+ext;
      await request('/storage/v1/object/ns-photos/'+path,{method:'POST',body:file,headers:{'Content-Type':file.type,'x-upsert':'false'}});
      return path;
    },
    photo(path){return /^catalogue\/[0-9a-f-]+\.(jpg|png|webp)$/.test(path||'')?url+'/storage/v1/object/public/ns-photos/'+path:'';}
  };
})();
