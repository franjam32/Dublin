// Presentation of public destination forecasts. WMO/Open-Meteo fields; never fabricate missing observations.
const wxEscape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wxNum=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const wxFmt=(v,u='',dec=0)=>wxNum(v)==null?'—':(Math.round(v*10**dec)/10**dec).toLocaleString('es-ES')+u;
export function weatherCondition(code,isDay=1){
 if(wxNum(code)==null)return {key:'unknown',label:'Sin datos'};
 if(code===0)return {key:isDay===0?'moon':'sun',label:'Despejado'};
 if(code===1||code===2)return {key:isDay===0?'cloud':'partly',label:code===1?'Poco nuboso':'Nubes y claros'};
 if(code===3)return {key:'cloud',label:'Nublado'};
 if([45,48].includes(code))return {key:'fog',label:'Niebla'};
 if([51,53,55,56,57].includes(code))return {key:'drizzle',label:'Llovizna'};
 if([61,63,65,66,67].includes(code))return {key:'rain',label:'Lluvia'};
 if([71,73,75,77,85,86].includes(code))return {key:'snow',label:'Nieve'};
 if([80,81,82].includes(code))return {key:'rain',label:'Chubascos'};
 if([95,96,99].includes(code))return {key:'storm',label:'Tormenta'};
 return {key:'unknown',label:'Sin descripción'};
}
const WX_CLOUD='<path d="M12 27h19a7 7 0 0 0 .4-14A10 10 0 0 0 12.6 12 7.5 7.5 0 0 0 12 27Z" class="wx-cloud"/>';
const WX_SUN='<circle cx="20" cy="20" r="7" class="wx-sun"/><path d="M20 3v5m0 24v5M3 20h5m24 0h5M8 8l4 4m16 16 4 4M8 32l4-4M28 12l4-4" class="wx-sun"/>';
export function weatherIcon(code,isDay){
 const {key,label}=weatherCondition(code,isDay);
 let body=key==='sun'?WX_SUN:key==='moon'?'<path d="M30 27a14 14 0 0 1-17-17A14 14 0 1 0 30 27Z" class="wx-sun"/>':key==='partly'?'<g transform="translate(-1,-5) scale(.7)">'+WX_SUN+'</g>'+WX_CLOUD:key==='cloud'?WX_CLOUD:key==='fog'?WX_CLOUD+'<path d="M5 32h30M9 37h22" class="wx-rain"/>':key==='rain'||key==='drizzle'?WX_CLOUD+'<path d="m13 31-3 6m12-6-3 6m12-6-3 6" class="wx-rain"/>':key==='snow'?WX_CLOUD+'<path d="M12 32v5m-2.5-2.5h5M22 30v5m-2.5-2.5h5M31 32v5m-2.5-2.5h5" class="wx-rain"/>':key==='storm'?WX_CLOUD+'<path d="m22 27-6 7h6l-3 5 10-10h-7" class="wx-sun"/>':'<circle cx="20" cy="20" r="12" class="wx-cloud"/><path d="M15 16a5 5 0 1 1 7 5l-2 3m0 4v1" class="wx-cloud"/>';
 return `<svg class="wx-icon" viewBox="0 0 40 40" role="img" aria-label="${wxEscape(label)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}
export function hourlyRows(data,date){
 let a=data?.hourly;if(!Array.isArray(a?.time))return [];
 return a.time.map((t,i)=>{
  if(typeof t!=='string'||!t.startsWith(date+'T')||!/^\d\d:\d\d$/.test(t.slice(11,16)))return null;
  let v=k=>wxNum(a[k]?.[i]);
  return {time:t.slice(11,16),temp:v('temperature_2m'),feels:v('apparent_temperature'),code:v('weather_code'),isDay:v('is_day'),rain:v('precipitation_probability'),mm:v('precipitation'),gust:v('wind_gusts_10m'),vis:v('visibility')};
 }).filter(Boolean);
}
function wxGraph(rows){
 const valid=rows.filter(r=>r.temp!==null);if(valid.length<2)return '';
 const hi=Math.max(...valid.map(r=>r.temp)),lo=Math.min(...valid.map(r=>r.temp)),scale=Math.max(hi-lo,2);
 const x=t=>14+(Number(t.slice(0,2))+Number(t.slice(3,5))/60)*13.7,y=t=>70-(t-lo)/scale*45;
 let segments=[],points=[];for(const r of rows){if(r.temp===null){if(points.length)segments.push(points);points=[];continue}points.push(x(r.time).toFixed(1)+','+y(r.temp).toFixed(1))}if(points.length)segments.push(points);
 return `<figure class="wx-chart"><svg viewBox="0 0 350 96" role="img" aria-label="Temperatura durante el día: mínima ${wxFmt(lo,' grados')}, máxima ${wxFmt(hi,' grados')}"><path d="M14 25H331M14 47H331M14 70H331" class="wx-chart-grid"/>${segments.map(p=>`<polyline points="${p.join(' ')}" class="wx-chart-line"/>`).join('')}${valid.map((r,i)=>i%6===0?`<circle cx="${x(r.time).toFixed(1)}" cy="${y(r.temp).toFixed(1)}" r="3" class="wx-chart-point"/>`:'').join('')}<text x="14" y="13">${wxFmt(hi,' °')}</text><text x="14" y="83">${wxFmt(lo,' °')}</text>${[0,6,12,18,23].map(h=>`<text x="${14+h*13.7}" y="94" text-anchor="${h===0?'start':h===23?'end':'middle'}">${String(h).padStart(2,'0')}</text>`).join('')}</svg></figure>`;
}
function wxDayData(data,date){let d=data?.daily;if(!Array.isArray(d?.time))return null;let i=d.time.indexOf(date);if(i<0)return null;return {low:wxNum(d.temperature_2m_min?.[i]),high:wxNum(d.temperature_2m_max?.[i]),code:wxNum(d.weather_code?.[i]),rain:wxNum(d.precipitation_probability_max?.[i]),mm:wxNum(d.precipitation_sum?.[i]),gust:wxNum(d.wind_gusts_10m_max?.[i]),sunrise:String(d.sunrise?.[i]||'').slice(11,16),sunset:String(d.sunset?.[i]||'').slice(11,16)}}
export function weatherVisual(data,date,{region='Dublín',localTime='',at='',age=false,demo=false}={}){
 const rows=hourlyRows(data,date),d=wxDayData(data,date),isToday=localTime.slice(0,10)===date;
 const now=Number(localTime.slice(11,13));
 const focus=isToday?rows.find(r=>Number(r.time.slice(0,2))===now):null;
 const c=focus&&data.current?data.current:null;
 if(!d&&!rows.length)return '<p class="notice">Sin previsión para la fecha seleccionada. Actualiza los datos o elige otro día.</p>';
 const condition=weatherCondition(c?.weather_code??d?.code,c?.is_day??1);
 const first=isToday?String(Math.max(0,now)).padStart(2,'0')+':00':'08:00';
 const currentTemp=c?wxNum(c.temperature_2m):d?.high;
 return `<section class="wx-visual"><div class="wx-sky wx-${condition.key} ${demo?'wx-demo':''}">${demo?'<span class="wx-demo-label">DATOS FICTICIOS · DEMOSTRACIÓN</span>':''}<div class="wx-sky-top"><div><p class="wx-place">${wxEscape(region)}</p><p class="wx-date">${wxEscape(date.slice(8))} dic · hora local</p></div>${weatherIcon(c?.weather_code??d?.code,c?.is_day??1)}</div><div class="wx-large-temp">${wxFmt(currentTemp,'°')}</div><h2>${wxEscape(condition.label)}</h2><p>${c?'Temperatura actual del modelo':'Máxima diaria prevista'} · Máx. ${wxFmt(d?.high,'°')} · Mín. ${wxFmt(d?.low,'°')}</p><div class="wx-sky-metrics"><span>Lluvia máx. <strong>${wxFmt(d?.rain,'%')}</strong></span><span>Rachas <strong>${wxFmt(d?.gust,' km/h')}</strong></span></div><p class="wx-stamp">${demo?'No utilizar para tomar decisiones.':('Open-Meteo · '+wxEscape(at||'Fecha de consulta desconocida')+(age?' · datos antiguos, actualiza.':''))}</p></div>
 <div class="wx-hour-panel"><h3>Previsión por horas</h3><p class="muted">Desliza horizontalmente para ver el día completo. La lluvia indica probabilidad y las rachas, máximos estimados.</p>${rows.length?`<div class="wx-hour-scroll" tabindex="0" aria-label="Predicción horaria desplazable" data-wx-first="${wxEscape(first)}">${rows.map(r=>`<article class="wx-hour" data-wx-hour="${wxEscape(r.time)}"><time>${wxEscape(r.time)}</time>${weatherIcon(r.code,r.isDay)}<strong class="wx-hour-temp">${wxFmt(r.temp,'°')}</strong><span class="wx-hour-feels">Sens. ${wxFmt(r.feels,'°')}</span><span class="wx-hour-rain">◆ ${wxFmt(r.rain,'%')}</span><span>${wxFmt(r.mm,' mm',1)}</span><span class="wx-hour-wind">Racha <b>${wxFmt(r.gust,' km/h')}</b></span><span>Vis. ${wxFmt(r.vis==null?null:r.vis/1000,' km',1)}</span></article>`).join('')}</div>${wxGraph(rows)}`:'<p class="notice">No hay información por horas para esa fecha.</p>'}
 <div class="wx-details"><div><span>Salida del sol</span><strong>${wxEscape(d?.sunrise||'—')}</strong></div><div><span>Puesta del sol</span><strong>${wxEscape(d?.sunset||'—')}</strong></div><div><span>Lluvia acumulada</span><strong>${wxFmt(d?.mm,' mm',1)}</strong></div></div></div></section>`;
}
export function weatherDays(data,dates,selected){
 return dates.map(date=>{
  let d=wxDayData(data,date);return `<button class="wx-day-row ${selected===date?'active':''}" data-do="wx-day" aria-pressed="${selected===date}" data-day="${wxEscape(date.slice(-2))}"><span>${wxEscape(date.slice(-2))} dic</span>${weatherIcon(d?.code,1)}<span class="wx-day-range"><small>Mín. ${wxFmt(d?.low,'°')}</small><b>${wxFmt(d?.high,'°')}</b></span><span class="wx-day-risk">Lluvia ${wxFmt(d?.rain,'%')}<small>Rachas ${wxFmt(d?.gust,' km/h')}</small></span></button>`;
 }).join('');
}
export function syntheticWeather(regionIndex=0){
 const keys=['temperature_2m','apparent_temperature','weather_code','is_day','precipitation_probability','precipitation','wind_gusts_10m','visibility'];
 const hourly={time:[],...Object.fromEntries(keys.map(k=>[k,[]]))},daily={time:[],temperature_2m_min:[],temperature_2m_max:[],weather_code:[],precipitation_probability_max:[],precipitation_sum:[],wind_gusts_10m_max:[],sunrise:[],sunset:[]};
 for(let j=0;j<6;j++){
  const date='2026-12-'+(26+j),temperatures=[],probs=[],gusts=[],rainfall=[];
  for(let h=0;h<24;h++){
   const t=Math.round((5.5+3.1*Math.sin((h-7)*Math.PI/12)+j*.17-regionIndex*.28)*10)/10,rain=Math.min(90,Math.max(3,Math.round(9+j*5+regionIndex*6+(h>=12&&h<17?25:0)))),gust=18+regionIndex*6+(h>=11?6:1),mm=rain>35?.4:0;
   hourly.time.push(date+'T'+String(h).padStart(2,'0')+':00');
   const v=[t,t-2.1,rain>35?61:h<8||h>=17?3:2,h>=8&&h<17?1:0,rain,mm,gust,Math.max(1000,13000-regionIndex*1500-(rain>35?5000:0))];
   keys.forEach((key,i)=>hourly[key].push(v[i]));temperatures.push(t);probs.push(rain);gusts.push(gust);rainfall.push(mm);
  }
  daily.time.push(date);daily.temperature_2m_min.push(Math.min(...temperatures));daily.temperature_2m_max.push(Math.max(...temperatures));daily.weather_code.push(Math.max(...probs)>35?61:2);daily.precipitation_probability_max.push(Math.max(...probs));daily.precipitation_sum.push(rainfall.reduce((a,b)=>a+b,0));daily.wind_gusts_10m_max.push(Math.max(...gusts));daily.sunrise.push(date+'T08:39');daily.sunset.push(date+'T16:11');
 }
 return {hourly,daily};
}
