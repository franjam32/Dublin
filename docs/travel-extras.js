// Attachments and preparatory checklist. No automatic external communication.
export const PREP_GROUPS=[
 {title:'Documentación y entradas',items:['Comprobar documentación de identidad válida','Completar check-in de los vuelos','Abrir las tarjetas de embarque en la app oficial de la aerolínea','Guardar entradas y pases Wallet cuando los ofrezca el proveedor','Guardar confirmación del alojamiento y hora de llegada']},
 {title:'Desplazamientos',items:['Comprobar reserva del parking y horario de lanzadera','Revisar ruta, tráfico y hora de salida al aeropuerto','Comprobar traslado del aeropuerto al alojamiento']},
 {title:'Equipaje y móvil',items:['Preparar equipaje y comprobar límites de la aerolínea','Cargadores, batería externa y adaptador de enchufe','Comprobar roaming y datos móviles','Descargar mapas sin conexión y probar las entradas sin cobertura','Tarjeta sanitaria europea o seguro y medicación habitual']}
];
export function prepKey(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ')}
export function missingPrep(prep){const existing=new Set((prep||[]).map(x=>prepKey(x.title)));return PREP_GROUPS.map(g=>({...g,items:g.items.filter(x=>!existing.has(prepKey(x)))})).filter(g=>g.items.length)}
export function addPrepTemplates(prep,selected){
 const existing=new Set(prep.map(i=>prepKey(i.title))),allowed=new Set(PREP_GROUPS.flatMap(g=>g.items));
 let n=0;for(const t of selected){if(!allowed.has(t)||existing.has(prepKey(t)))continue;prep.push({title:t,done:false});existing.add(prepKey(t));n++}return n;
}
export function ticketHttps(raw){
 if(!String(raw||'').trim())return '';
 try{const u=new URL(String(raw).trim());if(u.protocol!=='https:'||u.username||u.password||String(raw).length>3000)throw Error();return u.href}catch{throw Error('El enlace de entrada o Wallet debe ser HTTPS y no contener credenciales.')}
}
export const LOCAL_PASS_TYPES=['application/vnd.apple.pkpass','application/vnd.apple.pkpasses'];
export async function inspectTicketFile(file){
 if(!file?.size||file.size>15*1024*1024||typeof file.slice!=='function')throw Error('Archivo vacío o superior a 15 MB.');
 const name=String(file.name||'').trim();
 if(!name||name.length>250)throw Error('Nombre de archivo no válido.');
 const ext=name.split('.').pop().toLowerCase();
 const b=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const has=(arr,offset=0)=>arr.every((v,i)=>b[offset+i]===v);
 let mime='';
 if(ext==='pdf'&&has([37,80,68,70,45]))mime='application/pdf';
 if(['jpg','jpeg'].includes(ext)&&has([255,216,255]))mime='image/jpeg';
 if(ext==='png'&&has([137,80,78,71,13,10,26,10]))mime='image/png';
 if(ext==='webp'&&has([82,73,70,70])&&has([87,69,66,80],8))mime='image/webp';
 if(['pkpass','pkpasses'].includes(ext)&&has([80,75,3,4]))mime=ext==='pkpass'?LOCAL_PASS_TYPES[0]:LOCAL_PASS_TYPES[1];
 if(!mime)throw Error('Formato no admitido o archivo dañado. Usa PDF, JPEG, PNG, WebP o el pase Wallet original.');
 if(file.type&&file.type!==mime&&!['application/octet-stream','application/zip',''].includes(file.type))throw Error('El tipo declarado no coincide con el contenido del archivo.');
 return {name,mime,localOnly:LOCAL_PASS_TYPES.includes(mime)};
}
