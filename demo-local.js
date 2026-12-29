// Adaptador de demostración: las únicas consultas remotas de datos son SELECT anónimos.
function crearDemoLocal(lector, autenticacion) {
  const tablas = new Set(['plantas','configuracion','configuracion_web','sobre_nosotros','presentacion_vivero','ubicacion']);
  const cuenta = 'micuentadepruebas555@gmail.com', uid = 'fd553575-629f-415d-a929-6a3835ff36f4';
  const autorizado = u => u?.id === uid && u.email?.toLowerCase() === cuenta;
  const fallo = message => ({data:null,error:{message}});
  const db = new Promise((resolve,reject)=>{const r=indexedDB.open('vivero-publico-v1',1); r.onupgradeneeded=()=>r.result.createObjectStore('cambios'); r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error);});
  async function trans(modo, fn){const d=await db; return new Promise((resolve,reject)=>{const t=d.transaction('cambios',modo);const s=t.objectStore('cambios');let r;try{r=fn(s);}catch(e){reject(e);return;}t.oncomplete=()=>resolve(r?.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Operación cancelada'));});}
  const get = k=>trans('readonly',s=>s.get(k));
  const put = (k,v)=>trans('readwrite',s=>s.put(v,k));
  let cola=Promise.resolve();
  const serial=fn=>{const p=cola.then(()=>navigator.locks ? navigator.locks.request("vivero-publico-cambios",fn) : fn());cola=p.catch(()=>{});return p;};
  async function permiso(){const {data,error}=await autenticacion.auth.getUser();if(error||!autorizado(data?.user))throw Error('Inicia sesión con la cuenta de demostración.');}
  async function base(tabla){let filas=[];for(let i=0;;i+=500){const {data,error}=await lector.from(tabla).select('*').order('id').range(i,i+499);if(error)throw Error(error.message);filas.push(...data);if(data.length<500)return tabla==='ubicacion'&&!filas.length?[{id:1,titulo:"Visita nuestro vivero",descripcion:"",direccion:"",referencia:"",horario:"",google_maps_url:"",google_maps_embed:"",visible:false}]:filas;}}
  class Consulta {
    constructor(tabla){this.tabla=tabla;this.op='select';this.filtros=[];this.cols='*';}
    select(cols='*'){this.cols=cols;return this;}
    eq(k,v){this.filtros.push(r=>String(r[k])===String(v));return this;}
    or(expr){const terms=expr.split(',').map(x=>{const m=x.match(/^(nombre|codigo)\.ilike\.%(.+)%$/);if(!m)throw Error('Filtro no admitido');return m;});this.filtros.push(r=>terms.some(m=>String(r[m[1]]??'').toLowerCase().includes(m[2].toLowerCase())));return this;}
    order(k,o={}){this.orden=[k,o.ascending!==false];return this;}
    range(a,b){this.rango=[a,b];return this;}
    limit(n){return this.range(0,n-1);}
    single(){this.uno='single';return this;}
    maybeSingle(){this.uno='maybe';return this;}
    update(v){this.op='update';this.valor=v;return this;}
    insert(v){this.op='insert';this.valor=v;return this;}
    upsert(v){this.op='upsert';this.valor=v;return this;}
    delete(){this.op='delete';return this;}
    then(a,b){return this.run().then(a,b);}
    async run(){try{
      // Adelantar únicamente SELECT anónimos; la combinación con cambios locales
      // y todas las mutaciones siguen en la cola y el bloqueo existentes.
      const lectura=this.op==='select'&&tablas.has(this.tabla)
        ? base(this.tabla).then(data=>({data}),error=>({error})) : null;
      return await serial(async()=>{if(!tablas.has(this.tabla))throw Error('Tabla no admitida');if(this.op!=='select')await permiso();const originales=lectura?await lectura.then(r=>{if(r.error)throw r.error;return r.data;}):await base(this.tabla);const cambios=await get(this.tabla)||{};const mapa=new Map(originales.map(r=>[String(r.id),r]));for(const [id,v] of Object.entries(cambios)){if(v===null)mapa.delete(id);else mapa.set(id,{...mapa.get(id),...v});}let filas=[...mapa.values()].filter(r=>this.filtros.every(f=>f(r)));if(this.op!=='select'){if(this.op==='insert'||this.op==='upsert'){const v={...this.valor};if(v.id==null)v.id=-Date.now()*1000-Math.floor(Math.random()*1000);const id=String(v.id);if(this.op==='insert'&&mapa.has(id))throw Error('Identificador duplicado');cambios[id]={...cambios[id],...v};filas=[{...mapa.get(id),...v}];}else{if(!filas.length)throw Error('No se encontró el registro para guardar.');for(const r of filas){const id=String(r.id);cambios[id]=this.op==='delete'?null:{...cambios[id],...this.valor};}if(this.op==='update')filas=filas.map(r=>({...r,...this.valor}));}await put(this.tabla,cambios);}if(this.orden){const [k,asc]=this.orden;filas.sort((a,b)=>(a[k]>b[k]?1:a[k]<b[k]?-1:0)*(asc?1:-1));}const count=filas.length;if(this.rango)filas=filas.slice(this.rango[0],this.rango[1]+1);if(this.cols!=='*')filas=filas.map(r=>Object.fromEntries(this.cols.split(',').map(k=>[k.trim(),r[k.trim()]])));if(this.uno){if(filas.length>1||(!filas.length&&this.uno==='single'))throw Error('Registro no disponible');return {data:filas[0]||null,error:null,count};}return {data:filas,error:null,count};});}catch(e){return fallo(e.message||'No se pudo acceder al almacenamiento local.');}}
  }
  const imagenes=new Map();
  return {from:t=>new Consulta(t), reset:()=>serial(()=>trans('readwrite',s=>s.clear())), auth:{
    async getUser(){const r=await autenticacion.auth.getUser();return autorizado(r.data?.user)?r:{data:{user:null},error:null};},
    async signInWithPassword(v){if(v.email.toLowerCase()!==cuenta)return fallo('Utiliza la cuenta de demostración.');const r=await autenticacion.auth.signInWithPassword(v);if(!r.error&&!autorizado(r.data?.user)){await autenticacion.auth.signOut({scope:'local'});return fallo('Cuenta no autorizada para la demostración.');}return r;},
    signOut:()=>autenticacion.auth.signOut({scope:'local'}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),resetPasswordForEmail:async()=>fallo('No disponible en la demostración.'),updateUser:async()=>fallo('No disponible en la demostración.')},
    storage:{from:bucket=>({async upload(path,file){try{await permiso();if(!['plantas','vivero-presentacion'].includes(bucket)||!/^image\/(webp|png|jpeg)$/.test(file.type))throw Error('Imagen no admitida');const url=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(file);});imagenes.set(bucket+'/'+path,url);return {data:{path},error:null};}catch(e){return fallo(e.message);}},getPublicUrl(path){const k=bucket+'/'+path;const url=imagenes.get(k);imagenes.delete(k);return {data:{publicUrl:url}};},async remove(){return {data:[],error:null};}})} };
}
