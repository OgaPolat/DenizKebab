(() => {
  'use strict';
  const cfg=window.DENIZ_CONFIG;
  const live=Boolean(cfg.supabaseUrl&&cfg.publishableKey);
  const key='deniz-preview-v1';
  const defaults=()=>({menu:window.DENIZ_SAMPLE_MENU,orders:[],calls:[],tables:[]});
  let session=null;
  function read(){try{const d=JSON.parse(localStorage.getItem(key));return d&&Array.isArray(d.menu)&&Array.isArray(d.orders)&&Array.isArray(d.calls)?d:defaults()}catch{return defaults()}}
  function write(d){localStorage.setItem(key,JSON.stringify(d));}
  const uuid=()=>crypto.randomUUID();
  async function api(path, method='GET', body, auth=false){
    const headers={apikey:cfg.publishableKey,'Content-Type':'application/json'};
    if(auth){if(!session)throw new Error('Staff sign-in required');headers.Authorization='Bearer '+session.access_token;}
    const response=await fetch(cfg.supabaseUrl.replace(/\/$/,'')+path,{method,headers,...(body===undefined?{}:{body:JSON.stringify(body)})});
    const result=await response.json().catch(()=>null);
    if(!response.ok)throw new Error(result?.message||result?.error_description||'Request failed');return result;
  }
  const rpc=(name,body,staff=false)=>api('/rest/v1/rpc/'+name,'POST',body,staff);
  async function uploadImage(file){if(!file||!file.type.startsWith('image/'))throw Error('Choisissez une image');if(file.size>(live?5:2)*1024*1024)throw Error(live?'Image maximum : 5 Mo':'En démo, choisissez une image de 2 Mo maximum');if(!live)return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Lecture impossible'));reader.readAsDataURL(file)});if(!session)throw Error('Connexion équipe requise');const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg',path=uuid()+'.'+ext,base=cfg.supabaseUrl.replace(/\/$/,'');const response=await fetch(base+'/storage/v1/object/deniz-menu/'+path,{method:'POST',headers:{apikey:cfg.publishableKey,Authorization:'Bearer '+session.access_token,'Content-Type':file.type},body:file});const result=await response.json().catch(()=>null);if(!response.ok)throw Error(result?.message||'Upload impossible');return base+'/storage/v1/object/public/deniz-menu/'+path;}
  function validateCart(items,menu){if(!Array.isArray(items)||!items.length||items.length>30)throw Error('Invalid basket');return items.map(i=>{const dish=menu.find(d=>d.id===i.id&&d.available);if(!dish||!Number.isInteger(i.qty)||i.qty<1||i.qty>20)throw Error('Invalid item');return {...i,name:dish.name,price:dish.price}})}
  window.DenizData={
    live,
    async menu(){return live?api('/rest/v1/deniz_menu_items?select=*&available=eq.true&order=id'):read().menu.filter(d=>d.available)},
    async staffMenu(){return live?api('/rest/v1/deniz_menu_items?select=*&order=id','GET',undefined,true):read().menu},
    async login(identifier,password){if(!live)return true;const value=String(identifier||'').trim();const email=value.toLowerCase()==='oga'?'ogapolat2@gmail.com':value;session=await api('/auth/v1/token?grant_type=password','POST',{email,password});try{await rpc('deniz_staff_access',{},true)}catch(e){session=null;throw e}return true},
    logout(){session=null},
    async submit(items,table,token){if(live)return rpc('deniz_submit_order',{p_items:items,p_token:token});const d=read();const rows=validateCart(items,d.menu);if(!/^(takeaway|[1-9][0-9]?)$/.test(table))throw Error('Choose a table');const order={id:uuid(),number:(d.orders.at(-1)?.number||0)+1,table_label:table,items:rows,status:'pending',created_at:new Date().toISOString()};d.orders.push(order);write(d);return order},
    async cancel(id){if(live)return rpc('deniz_cancel_order',{p_order:id});const d=read();const o=d.orders.find(x=>x.id===id);if(!o||o.status!=='pending'||Date.now()-Date.parse(o.created_at)>20000)throw Error('Cancellation window closed');o.status='cancelled';write(d)},
    async call(table,token){if(live)return rpc('deniz_call_staff',{p_token:token});if(!/^[1-9][0-9]?$/.test(table))throw Error('Choose a table');const d=read();if(d.calls.some(c=>c.table_label===table&&!c.resolved))throw Error('Staff has already been called');d.calls.push({id:uuid(),table_label:table,resolved:false});write(d)},
    async snapshot(){return live?{orders:await api('/rest/v1/deniz_orders?select=*&order=number.desc&limit=100','GET',undefined,true),calls:await api('/rest/v1/deniz_staff_calls?select=*&resolved=eq.false','GET',undefined,true)}:read()},
    async setStatus(id,status){if(live)return rpc('deniz_advance_order',{p_order:id,p_status:status},true);const d=read();const o=d.orders.find(x=>x.id===id);const allowed={pending:['accepted','denied'],accepted:['ready','denied'],ready:['done']};if(!o||!allowed[o.status]?.includes(status))throw Error('Invalid status change');o.status=status;write(d)},
    async resolve(id){if(live)return rpc('deniz_resolve_call',{p_call:id},true);const d=read();const c=d.calls.find(x=>x.id===id);if(c)c.resolved=true;write(d)},
    async saveDish(dish){const item={...dish,name:{fr:dish.name.fr||dish.name,en:dish.name.fr||dish.name},description:{fr:dish.description.fr||dish.description||'',en:dish.description.fr||dish.description||''}};if(live)return rpc('deniz_save_menu_item',{p_item:item},true);const d=read();const i=d.menu.findIndex(x=>x.id===item.id);if(i<0)d.menu.push(item);else d.menu[i]=item;write(d)},
    async deleteDish(id){if(live)return rpc('deniz_delete_menu_item',{p_id:id},true);const d=read();d.menu=d.menu.filter(x=>x.id!==id);write(d)},uploadImage,
    async table(token){return live?rpc('deniz_table_label',{p_token:token}):null},
    async tables(){return live?rpc('deniz_list_tables',{},true):read().tables},
    async createTable(label){if(live)return rpc('deniz_create_table',{p_label:label},true);const d=read();const t={label,token:uuid()};if(d.tables.some(x=>x.label===label))throw Error('Table already exists');d.tables.push(t);write(d);return t}
  };
})();
