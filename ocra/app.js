(()=>{"use strict";
const form=document.getElementById("ocraForm"),status=document.getElementById("status"),fileInput=document.getElementById("fileInput");
let dirty=false;
const fields=[...form.querySelectorAll("input,select,textarea")];

function initNavigation(){
 const screens=[...document.querySelectorAll(".screen:not(.simulation-recovery-screen)")];
 const recoveryScreen=document.querySelector(".simulation-recovery-screen");
 const counter=document.getElementById("screenCounter");
 const prev=document.getElementById("prevBtn");
 const next=document.getElementById("nextBtn");
 const directBtn=document.getElementById("directAccessBtn");
 const directPanel=document.getElementById("ocraDirectAccess");
 const directGrid=document.getElementById("ocraDirectAccessGrid");
 const directTitle=document.getElementById("ocraDirectAccessTitle");
 let current=0;
 let directOpen=false,returnToRecovery=false;

 function closeDirectAccess(){
   directOpen=false;
   if(directPanel)directPanel.hidden=true;
   if(directBtn){directBtn.textContent="Accesos directos";directBtn.setAttribute("aria-expanded","false");}
   prev.hidden=false;
   next.hidden=false;
 }

 function showDirectAccess(){
   if(!directPanel||directOpen)return;
   returnToRecovery=!!recoveryScreen?.classList.contains("active");
   screens.forEach(screen=>screen.classList.remove("active"));
   if(recoveryScreen){recoveryScreen.hidden=true;recoveryScreen.classList.remove("active");}
   directOpen=true;
   directPanel.hidden=false;
   refreshDirectAccessStatus();
   directBtn.textContent="Volver al apartado";
   directBtn.setAttribute("aria-expanded","true");
   counter.textContent="Accesos directos";
   prev.hidden=true;
   next.hidden=true;
   directTitle?.focus();
   window.scrollTo({top:0,behavior:"smooth"});
 }

 function returnFromDirectAccess(){
   if(returnToRecovery)showSimulationRecovery();else renderNavigation();
   directBtn?.focus();
 }

 function refreshDirectAccessStatus(){
   if(!directGrid)return;
   const issues=studyRequiredIssues();
   directGrid.querySelectorAll("[data-ocra-completion]").forEach(label=>{
     const id=label.dataset.ocraCompletion;
     if(id==="0"){
       const names=["empresa","departamento","fecha","area","puesto","tarea"];
       const count=names.filter(name=>String(form.elements[name]?.value??"").trim()!=="").length;
       label.textContent=count===names.length?"Completado":count?"En curso":"Pendiente";
     }else if(id==="8"){
       const p=ensureManualPosture();
       const selected=["shoulder","elbow","wrist"].some(kind=>["right","left"].some(side=>p[kind][side].source==="kinovea"));
       label.textContent=!selected?"Opcional":issues.some(issue=>/Kinovea|lado de grabación/.test(issue.label))?"Pendiente":"Completado";
     }else{
       label.textContent=issues.some(issue=>issue.screen===id)?"Pendiente":"Completado";
     }
   });
 }
 function buildDirectAccess(){
   if(!directGrid)return;
   const descriptions={
     "Identificación del estudio":"Empresa, puesto y tarea evaluada.",
     "Jornada y recuperación":"Horario, pausas, comida y recuperación.",
     "Tiempos de exposición y ciclos":"TNTR, ciclos efectivos y multiplicador de duración.",
     "Acciones técnicas y estereotipia":"Frecuencia de las acciones y repetición durante el ciclo.",
     "Fuerza":"Duración de cada nivel de fuerza.",
     "Análisis mediante Kinovea":"Archivos JSON, asignación de marcadores y revisión de datos.",
     "Postura de hombro":"Evaluación de hombro por extremidad.",
     "Postura de codo":"Evaluación de codo por extremidad.",
     "Postura de muñeca, mano y dedos":"Muñeca, agarres y exposición de mano y dedos.",
     "Factores complementarios":"Factores complementarios de la tarea.",
     "Resultados de la evaluación":"Índices, niveles de riesgo y probabilidad de TME.",
     "Simulación":"Simular mejoras y comprobar el efecto sobre los índices.",
     "Tablas para informe Word":"Consultar y copiar las tablas del estudio."
   };
   screens.forEach((screen,index)=>{
     const stepNumber=screen.querySelector(".screen-title > span");
     if(stepNumber)stepNumber.textContent=String(index+1);
     const title=screen.querySelector(".screen-title h2")?.textContent.trim()||"Pantalla "+(index+1);
     const shortcut=screen.dataset.screen==="15"?["✓","Resultado"]:screen.dataset.screen==="16"?["↗","Simulación"]:screen.id==="ocraReportTablesScreen"?["▣","Informe Word"]:null;
     const card=document.createElement("button"),number=document.createElement("span"),body=document.createElement("span"),heading=document.createElement("strong"),description=document.createElement("small");
     card.type="button";card.className="dashboard-card"+(shortcut?" dashboard-result-shortcut":"");
     number.className="dashboard-number";number.textContent=String(index+1);number.setAttribute("aria-hidden","true");
     heading.textContent=title;description.textContent=descriptions[title]||"";
     body.append(heading,description);
     if(shortcut){const label=document.createElement("em");label.textContent=shortcut[1];body.append(label);}
     else{const label=document.createElement("em");label.dataset.ocraCompletion=screen.dataset.screen;label.textContent="Pendiente";body.append(label);}
     card.append(number,body);
     card.addEventListener("click",()=>{
       if(screen.id==="ocraReportTablesScreen")renderWordTables();
       show(index);
       const target=screen.querySelector(".screen-title h2");
       if(target){target.setAttribute("tabindex","-1");target.focus({preventScroll:true});}
     });
     directGrid.append(card);
   });
 }


 function renderNavigation(){
   closeDirectAccess();
   current=Math.max(0,Math.min(screens.length-1,current));
   screens.forEach((screen,index)=>screen.classList.toggle("active",index===current));
   if(recoveryScreen){
     recoveryScreen.hidden=true;
     recoveryScreen.classList.remove("active");
   }
   counter.textContent="Pantalla "+(current+1)+" de "+screens.length;
   prev.disabled=current===0;
   next.disabled=current===screens.length-1;
   window.scrollTo({top:0,behavior:"smooth"});
 }

 function show(index){
   current=Number.isFinite(index)?index:0;
   if(screens[Math.max(0,Math.min(screens.length-1,current))]?.dataset.screen==="16"){
    try{simRefreshFromStudyIfUnmodified()}catch(error){console.error("OCRA simulation refresh:",error);}
   }
   renderNavigation();
   refreshStudyGate();
 }

 function navigate(delta){
   show(current+delta);
 }

 function showSimulationRecovery(){
   if(!recoveryScreen)return;
   closeDirectAccess();
   screens.forEach(screen=>screen.classList.remove("active"));
   recoveryScreen.hidden=false;
   recoveryScreen.classList.add("active");
   const simulationIndex=screens.findIndex(screen=>screen.dataset.screen==="16");
   const parentNumber=simulationIndex+1;
   const recoveryNumber=recoveryScreen.querySelector(".screen-title > span");
   if(recoveryNumber)recoveryNumber.textContent=String(parentNumber);
   counter.textContent="Pantalla "+parentNumber+" de "+screens.length+" · Pausas y recuperación";
   prev.disabled=true;
   next.disabled=true;
   window.scrollTo({top:0,behavior:"smooth"});
 }

 function closeSimulationRecovery(){
   renderNavigation();
 }

 function showSimulation(){
   const simulationScreen=document.querySelector('.screen[data-screen="16"]');
   const index=screens.indexOf(simulationScreen);
   if(index>=0)show(index);
 }

 function showReportTables(){
   const reportScreen=document.getElementById("ocraReportTablesScreen");
   const index=screens.indexOf(reportScreen);
   if(index>=0)show(index);
 }

 buildDirectAccess();
 directBtn?.addEventListener("click",()=>directOpen?returnFromDirectAccess():showDirectAccess());
 prev.addEventListener("click",()=>navigate(-1));
 next.addEventListener("click",()=>navigate(1));

 const controller={show,navigate,showSimulation,showSimulationRecovery,closeSimulationRecovery,showReportTables,get current(){return current}};
 window.OCRA_Navigation=controller;
 renderNavigation();
 return controller;
}
const n=name=>{const v=parseFloat(form.elements[name]?.value);return Number.isFinite(v)?v:0};
const fmt=(v,d=2)=>Number.isFinite(v)?v.toFixed(d).replace(".",","):"—";
const values=()=>{const o={savedAt:new Date().toISOString(),values:{},kinovea:{...kinoveaState,videoUrl:""},recovery:{...recoveryState,pauses:(recoveryState.pauses||[]).map(p=>({...p}))}};fields.forEach(f=>{if(f.type==="checkbox")o.values[f.name]=f.checked;else if(f.type==="radio"){if(f.checked)o.values[f.name]=f.value;else if(!(f.name in o.values))o.values[f.name]="";}else o.values[f.name]=f.value});
["compA","compB"].forEach(name=>{
 const selected=form.querySelector('[name="'+name+'"]:checked');
 o.values[name]=selected?selected.value:"";
});if(typeof simulationState!=="undefined"&&simulationState.initialised){
 const baseline=simulationState.baseline||{},current=simulationState.current||simReadState();
 const changed=simStateHasChanges(baseline,current)||simRecoveryHasChanges(simulationState.recoveryBaseline,simRecoveryState);
 if(changed)o.simulation={version:2,timeReference:"cycle",baseline:simClone(baseline),current:simClone(current),recoveryBaseline:simClone(simulationState.recoveryBaseline||{}),recovery:simClone(simRecoveryState)};
}return o};
function apply(o){if(!o||!o.values||typeof o.values!=="object"||Array.isArray(o.values))throw Error("Formato no válido");form.reset();kinoveaState={jsonFiles:[],dataSets:[],data:null,mapping:{},range:{mode:"all",start:0,end:0,cycles:1}};recoveryState={method:"schedule",start:"",end:"",minPause:8,pauses:[],mealId:null,lastResult:null};simulationState={baseline:null,current:null,initialised:false};simRecoveryState={start:"",end:"",minPause:8,pauses:[],lastResult:null};if(form.elements.recoveryInCycle)form.elements.recoveryInCycle.checked=o.values.recoveryInCycle===true;fields.forEach(f=>{if(!(f.name in o.values))return;if(f.type==="checkbox")f.checked=!!o.values[f.name];else if(f.type==="radio")f.checked=String(o.values[f.name]??"")===String(f.value);else f.value=o.values[f.name]??""});
["compA","compB"].forEach(name=>{
 const value=o.values[name];
 if(value===undefined)return;
 form.querySelectorAll('[name="'+name+'"]').forEach(el=>{el.checked=String(el.value)===String(value)});
});if(o.kinovea)restoreKinoveaState(o.kinovea);if(o.recovery)recoveryState={...recoveryState,...o.recovery,pauses:Array.isArray(o.recovery.pauses)?o.recovery.pauses:[]};dirty=false;recoveryRenderInputs();recoveryCalculateAndRender();updatePostureModeUI();updateForceModeUI();kRenderAnalyses();safeCalculate();if(!studyRequiredIssues().length){
 const hasSavedSimulation=simSavedHasChanges(o.simulation);
 if(hasSavedSimulation){
   simSetInitialFromStudy();
   simRestoreSaved(o.simulation);
 }else{
   simSetInitialFromStudy();
   simRecoveryInitFromStudy();
   simulationState.baseline=simClone(simReadState());
   simulationState.current=simClone(simulationState.baseline);
   simulationState.recoveryBaseline=JSON.parse(JSON.stringify(simRecoveryState));
   simulationState.recoveryCurrent=JSON.parse(JSON.stringify(simRecoveryState));
   simRenderChanged();
   simCalculate();
 }
}dirty=false;status.textContent="Estudio cargado correctamente."}
function lookup(table,x){let r=table[0][1];for(const [k,v] of table){if(x>=k)r=v;else break}return r}
// CENEA-ERGOepm OCRA v16: Q32 (función de duración), con TNTR en minutos.
function durationMultiplier(tntr){
 const t=Math.max(0,Number(tntr)||0);
 return 0.008*t-0.00002547*t*t+0.00000002875*t*t*t;
}
const recTable={0:1,0.5:1.025,1:1.05,1.5:1.086,2:1.12,2.5:1.16,3:1.20,3.5:1.265,4:1.33,4.5:1.40,5:1.48,5.5:1.58,6:1.70,6.5:1.83,7:2,7.5:2.25,8:2.5,9:3};
const recAuto={480:[7,6,5,4,3,2,1,0],460:[7,6,5,4,3,2,1],440:[6.5,5.5,4.5,3.5,2.5,1.5,.5],420:[6,5,4,3,2.5,1.5,0],390:[5.5,4.5,3.5,2.5,1.5,.5,0],360:[5,4,3,2,1,0],330:[4.5,3.5,2.5,1.5,.5,0],300:[4,3,2,1,0],270:[3.5,2.5,1.5,.5,0],240:[3,2,1,0],210:[2.5,1.5,.5,0],180:[2,1,0],120:[1,0],0:[0]};
let recoveryState={method:"schedule",start:"",end:"",minPause:8,pauses:[],mealId:null,lastResult:null};

function recoveryTimeToMinutes(value){
 const m=/^(\d{1,2}):(\d{2})$/.exec(String(value||""));
 if(!m)return null;
 const h=Number(m[1]),min=Number(m[2]);
 return Number.isFinite(h)&&Number.isFinite(min)&&h>=0&&h<24&&min>=0&&min<60?h*60+min:null;
}
function recoveryMinutesToTime(total){
 const t=((Math.round(total)%1440)+1440)%1440;
 return String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0");
}
function shiftSpanMinutes(){
 const start=recoveryTimeToMinutes(form.elements.horaInicio?.value||"");
 const rawEnd=recoveryTimeToMinutes(form.elements.horaFin?.value||"");
 if(start===null||rawEnd===null)return 0;
 let end=rawEnd;
 if(end<=start)end+=1440;
 return Math.max(0,end-start);
}
function shiftBaseMinutes(){
 const span=shiftSpanMinutes();
 if(span>0)return span;
 return n("turnoEfectivoManual")||n("turnoOficial");
}
function recoveryNormalise(){
 recoveryState.pauses=Array.isArray(recoveryState.pauses)?recoveryState.pauses:[];
 recoveryState.minPause=8;
 return recoveryState;
}
function recoveryResidualScore(minutes){
 if(minutes<20)return 0;
 if(minutes<=40)return .5;
 if(minutes<80)return 1;
 return null;
}
function calculateRecoverySchedule(state){
 const s=recoveryTimeToMinutes(state.start), rawEnd=recoveryTimeToMinutes(state.end);
 if(s===null||rawEnd===null)return {hours:null,valid:false,reason:"Indique la hora de inicio y finalización del turno."};
 let e=rawEnd;
 if(e<=s)e+=1440;
 const duration=e-s;
 if(duration<=0)return {hours:null,valid:false,reason:"La duración del turno debe ser superior a 0 minutos."};
 const normalised=(state.pauses||[]).map((p,index)=>{
   const ps=recoveryTimeToMinutes(p.start),peRaw=recoveryTimeToMinutes(p.end);
   if(ps===null||peRaw===null)return null;
   let pe=peRaw;
   while(pe<=ps)pe+=1440;
   while(ps<s) { /* no mutation of source */ break; }
   let relS=ps-s,relE=pe-s;
   while(relE<0){relS+=1440;relE+=1440}
   while(relS>duration){relS-=1440;relE-=1440}
   return {id:p.id||("pause_"+index),start:relS,end:relE,duration:Math.max(0,relE-relS),habitual:p.habitual!==false,type:p.type==="meal"?"meal":"pause",label:p.label||""};
 }).filter(Boolean);
 const longMeals=normalised.filter(p=>p.type==="meal"&&p.habitual&&p.duration>=30&&p.start>=0&&p.end<=duration);
 const primaryMeal=longMeals[0]||null;
 const validPauses=normalised.filter(p=>p.habitual&&p.duration>=state.minPause&&p.start>=0&&p.end<=duration);
 const validForBlocks=validPauses.filter(p=>!primaryMeal||p.id!==primaryMeal.id);
 if(primaryMeal){
   validForBlocks.push(...validPauses.filter(p=>p.id===primaryMeal.id));
 }else{
   /* A meal under 30 minutes remains a normal pause and can recover its containing block. */
 }
 const steps=[], recoveredRanges=[];
 let no=0;
 const addBlock=(a,b)=>{
   if(b<=a)return;
   const hit=validForBlocks.some(p=>p.end>a&&p.start<b);
   steps.push({kind:"block",start:a,end:b,recovered:hit,hours:hit?0:1,pauseIds:validForBlocks.filter(p=>p.end>a&&p.start<b).map(p=>p.id)});
   if(hit)recoveredRanges.push([a,b]); else no+=1;
 };
 const addResidual=(a,b)=>{
   if(b<=a)return;
   const value=recoveryResidualScore(b-a);
   steps.push({kind:"residual",start:a,end:b,recovered:value===0,hours:value===null?0:value,pauseIds:[]});
   if(value!==null)no+=value;
 };
 const scanSequence=(from,to)=>{
   let cursor=to;
   while(cursor-60>=from){addBlock(cursor-60,cursor);cursor-=60}
   addResidual(from,cursor);
 };
 if(primaryMeal){
   /* Pauses and meal are normalised to minutes relative to shift start.
      Keep the recovery scan in the same relative coordinate system. */
   const preFrom=0,preTo=Math.max(0,Math.min(duration,primaryMeal.start-60));
   if(preTo>preFrom)scanSequence(preFrom,preTo);
   const postFrom=Math.min(duration,Math.max(0,primaryMeal.end)),postTo=Math.max(postFrom,duration-60);
   if(postTo>postFrom)scanSequence(postFrom,postTo);
 }else{
   const to=Math.max(0,duration-60);
   if(to>0)scanSequence(0,to);
 }
 return {hours:Math.max(0,no),valid:true,reason:"",duration,meal:primaryMeal,pauses:normalised,steps,recoveredRanges};
}
function recoveryStepLabel(step){
 const a=recoveryMinutesToTime(recoveryTimeToMinutes(recoveryState.start)+step.start);
 const b=recoveryMinutesToTime(recoveryTimeToMinutes(recoveryState.start)+step.end);
 if(step.kind==="block")return a+"–"+b+" · bloque de 60 min";
 return a+"–"+b+" · periodo parcial";
}
function recoveryRenderResult(result){
 const el=document.getElementById("recoveryScheduleResult"),detail=document.getElementById("recoveryScheduleDetail");
 if(!el||!detail)return;
 if(!result.valid){el.textContent="—";detail.innerHTML='<div class="placeholder">'+escK(result.reason)+'</div>';return}
 el.textContent=fmt(result.hours,1)+" h";
 const rows=result.steps.map(step=>{
   const pauseNames=step.pauseIds.map(id=>{const p=(result.pauses||[]).find(x=>x.id===id);return p?"pausa "+(p.label||id):id}).join(", ");
   const state=step.kind==="residual"&&step.hours===0?"Recuperado automáticamente":step.hours===0?"Recuperado":step.hours===.5?"0,5 h sin recuperación":"1 h sin recuperación";
   return "<tr><td>"+recoveryStepLabel(step)+"</td><td>"+(step.kind==="block"?"Sí":"No")+" </td><td>"+(pauseNames||"—")+"</td><td>"+state+"</td></tr>";
 }).join("");
 const meal=result.meal?"Comida válida: "+recoveryMinutesToTime(recoveryTimeToMinutes(recoveryState.start)+result.meal.start)+"–"+recoveryMinutesToTime(recoveryTimeToMinutes(recoveryState.start)+result.meal.end)+" ("+fmt(result.meal.duration,0)+" min).":"No hay comida ≥30 min; cualquier comida corta se trata como pausa.";
 detail.innerHTML='<div class="notice"><strong>'+meal+'</strong> La última hora del turno se considera recuperada por defecto; con comida válida, también se considera recuperada la hora inmediatamente anterior. Las pausas situadas en esos tramos no añaden otra hora de recuperación.</div><div class="result-table-wrap"><table class="compact-table"><thead><tr><th>Periodo</th><th>Bloque 60 min</th><th>Pausa incluida</th><th>Valoración</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function recoverySyncOrganisation(){
 const r=recoveryState.lastResult;
 if(!r?.valid){for(const name of ["numPausas","tiempoPausas","pausaComer"])if(form.elements[name])form.elements[name].value="";return;}
 const pauses=(r.pauses||[]).filter(p=>p.habitual&&p.duration>=recoveryState.minPause&&(p.type!=="meal"||!r.meal||p.id!==r.meal.id));
 const shortMeals=(r.pauses||[]).filter(p=>p.habitual&&p.type==="meal"&&p.duration>=recoveryState.minPause&&(!r.meal||p.id!==r.meal.id));
 const meal=r.meal;
 const set=(name,value)=>{const el=form.elements[name];if(el)el.value=String(value);};
 set("numPausas",pauses.length+shortMeals.length);
 set("tiempoPausas",Math.round(pauses.reduce((s,p)=>s+p.duration,0)+shortMeals.reduce((s,p)=>s+p.duration,0)));
 set("pausaComer",meal?Math.round(meal.duration):0);
}
function recoveryCalculateAndRender(){
 recoveryNormalise();
 const result=calculateRecoverySchedule(recoveryState);
 recoveryState.lastResult=result;
 recoveryRenderResult(result);
 recoverySyncOrganisation();
 return result;
}
function recoveryRenderInputs(){
 recoveryNormalise();
 recoveryState.minPause=8;
 recoveryState.start=form.elements.horaInicio?.value||"";
 recoveryState.end=form.elements.horaFin?.value||"";
 const tbody=document.getElementById("recoveryPausesBody");if(!tbody)return;
 tbody.innerHTML=(recoveryState.pauses||[]).map((p,i)=>'<tr><td>'+(i+1)+'</td><td><select data-recovery-type="'+i+'"><option value="pause" '+(p.type==="pause"?"selected":"")+'>Pausa habitual</option><option value="meal" '+(p.type==="meal"?"selected":"")+'>Comida</option></select></td><td><input type="time" data-recovery-start="'+i+'" value="'+escK(p.start||"")+'"></td><td><input type="time" data-recovery-end="'+i+'" value="'+escK(p.end||"")+'"></td><td><input type="checkbox" data-recovery-habitual="'+i+'" '+(p.habitual!==false?"checked":"")+'></td><td><button type="button" class="toolbar-btn" data-recovery-remove="'+i+'">Eliminar</button></td></tr>').join("")||'<tr><td colspan="6">No hay pausas añadidas.</td></tr>';
 tbody.querySelectorAll("[data-recovery-type]").forEach(x=>x.onchange=()=>{recoveryState.pauses[Number(x.dataset.recoveryType)].type=x.value;dirty=true;recoveryCalculateAndRender();safeCalculate()});
 tbody.querySelectorAll("[data-recovery-start]").forEach(x=>x.onchange=()=>{recoveryState.pauses[Number(x.dataset.recoveryStart)].start=x.value;dirty=true;recoveryCalculateAndRender();safeCalculate()});
 tbody.querySelectorAll("[data-recovery-end]").forEach(x=>x.onchange=()=>{recoveryState.pauses[Number(x.dataset.recoveryEnd)].end=x.value;dirty=true;recoveryCalculateAndRender();safeCalculate()});
 tbody.querySelectorAll("[data-recovery-habitual]").forEach(x=>x.onchange=()=>{recoveryState.pauses[Number(x.dataset.recoveryHabitual)].habitual=x.checked;dirty=true;recoveryCalculateAndRender();safeCalculate()});
 tbody.querySelectorAll("[data-recovery-remove]").forEach(x=>x.onclick=()=>{recoveryState.pauses.splice(Number(x.dataset.recoveryRemove),1);dirty=true;recoveryRenderInputs();recoveryCalculateAndRender();safeCalculate()});
}
function initForceInputMode(){const el=document.getElementById("fuerzaModo");if(!el)return;el.addEventListener("change",()=>{updateForceModeUI();dirty=true;safeCalculate()});updateForceModeUI()}

function initRecoverySchedule(){
 recoveryNormalise();
 const add=document.getElementById("addRecoveryPauseBtn");
 if(add)add.onclick=()=>{recoveryState.pauses.push({id:"pause_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,6),type:"pause",start:"",end:"",habitual:true,label:""});dirty=true;recoveryRenderInputs();recoveryCalculateAndRender();};
 recoveryRenderInputs();
 recoveryCalculateAndRender();
}

const freqYes=[[0,0],[22.5,.5],[27.5,1],[32.5,2],[37.5,3],[42.5,4],[47.5,5],[52.5,6],[57.5,7],[62.5,8],[67.5,9],[72.5,9]];
const freqNo=[[0,0],[22.5,.5],[27.5,1],[32.5,2],[37.5,4],[42.5,5],[47.5,6],[52.5,7],[57.5,8],[62.5,9],[67.5,10],[72.5,10]];
const force34=[[0,0],[.05,.5],[.10,.5],[.18,1],[.26,1.5],[.33,2],[.37,2.5],[.42,3],[.46,3.5],[.50,4],[.54,4.5],[.58,5],[.63,5.5],[.67,6],[.75,6.5],[.83,7],[.92,7.5],[1,8]];
const force57=[[0,0],[.16,2],[.33,4],[.66,6],[1,8],[1.5,9],[2,10],[2.5,11],[3,12],[3.5,13],[4,14],[4.5,15],[5,16],[5.63,17],[6.25,18],[6.88,19],[7.5,20],[8.13,21],[8.75,22],[9.38,23],[10,24]];
const force810=[[0,0],[.16,3],[.33,6],[.66,9],[1,12],[1.33,13],[1.67,14],[2,15],[2.33,16],[2.67,17],[3,18],[3.33,19],[3.67,20],[4,21],[4.33,22],[4.67,23],[5,24],[5.63,25],[6.25,26],[6.88,27],[7.5,28],[8.13,29],[8.75,30],[9.38,31],[10,32]];
function recoveryHours(eff,count,meal){const row=recAuto[Math.round(eff)];if(!row)return null;const valid=Math.max(0,Math.floor(count)+(meal>=30?1:0));return row[Math.min(valid,row.length-1)]}
function recoveryMultiplier(h){if(!Number.isFinite(h))return null;const x=Math.max(0,Math.min(9,h));const keys=Object.keys(recTable).map(Number);let best=keys[0];for(const k of keys){if(Math.abs(k-x)<Math.abs(best-x))best=k}return recTable[best]}
function freq(actionsPerMin,interruptions){
 const x=Number(actionsPerMin);
 if(!Number.isFinite(x)||x<22.5)return 0;
 if(x<27.5)return 0.5;
 if(x<32.5)return 1;
 if(x<37.5)return 2;
 if(x<42.5)return interruptions?3:4;
 if(x<47.5)return interruptions?4:5;
 if(x<52.5)return interruptions?5:6;
 if(x<57.5)return interruptions?6:7;
 if(x<62.5)return interruptions?7:8;
 if(x<67.5)return interruptions?8:9;
 return interruptions?9:10;
}
function forceScore(seconds34,seconds57,seconds810,cycle){if(cycle<=0)return 0;return lookup(force34,seconds34/cycle)+lookup(force57,seconds57/cycle)+lookup(force810,seconds810/cycle)}
function forceInputSeconds(name,cycle){const value=n(name);if(cycle<=0)return 0;const mode=document.getElementById("fuerzaModo")?.value||"segundos";return mode==="porcentaje"?cycle*value/100:value}
function updateForceModeUI(){const mode=document.getElementById("fuerzaModo")?.value||"segundos";const unidad=mode==="porcentaje"?"% del tiempo de ciclo":"segundos/ciclo";document.querySelectorAll(".fuerza-unidad").forEach(el=>{el.textContent=unidad;el.style.display="inline";});document.querySelectorAll('input[name^="dxFuerza"],input[name^="ixFuerza"]').forEach(el=>{el.step="0.1";el.max=mode==="porcentaje"?"100":"";el.placeholder=mode==="porcentaje"?"%":"s";el.title=unidad;});}
function stereo(prefix){return (form.elements[prefix+"StereoAlmost"]?.checked||form.elements[prefix+"StereoCycle8"]?.checked)?3:(form.elements[prefix+"StereoHalf"]?.checked||form.elements[prefix+"StereoCycle815"]?.checked)?1.5:0}
function classification(x){if(!Number.isFinite(x))return "—";if(x<=7.5)return "Riesgo aceptable";if(x<=11)return "Riesgo muy leve";if(x<=16)return "Riesgo leve";if(x<=22.5)return "Riesgo medio";return "Riesgo alto"}
function classificationClass(x){if(!Number.isFinite(x))return "";if(x<=7.5)return "green";if(x<=11)return "yellow";if(x<=16)return "light-red";if(x<=22.5)return "red";return "purple"}
function setRiskBlock(id,value){
 const el=document.getElementById(id);if(!el)return;
 const cls=classificationClass(value);
 const block=el.parentElement;
 if(block){
   block.classList.remove("risk-fill-block","green","yellow","light-red","red","purple");
   if(cls)block.classList.add("risk-fill-block",cls);
 }
}
// CENEA-ERGOepm, Checklist OCRA v16, K99:K100: intervalo estimado de TME.
function tmeProbability(index){
 if(!Number.isFinite(index))return "—";
 const percent=coefficient=>{const x=coefficient*index*10;return fmt(Math.round(x+Number.EPSILON*Math.max(1,Math.abs(x)))/10,1)+"%"};
 return "["+percent(0.629)+" - "+percent(0.856)+"]";
}
const riskResultValues=new Map();
function reportRiskClass(id){return classificationClass(riskResultValues.get(id));}
function setClassificationOutput(id,value){
 riskResultValues.set(id,value);
 const el=document.getElementById(id);if(!el)return;
 el.textContent=classification(value);
 el.className="classification-output";
 setRiskBlock(id,value);
}

let kinoveaState={jsonFiles:[],dataSets:[],data:null,mapping:{},range:{mode:"all",start:0,end:0,cycles:1},
 postureManual:{
   duration:0,
   modes:{shoulder:"segundos",elbow:"segundos",wrist:"segundos"},
   shoulder:{right:{source:"manual",flex:null,ext:0},left:{source:"manual",flex:null,ext:0}},
   elbow:{right:{source:"manual",flex:null,ext:0},left:{source:"manual",flex:null,ext:0}},
   wrist:{right:{source:"manual",flex:null,ext:0},left:{source:"manual",flex:null,ext:0}}
 }};
const KPOINTS=[
 ["right_hip","Cadera derecha"],["left_hip","Cadera izquierda"],
 ["right_shoulder","Hombro derecho"],["left_shoulder","Hombro izquierdo"],
 ["right_elbow","Codo derecho"],["left_elbow","Codo izquierdo"],
 ["right_wrist","Muñeca derecha"],["left_wrist","Muñeca izquierda"],
 ["right_index","Índice derecho"],["left_index","Índice izquierdo"]
];
const kNum=(v,d=0)=>{const n=Number(v);return Number.isFinite(n)?n:d};
function kAvailableMarkers(){const out={};for(const ds of kinoveaState.dataSets||[]){for(const [key,marker] of Object.entries(ds.mapping||{})){if(marker)out[key]=marker}}return out}
function kMarkerLabel(key){const item=KPOINTS.find(x=>x[0]===key);return item?item[1]:key}
function kRequired(kind,side){
 if(kind==="shoulder")return side==="left"?["left_hip","left_shoulder","left_elbow"]:["right_hip","right_shoulder","right_elbow"];
 if(kind==="elbow")return side==="left"?["left_shoulder","left_elbow","left_wrist"]:["right_shoulder","right_elbow","right_wrist"];
 return side==="left"?["left_elbow","left_wrist","left_index"]:["right_elbow","right_wrist","right_index"];
}
function kNormaliseDataSet(ds){
 if(!ds)return ds;
 ds.task=String(ds.task||"");
 ds.captureSide=["right","left","front"].includes(ds.captureSide)?ds.captureSide:"";
 ds.range={mode:"all",start:0,end:ds.data?.duration||0,cycles:1,...(ds.range||{})};
 ds.range.start=Math.max(0,kNum(ds.range.start,0));
 ds.range.end=Math.max(ds.range.start,kNum(ds.range.end,ds.data?.duration||0));
 ds.range.cycles=Math.max(1,Math.floor(kNum(ds.range.cycles,1)));
 ds.mapping=ds.mapping||{};
 return ds;
}
function kCaptureSideLabel(ds){return ds?.captureSide==="right"?"Hacia la derecha":ds?.captureSide==="left"?"Hacia la izquierda":ds?.captureSide==="front"?"De frente o de espaldas":"Sin indicar"}
function kCaptureSideIssue(side){
 if(ensureManualPosture().shoulder[side].source!=="kinovea")return [];
 const missing=kKinoveaCandidates("shoulder",side).filter(ds=>kDataSetExposure(ds,"shoulder",side).pendingCaptureSide);
 return missing.length?["Hombro: indique hacia dónde mira la persona en Asignación de marcadores ("+missing.map(ds=>ds.fileName||"JSON").join(", ")+")."]:[];
}
function kDataSetRange(ds){
 kNormaliseDataSet(ds);
 const d=Math.max(0,ds?.data?.duration||0),r=ds.range||{};
 let start=0,end=d;
 if(r.mode==="interval"){start=Math.max(0,Math.min(d,kNum(r.start,0)));end=Math.max(start,Math.min(d,kNum(r.end,d)));}
 return {start,end,duration:Math.max(0,end-start),cycles:Math.max(1,Math.floor(kNum(r.cycles,1))),mode:r.mode||"all"};
}
function kDataSetMissingMarkers(ds,kind,side){
 const mapping=ds?.mapping||{},markers=new Set(ds?.data?.markers||[]);
 return kRequired(kind,side).filter(key=>!mapping[key]||!markers.has(mapping[key]));
}
function kDataSetHasUsableSamples(ds,kind,side,range){
 const keys=kRequired(kind,side),frames=ds?.data?.frames||[];
 const valid=f=>{
   const [a,b,c]=keys.map(key=>kDataSetPoint(ds,f,key));
   if(!a||!b||!c)return false;
   return Number.isFinite(kAngle(a,b,c));
 };
 for(let i=0;i<frames.length-1;i++){
   const a=frames[i],b=frames[i+1];
   if(Math.min(b.time,range.end)>Math.max(a.time,range.start)&&valid(a)&&valid(b))return true;
 }
 return false;
}
function kDataSetIssue(ds,kind,side){
 const missing=kDataSetMissingMarkers(ds,kind,side);
 if(missing.length)return {state:"missing",missing};
 const range=kDataSetRange(ds);
 if(range.duration<=0)return {state:"range",missing:[]};
 if(!kDataSetHasUsableSamples(ds,kind,side,range))return {state:"tracking",missing:[]};
 return {state:"ready",missing:[]};
}
function kKinoveaCandidates(kind,side){
 return (kinoveaState.dataSets||[]).map(kNormaliseDataSet).filter(ds=>kDataSetIssue(ds,kind,side).state==="ready");
}
function kKinoveaAvailability(kind,side){
 const sets=kinoveaState.dataSets||[];
 if(!sets.length)return {state:"none",issues:[]};
 const issues=sets.map(ds=>({ds,...kDataSetIssue(ds,kind,side)}));
 if(issues.some(issue=>issue.state==="ready"))return {state:"ready",issues};
 return {state:"partial",issues};
}
function kMissingMessage(kind){
 const parts=[];
 ["right","left"].forEach(side=>{
   const availability=kKinoveaAvailability(kind,side);
   if(availability.state!=="partial")return;
   const details=availability.issues.map(({ds,state,missing})=>{
     const file=ds.fileName||"JSON";
     if(state==="missing"){
       const assigned=new Set(Object.values(ds.mapping||{}).filter(Boolean));
       const unassigned=(ds.data?.markers||[]).filter(marker=>!assigned.has(marker)).length;
       return file+": faltan o no están asignados "+missing.map(kMarkerLabel).join(", ")+
         (unassigned?" ("+unassigned+" marcador(es) sin asignar; revise la correspondencia anatómica)":" (todos los marcadores disponibles están asignados; revise o complete el seguimiento)");
     }
     if(state==="range")return file+": periodo de análisis sin duración válida";
     return file+": los marcadores están asignados, pero no hay dos fotogramas consecutivos con coordenadas articulares válidas en el periodo";
   });
   parts.push((side==="right"?"Derecha":"Izquierda")+": "+details.join("; "));
 });
 return parts.length
  ?"No se puede estudiar la postura de "+(kind==="shoulder"?"hombro":kind==="elbow"?"codo":"muñeca")+" con Kinovea en los siguientes lados: "+parts.join(" · ")+". Los tres puntos requeridos deben estar en un mismo JSON."
  :"";
}
// Kinovea 2024.1.1 exporta una lista de series con name. Las versiones
// anteriores del importador también admitían objetos indexados por nombre.
function kSeriesEntries(ts){
 if(!ts||typeof ts!=="object")return [];
 const used=new Set();
 return Object.entries(ts).map(([key,series])=>{
   const base=(Array.isArray(ts)?String(series?.name||"").trim():key)||"Marcador "+(Number(key)+1);
   let name=base,suffix=2;
   while(used.has(name))name=base+" ("+(suffix++)+")";
   used.add(name);
   return {key,name,series};
 });
}
function kCoordinate(value){
 return (typeof value==="number"||(typeof value==="string"&&value.trim()!==""))&&Number.isFinite(Number(value));
}
function parseKinovea(raw){
 const entries=kSeriesEntries(raw?.data?.timeseries||raw?.timeseries);
 if(!entries.length)throw Error("El JSON no contiene data.timeseries de Kinovea.");
 const timeSet=new Set(),firstTime=entries.find(e=>Array.isArray(e.series?.time)&&e.series.time.length)?.series.time||[];
 const tracks=entries.map(({name,series:s})=>{
   const samples=new Map(),times=Array.isArray(s?.time)?s.time:firstTime;
   times.forEach((t,i)=>{
     if(!kCoordinate(t))return;
     const time=Number(t);timeSet.add(time);
     const d=s?.data?.["0"]?.[i],x=Array.isArray(d)?d[0]:s?.x?.[i],y=Array.isArray(d)?d[1]:s?.y?.[i];
     if(kCoordinate(x)&&kCoordinate(y))samples.set(time,{x:Number(x),y:Number(y)});
   });
   return {name,samples};
 });
 const frames=[...timeSet].sort((a,b)=>a-b).map((time,index)=>{
   const landmarks=Object.fromEntries(tracks.filter(track=>track.samples.has(time)).map(track=>[track.name,track.samples.get(time)]));
   return {index,time,landmarks};
 });
 if(!frames.length)throw Error("El JSON de Kinovea no contiene tiempos válidos.");
 const duration=Math.max(0,frames[frames.length-1].time);
 return {
   producer:raw?.metadata?.producer||raw?.metadata?.Producer||"Kinovea",
   fps:kNum(raw?.metadata?.fps||raw?.metadata?.frameRate||raw?.metadata?.captureFramerate,0),
   imageSize:raw?.metadata?.imageSize||null,
   markers:entries.map(e=>e.name),frameCount:frames.length,duration,frames
 };
}
// Repara los estudios guardados con los identificadores numéricos antiguos,
// utilizando su JSON original y sin inferir ninguna asignación anatómica.
function kRestoreDataSet(ds){
 const raw=ds?.rawJson,ts=raw?.data?.timeseries||raw?.timeseries;
 if(Array.isArray(ts)&&ds.data?.markers?.length===ts.length&&ds.data.markers.every((marker,i)=>marker===String(i))){
   const entries=kSeriesEntries(ts),names=new Map(entries.map(e=>[e.key,e.name]));
   const data=parseKinovea(raw);
   ds={...ds,data,mapping:Object.fromEntries(Object.entries(ds.mapping||{}).map(([key,marker])=>[key,names.get(marker)||marker]))};
 }
 return kNormaliseDataSet(ds);
}
function escK(v){return String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[m]))}
function kPoint(frame,key){for(const ds of kinoveaState.dataSets||[]){const marker=ds.mapping?.[key];if(marker&&ds.data?.frames?.[frame.index]?.landmarks?.[marker])return ds.data.frames[frame.index].landmarks[marker]}const marker=kinoveaState.mapping?.[key];return marker?frame.landmarks[marker]:null}
function kDataSetPoint(ds,frame,key){const marker=ds?.mapping?.[key];return marker?frame?.landmarks?.[marker]||null:null}
function kAngle(a,b,c){
 if(!a||!b||!c)return NaN;
 const u={x:a.x-b.x,y:a.y-b.y},v={x:c.x-b.x,y:c.y-b.y};
 const nu=Math.hypot(u.x,u.y),nv=Math.hypot(v.x,v.y);if(!nu||!nv)return NaN;
 return Math.acos(Math.max(-1,Math.min(1,(u.x*v.x+u.y*v.y)/(nu*nv))))*180/Math.PI;
}
function kSigned(a,b,c,direction){
 if(!a||!b||!c)return NaN;
 const u={x:a.x-b.x,y:a.y-b.y},v={x:c.x-b.x,y:c.y-b.y};
 const nu=Math.hypot(u.x,u.y),nv=Math.hypot(v.x,v.y);if(!nu||!nv)return NaN;
 const raw=Math.atan2(u.x*v.y-u.y*v.x,u.x*v.x+u.y*v.y)*180/Math.PI;
 return direction==="right"?raw:direction==="left"?-raw:NaN;
}
function kRotation(elbow,wrist,index){
 if(!elbow||!wrist||!index)return NaN;
 const a={x:wrist.x-elbow.x,y:wrist.y-elbow.y},b={x:index.x-wrist.x,y:index.y-wrist.y};
 return Math.atan2(a.x*b.y-a.y*b.x,a.x*b.x+a.y*b.y)*180/Math.PI;
}
function kRange(){
 const ds=(kinoveaState.dataSets||[])[0];
 return ds?kDataSetRange(ds):null;
}
function kRangeLabel(){
 const count=(kinoveaState.dataSets||[]).length;
 return count?count+" vídeo"+(count===1?"":"s")+" cargado"+(count===1?"":"s")+" · cada muestra utiliza su propio periodo y ciclos.":"Cargue el JSON de Kinovea.";
}
function kSetStatus(msg){status.textContent=msg}
function kDataSetRangeLabel(ds){
 const r=kDataSetRange(ds);
 if(r.mode==="interval")return fmt(r.start,2)+"–"+fmt(r.end,2)+" s · "+fmt(r.duration,2)+" s";
 if(r.mode==="cycles")return "Todo · "+r.cycles+" ciclos · "+fmt(r.duration/r.cycles,2)+" s/ciclo";
 return "Todo el vídeo · "+fmt(r.duration,2)+" s";
}
function renderKinoveaSelectedTable(){
 const t=document.getElementById("kinoveaDataTable");if(!t)return;
 const sets=(kinoveaState.dataSets||[]).map(kNormaliseDataSet);
 const rows=sets.map((ds,di)=>{
  const selected=KPOINTS.map(([key,label])=>({label,marker:ds.mapping?.[key]})).filter(x=>x.marker).map(x=>x.label+": "+x.marker);
  return '<tr><td>JSON '+(di+1)+'</td><td>'+escK(ds.fileName)+'</td><td>'+escK(ds.task||"—")+'</td><td>'+escK(kDataSetRangeLabel(ds))+'</td><td>'+escK(kCaptureSideLabel(ds))+'</td><td>'+(selected.length?selected.map(escK).join("<br>"):"Ninguno")+'</td></tr>';
 }).join("");
 t.innerHTML='<div class="result-table-wrap"><table class="compact-table"><thead><tr><th>Archivo</th><th>JSON</th><th>Tarea / fase</th><th>Periodo propio</th><th>Lado de grabación</th><th>Marcadores seleccionados</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function renderKinovea(){
 renderKinoveaFileList();
 const t=document.getElementById("kinoveaDataTable"),m=document.getElementById("kinoveaMapping");
 if(!(kinoveaState.dataSets||[]).length){
  t.innerHTML='<div class="placeholder">Todavía no hay datos importados.</div>';
  m.innerHTML='<strong>Asignación de marcadores</strong><div class="placeholder">Cargue el JSON de Kinovea.</div>';
  return;
 }
 kinoveaState.dataSets.forEach(kNormaliseDataSet);
 m.innerHTML=kinoveaState.dataSets.map((ds,di)=>{
  const range=kDataSetRange(ds),interval=ds.range.mode==="interval",cycles=ds.range.mode==="cycles";
  const jointOptions=KPOINTS.map(([key,label])=>'<option value="'+escK(key)+'">'+escK(label)+'</option>').join("");
  const markerRows=(ds.data.markers||[]).map(marker=>{
    const selected=Object.entries(ds.mapping||{}).find(([,value])=>value===marker)?.[0]||"";
    return '<div class="marker-row"><label>'+escK(marker)+'</label><select data-kset="'+di+'" data-kmarker="'+escK(marker)+'"><option value="">-- no asignar --</option>'+jointOptions+'</select></div>';
  }).join("");
  return '<div class="calculation-box kinovea-json-card"><div class="kinovea-json-heading"><span>JSON '+(di+1)+'</span><strong>'+escK(ds.fileName)+'</strong></div>'+
   '<p>Cada archivo se analiza de forma independiente. Indique, si procede, la tarea/fase observada.</p>'+
   '<div class="form-grid">'+

    '<label>Tarea / fase<input type="text" data-ktask="'+di+'" value="'+escK(ds.task||"")+'" placeholder="Opcional"></label>'+
    (["right","left"].includes(ds.captureSide)||["right","left"].some(side=>kDataSetIssue(ds,"shoulder",side).state==="ready"&&kDataSetExposure({...ds,captureSide:""},"shoulder",side).pendingCaptureSide)?'<fieldset class="manual-posture-box"><legend>¿Hacia dónde mira la persona en el vídeo?</legend><label class="check-row"><input type="radio" name="kCaptureSide_'+di+'" data-kcapture-side="'+di+'" value="right" '+(ds.captureSide==="right"?"checked":"")+'><svg viewBox="0 0 96 124" width="80" height="104" aria-hidden="true"><path transform="translate(0 0)" d="M41,3 L36,5 L35,7 L35,12 L37,15 L37,18 L36,21 L33,24 L33,27 L32,28 L33,39 L34,45 L35,46 L34,51 L32,54 L32,61 L34,64 L35,76 L36,84 L34,89 L34,99 L36,106 L35,119 L52,119 L48,117 L43,114 L41,111 L42,89 L44,80 L46,73 L47,49 L49,48 L55,54 L56,57 L58,56 L59,57 L62,56 L63,53 L59,49 L52,46 L47,41 L48,33 L43,24 L43,22 L45,19 L48,18 L49,16 L49,12 L48,11 L48,7 L47,5 Z" fill="#9baab8" stroke="#526577" stroke-width="0.8"/></svg>Hacia la derecha</label><label class="check-row"><input type="radio" name="kCaptureSide_'+di+'" data-kcapture-side="'+di+'" value="left" '+(ds.captureSide==="left"?"checked":"")+'><svg viewBox="0 0 96 124" width="80" height="104" aria-hidden="true"><path transform="translate(96 0) scale(-1 1)" d="M41,3 L36,5 L35,7 L35,12 L37,15 L37,18 L36,21 L33,24 L33,27 L32,28 L33,39 L34,45 L35,46 L34,51 L32,54 L32,61 L34,64 L35,76 L36,84 L34,89 L34,99 L36,106 L35,119 L52,119 L48,117 L43,114 L41,111 L42,89 L44,80 L46,73 L47,49 L49,48 L55,54 L56,57 L58,56 L59,57 L62,56 L63,53 L59,49 L52,46 L47,41 L48,33 L43,24 L43,22 L45,19 L48,18 L49,16 L49,12 L48,11 L48,7 L47,5 Z" fill="#9baab8" stroke="#526577" stroke-width="0.8"/></svg>Hacia la izquierda</label><label class="check-row"><input type="radio" name="kCaptureSide_'+di+'" data-kcapture-side="'+di+'" value="front" '+(ds.captureSide==="front"?"checked":"")+'><svg viewBox="0 0 96 124" width="80" height="104" aria-hidden="true"><path transform="translate(0 0)" d="M47,3 L44,4 L42,10 L42,14 L44,18 L41,21 L36,22 L30,26 L25,34 L19,39 L12,48 L9,54 L9,57 L13,54 L15,50 L17,51 L17,48 L23,44 L34,33 L38,39 L39,46 L38,54 L35,63 L34,68 L35,82 L32,91 L32,116 L31,119 L37,119 L36,108 L39,101 L40,88 L44,74 L47,65 L49,66 L49,70 L55,88 L55,97 L59,108 L59,116 L58,119 L64,119 L63,91 L60,82 L61,68 L60,63 L57,54 L56,46 L57,39 L61,33 L72,44 L78,48 L78,51 L80,50 L82,54 L85,57 L86,54 L83,48 L76,39 L70,34 L65,26 L59,22 L54,21 L51,18 L53,14 L52,6 L51,4 Z" fill="#9baab8" stroke="#526577" stroke-width="0.8"/></svg>De frente o de espaldas</label>'+(ds.captureSide==="front"?'<div class="notice">Si no se puede distinguir flexión y extensión, utilice entrada manual u otra muestra.</div>':"")+'</fieldset>':"")+
    '<details class="help-panel"><summary>Ayuda: lado de grabación</summary><div class="help-content"><p>Seleccione el <strong>lado de la persona desde el que se ha grabado el vídeo</strong>, no el brazo que desea evaluar ni el lado de la pantalla en el que aparece el brazo.</p><p><strong>Derecho:</strong> cámara situada junto al costado derecho de la persona. En una vista lateral normal, sin efecto espejo, la persona mira hacia la derecha de la imagen.</p><p><strong>Izquierdo:</strong> cámara situada junto al costado izquierdo de la persona. En una vista lateral normal, sin efecto espejo, la persona mira hacia la izquierda de la imagen.</p><p>El programa aplica esta orientación a todos los hombros asignados en este JSON para distinguir la flexión (hacia delante) de la extensión (hacia atrás). Los marcadores anatómicos siguen indicando la extremidad evaluada.</p><p>Utilice una grabación lateral, sin invertir la imagen ni modificar el sentido de los ejes de Kinovea, y mantenga la orientación durante el periodo analizado. Si la persona cambia de orientación, utilice muestras independientes; si la vista no permite distinguir los movimientos, evalúe el hombro manualmente.</p></div></details></fieldset>'+
    '<label>Periodo de análisis<select data-krange-mode="'+di+'"><option value="all" '+(ds.range.mode==="all"?"selected":"")+'>Todo el vídeo</option><option value="interval" '+(interval?"selected":"")+'>Desde un tiempo hasta otro</option><option value="cycles" '+(cycles?"selected":"")+'>Número de ciclos visibles</option></select></label>'+
    (interval?'<label>Tiempo inicial (s)<input type="number" min="0" step="0.01" data-krange-start="'+di+'" value="'+range.start+'"></label><label>Tiempo final (s)<input type="number" min="0" step="0.01" data-krange-end="'+di+'" value="'+range.end+'"></label>':"")+
    (cycles?'<label>Número de ciclos visibles<input type="number" min="1" step="1" data-krange-cycles="'+di+'" value="'+range.cycles+'"></label>':"")+
   '</div><div class="notice">'+escK(kDataSetRangeLabel(ds))+'</div>'+
   '<p>Asigne a cada marcador Kinovea el punto anatómico que representa.</p><div class="marker-assignment-list">'+markerRows+'</div></div>';
 }).join("");
 m.querySelectorAll("[data-kmarker]").forEach(sel=>{
  const di=Number(sel.dataset.kset),ds=kinoveaState.dataSets[di],marker=sel.dataset.kmarker;
  sel.value=Object.entries(ds.mapping||{}).find(([,value])=>value===marker)?.[0]||"";
  sel.onchange=()=>{
   const joint=sel.value;
   Object.keys(ds.mapping||{}).forEach(key=>{if(ds.mapping[key]===marker)ds.mapping[key]=""});
   if(joint)ds.mapping[joint]=marker;
   dirty=true;ensurePostureSourcesAvailable();renderKinoveaSelectedTable();kRenderAnalyses();safeCalculate();
   m.querySelectorAll('[data-kset="'+di+'"][data-kmarker]').forEach(other=>{
     const mk=other.dataset.kmarker;
     other.value=Object.entries(ds.mapping||{}).find(([,value])=>value===mk)?.[0]||"";
   });
  };
 });
 ocraPrepareHelp(m);
 m.querySelectorAll("[data-kcapture-side]").forEach(el=>el.onchange=()=>{
  if(!el.checked)return;
  const ds=kinoveaState.dataSets[Number(el.dataset.kcaptureSide)];
  ds.captureSide=["right","left","front"].includes(el.value)?el.value:"";
  dirty=true;renderKinovea();safeCalculate();
 });
 m.querySelectorAll("[data-ktask]").forEach(el=>el.onchange=()=>{kinoveaState.dataSets[Number(el.dataset.ktask)].task=el.value.trim();dirty=true;renderKinoveaSelectedTable();renderKinoveaFileList()});
 m.querySelectorAll("[data-krange-mode]").forEach(el=>el.onchange=()=>{const ds=kinoveaState.dataSets[Number(el.dataset.krangeMode)];ds.range.mode=el.value;dirty=true;renderKinovea();safeCalculate()});
 m.querySelectorAll("[data-krange-start]").forEach(el=>el.onchange=()=>{const ds=kinoveaState.dataSets[Number(el.dataset.krangeStart)];ds.range.start=kNum(el.value,0);dirty=true;renderKinovea();safeCalculate()});
 m.querySelectorAll("[data-krange-end]").forEach(el=>el.onchange=()=>{const ds=kinoveaState.dataSets[Number(el.dataset.krangeEnd)];ds.range.end=kNum(el.value,ds.data?.duration||0);dirty=true;renderKinovea();safeCalculate()});
 m.querySelectorAll("[data-krange-cycles]").forEach(el=>el.onchange=()=>{const ds=kinoveaState.dataSets[Number(el.dataset.krangeCycles)];ds.range.cycles=Math.max(1,Math.floor(kNum(el.value,1)));dirty=true;renderKinoveaSelectedTable();kRenderAnalyses();safeCalculate()});
 renderKinoveaSelectedTable();kRenderAnalyses();renderKRange();
}
function renderKRange(){
 const summary=document.getElementById("kinoveaRangeSummary");if(summary)summary.textContent=kRangeLabel();
}
function bindKinovea(){renderKRange();}
function ensureManualPosture(){
 const p=kinoveaState.postureManual||{};
 p.duration=kNum(p.duration,0);
 p.modes={shoulder:p.modes?.shoulder==="porcentaje"?"porcentaje":"segundos",elbow:p.modes?.elbow==="porcentaje"?"porcentaje":"segundos",wrist:p.modes?.wrist==="porcentaje"?"porcentaje":"segundos"};
 ["shoulder","elbow","wrist"].forEach(kind=>{
   p[kind]=p[kind]||{};
   ["right","left"].forEach(side=>{
     const previous=p[kind][side];
     if(!previous || !previous.source){
       const hasKinovea=kSideHasKinovea(kind,side);
       p[kind][side]={source:hasKinovea?"kinovea":"manual",kinoveaFileId:hasKinovea?kKinoveaFileId(kind,side):null,flex:null,ext:0,...(previous||{})};
     }else{
       p[kind][side]={source:previous.source==="kinovea"?"kinovea":"manual",kinoveaFileId:previous.source==="kinovea"?(previous.kinoveaFileId||kKinoveaFileId(kind,side)):null,flex:null,ext:0,...previous};
     }
     p[kind][side].flex=p[kind][side].flex==null||p[kind][side].flex===""?null:kNum(p[kind][side].flex,0);
     p[kind][side].ext=kNum(p[kind][side].ext,0);
   });
 });
 kinoveaState.postureManual=p;
 return p;
}
function postureStudyMode(){
 return form.elements.postureStudyMode?.value==="kinovea"?"kinovea":"manual";
}
function syncPostureSources(){
 const mode=postureStudyMode(),p=ensureManualPosture();
 ["shoulder","elbow","wrist"].forEach(kind=>{
   ["right","left"].forEach(side=>{
     const row=p[kind][side],canK=kSideHasKinovea(kind,side);
     if(mode==="manual"){
       row.source="manual";
       row.kinoveaFileId=null;
     }else if(canK){
       row.source="kinovea";
       row.kinoveaFileId=kKinoveaFileId(kind,side);
     }else{
       row.source="manual";
       row.kinoveaFileId=null;
     }
   });
 });
 return p;
}
function ensurePostureSourcesAvailable(){
 const p=ensureManualPosture();
 ["shoulder","elbow","wrist"].forEach(kind=>{
   ["right","left"].forEach(side=>{
     const row=p[kind][side];
     if(row.source==="kinovea"&&!kSideHasKinovea(kind,side)){
       row.source="manual";
       row.kinoveaFileId=null;
     }
   });
 });
 return p;
}
function initPostureStudyMode(){
 const el=form.elements.postureStudyMode;
 if(!el)return;
 el.addEventListener("change",()=>{
   syncPostureSources();
   dirty=true;
   kRenderAnalyses();
   safeCalculate();
 });
 if(el.value!=="manual"&&el.value!=="kinovea")el.value="manual";
 syncPostureSources();
}
function kKinoveaFileId(kind,side){return kKinoveaCandidates(kind,side)[0]?.id||null}
function kSideHasKinovea(kind,side){return kKinoveaCandidates(kind,side).length>0}
function kSourceLabel(source){return source==="kinovea"?"KINOVEA":"MANUAL"}
const postureFingerTable=[[0,0],[5,0],[10,.25],[15,.5],[20,.75],[25,1],[31,1.25],[37,1.4],[44,1.5],[50,1.5],[54,1.5],[57,2],[61,2.25],[65,2.5],[69,2.75],[72,3.15],[76,3.75],[80,3.95],[100,4]];
const postureHandTable=[[0,0],[5,0],[10,.5],[15,1],[20,1.5],[25,2],[36,2.5],[41,2.8],[46,3.5],[50,3.5],[51,3.5],[56,4],[61,4.5],[66,5],[71,5.5],[76,6.3],[81,7.5],[86,7.9],[91,8],[100,8]];
const postureWristTable=[[0,0],[5,0],[10,.5],[15,1],[20,1.5],[25,2],[36,2.5],[41,2.8],[46,3.5],[50,3.5],[51,3.5],[56,4],[61,4.5],[66,5],[71,5.5],[76,6.3],[81,7.5],[86,7.9],[91,8],[100,8]];
const postureElbowTable=[[0,0],[5,0],[10,.5],[15,1],[20,1.5],[25,2],[36,2.5],[41,2.8],[46,3.5],[50,3.5],[51,3.5],[56,4],[61,4.5],[66,5],[71,5.5],[76,6.3],[81,7.5],[86,7.9],[91,8],[100,8]];
const postureShoulderTable=[[0,0],[2.5,.5],[5,1],[7.5,1.5],[10,2],[12,2.5],[14,3],[16,3.5],[18,4],[20,4.5],[22,5],[24,5.5],[25,6],[28,6.5],[31,7],[34,7.5],[37,8],[40,9],[43,10],[46,11],[50,12],[54,13],[58,14],[62,15],[66,16],[70,17],[74,18],[78,19],[82,20],[86,21],[90,22],[94,23],[100,24]];
function postureScore(table,pct){return lookup(table,Math.max(0,Math.min(100,pct)))}
// El periodo manual coincide con el utilizado para frecuencia y fuerza (CENEA: R44).
function studyNetMinutes(){return Math.max(0,shiftBaseMinutes()-n("tiempoPausas")-n("pausaComer")-n("noRepetitivo"))}
function studyCycleSeconds(tntr=studyNetMinutes()){
 const cycles=n("ciclosEfectivos"),observed=n("cicloObservado");
 return cycles>0?Math.max(0,60*tntr/cycles):Math.max(0,observed);
}
function kManualDuration(){return studyCycleSeconds()}
function manualExposurePct(value,duration,mode){
 const v=Math.max(0,kNum(value,0));
 return mode==="porcentaje"?v:duration>0?100*v/duration:v>0?NaN:0;
}
function manualReferenceText(){
 const duration=kManualDuration();
 return duration>0?"Tiempo de referencia: "+fmt(duration,2)+" s · "+(n("ciclosEfectivos")>0?"ciclo calculado":"ciclo o periodo observado")+".":"Tiempo de referencia sin definir. Indique el ciclo o periodo observado en «Tiempos de exposición y ciclos» para introducir segundos.";
}
function manualReferenceHelp(){
 return '<details class="help-panel"><summary>Ayuda: tiempo de referencia para la entrada manual</summary><div class="help-content"><p>Introduzca los segundos acumulados de exposición dentro del <strong>ciclo o periodo de observación</strong>, no los segundos de toda la jornada. Se utiliza el ciclo calculado si se han indicado ciclos efectivos; en caso contrario, el tiempo de ciclo observado de «Tiempos de exposición y ciclos».</p><p><strong>Cálculo:</strong> porcentaje de exposición = segundos en la postura o agarre / segundos del periodo de referencia × 100.</p><p><strong>Ejemplo:</strong> 30 segundos de postura forzada en una observación de 60 segundos equivalen al 50 %. Puede introducir 30 segundos o seleccionar porcentaje e introducir 50.</p><p>El periodo manual es independiente de los vídeos Kinovea, que conservan sus propios periodos de análisis. El tiempo neto de trabajo repetitivo se utiliza para ponderar el índice por duración; en la simulación se utiliza igualmente el ciclo o periodo simulado.</p><p>Si carga un estudio anterior en el que introdujo segundos de toda la jornada, revise esos tiempos o conviértalos a porcentajes antes de utilizar el resultado.</p></div></details>';
}
function manualReferenceMarkup(){
 return '<div class="ocra-manual-reference"><div data-ocra-manual-reference aria-live="polite">'+escK(manualReferenceText())+'</div>'+manualReferenceHelp()+'</div>';
}
function manualExposureIssue(side){
 const p=ensureManualPosture(),duration=kManualDuration(),prefix=side==="right"?"dx":"ix",issues=[];
 const check=(value,mode,label)=>{
   const v=Math.max(0,kNum(value,0));
   if(mode!=="porcentaje"&&v>0&&duration<=0)issues.push(label+": falta un tiempo de referencia válido.");
   else if(v>(mode==="porcentaje"?100:duration)+1e-8)issues.push(label+": supera el tiempo de referencia o el 100 %.");
 };
 ["shoulder","elbow","wrist"].forEach(kind=>{
   if(p[kind][side].source==="manual")check(p[kind][side].flex,p.modes[kind],{shoulder:"Hombro",elbow:"Codo",wrist:"Muñeca"}[kind]);
 });
 const handMode=document.getElementById("manoModo")?.value||"segundos";
 const total=["ManoTiempo","ManoDedoTiempo"].reduce((sum,key)=>sum+Math.max(0,n(prefix+key)),0);
 check(total,handMode,"Mano-dedo (suma de tiempos)");
 return issues;
}
let lastManualReference=NaN;
function refreshManualReference(){
 const duration=kManualDuration(),changed=duration!==lastManualReference;
 lastManualReference=duration;
 document.querySelectorAll("[data-ocra-manual-reference]").forEach(el=>el.textContent=manualReferenceText());
 if(changed){
   updatePostureModeUI();
   ["shoulder","elbow","wrist"].forEach(kind=>{
    const host=document.getElementById(kind+"Result");
    if(host)host.innerHTML=kAnalysisRows(kind);
    ["right","left"].forEach(side=>{
     const el=document.getElementById("postureSideScore_"+kind+"_"+side);
     if(el)el.textContent=ensureManualPosture()[kind][side].source==="manual"&&ensureManualPosture()[kind][side].flex==null?"—":fmt(kPostureSideScore(kind,side),2);
    });
   });
 }
}
function kDataSetExposure(ds,kind,side){
 const r=kDataSetRange(ds),frames=ds?.data?.frames||[];let total=0,base=null,maxPositive=0,minNegative=0,maxAbs=0;
 if(r.duration<=0)return {ds,seconds:0,pct:0,duration:0,angle:0};
 if(kind==="shoulder"&& !["right","left"].includes(ds.captureSide)){
 const a=kDataSetExposure({...ds,captureSide:"right"},kind,side),b=kDataSetExposure({...ds,captureSide:"left"},kind,side);
 if(Math.abs(a.seconds-b.seconds)<=1e-8)return {...a,ds,angle:a.angle===b.angle?a.angle:NaN};
 return {ds,seconds:NaN,pct:NaN,duration:r.duration,angle:NaN,pendingCaptureSide:true};
 }
 for(let i=0;i<frames.length-1;i++){
  const x=frames[i],y=frames[i+1],dt=Math.max(0,Math.min(y.time,r.end)-Math.max(x.time,r.start));if(dt<=0)continue;
  let va,vb;
  if(kind==="shoulder"){
   va=kSigned(kDataSetPoint(ds,x,side+"_hip"),kDataSetPoint(ds,x,side+"_shoulder"),kDataSetPoint(ds,x,side+"_elbow"),ds.captureSide);
   vb=kSigned(kDataSetPoint(ds,y,side+"_hip"),kDataSetPoint(ds,y,side+"_shoulder"),kDataSetPoint(ds,y,side+"_elbow"),ds.captureSide);
  }else if(kind==="elbow"){
   va=kAngle(kDataSetPoint(ds,x,side+"_shoulder"),kDataSetPoint(ds,x,side+"_elbow"),kDataSetPoint(ds,x,side+"_wrist"));
   vb=kAngle(kDataSetPoint(ds,y,side+"_shoulder"),kDataSetPoint(ds,y,side+"_elbow"),kDataSetPoint(ds,y,side+"_wrist"));
  }else{
   // Muñeca neutra: antebrazo y mano alineados (ángulo interno de 180°).
   // Usar la desviación respecto de esa alineación, sin discontinuidad ±180°
   // ni recalibración al primer fotograma (que puede estar en postura forzada).
   va=180-kAngle(kDataSetPoint(ds,x,side+"_elbow"),kDataSetPoint(ds,x,side+"_wrist"),kDataSetPoint(ds,x,side+"_index"));
   vb=180-kAngle(kDataSetPoint(ds,y,side+"_elbow"),kDataSetPoint(ds,y,side+"_wrist"),kDataSetPoint(ds,y,side+"_index"));
  }
  if(!Number.isFinite(va)||!Number.isFinite(vb))continue;
  if(base===null)base=va;
  // Hombro: ángulo anatómico respecto al tronco, incluso si el vídeo empieza elevado.
  const v=kind==="elbow"?(va+vb)/2-base:(va+vb)/2;
  if(kind==="shoulder"){
   if(v>=80||v<-20)total+=dt;
   if(v>=80)maxPositive=Math.max(maxPositive,v);
   if(v<-20)minNegative=Math.min(minNegative,v);
  }else if(kind==="elbow"){
   // Evitar falsos positivos por redondeo de coma flotante justo en 60°.
   if(Math.abs(v)>60+1e-8){total+=dt;maxAbs=Math.max(maxAbs,Math.abs(v));}
  }else{
   if(v>45){total+=dt;maxAbs=Math.max(maxAbs,v);}
  }
 }
 const pct=Math.max(0,Math.min(100,100*total/r.duration));
 const angle=kind==="shoulder"?(maxPositive>0?maxPositive:(minNegative<0?minNegative:0)):maxAbs;
 return {ds,seconds:total,pct,duration:r.duration,angle};
}
function kForcedExposure(kind,side){
 const p=ensureManualPosture()[kind][side];
 if(p.source==="manual"){
  const duration=kManualDuration(),seconds=postureInputSeconds(p.flex,duration,kind);
  return {ds:null,seconds,pct:manualExposurePct(p.flex,duration,postureModeForKind(kind)),duration,angle:p.flex>0?(kind==="shoulder"?80:kind==="elbow"?60:45):0};
 }
 const samples=kKinoveaCandidates(kind,side).map(ds=>kDataSetExposure(ds,kind,side));
 const pending=samples.find(sample=>sample.pendingCaptureSide);
 if(pending)return pending;
 return samples.sort((x,y)=>y.pct-x.pct)[0]||{ds:null,seconds:0,pct:0,duration:0,angle:0};
}
function kForcedSeconds(kind,side){return kForcedExposure(kind,side).seconds}
function postureTimeLabel(seconds){
 const value=Math.max(0,Number(seconds)||0);
 if(value<60)return fmt(value,2)+" s";
 const totalMinutes=value/60;
 if(totalMinutes<60)return fmt(totalMinutes,2)+" min";
 const hours=Math.floor(totalMinutes/60),minutes=Math.round(totalMinutes-hours*60);
 if(minutes===60)return (hours+1)+" h";
 return minutes>0?hours+" h "+minutes+" min":hours+" h";
}
function kManualRows(kind,side){
 const {seconds,pct,duration}=kForcedExposure(kind,side),label=side==="right"?"Derecha":"Izquierda";
 if(ensureManualPosture()[kind][side].flex==null)return "<tr><td>"+label+"</td><td>MANUAL</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>";
 const criterion=kind==="shoulder"?"Flexión ≥80° o abducción ≥80° o extensión >20°":kind==="elbow"?"Flexo-extensión >60° o prono-supinación >60°":"Flexión/extensión >45° o desviación radial >15° / ulnar >20°";
 const table=kind==="shoulder"?postureShoulderTable:kind==="elbow"?postureElbowTable:postureWristTable;
 return '<tr><td>'+label+'</td><td>MANUAL</td><td>'+criterion+'</td><td>'+(duration>0||postureModeForKind(kind)==="segundos"?postureTimeLabel(seconds):"—")+'</td><td>'+fmt(pct,2)+' %</td><td>'+fmt(Number.isFinite(pct)&&pct<=100+1e-8?postureScore(table,pct):NaN,2)+'</td></tr>';
}
function kAnalysisRows(kind){
 const rows=[];
 ["right","left"].forEach(side=>{
  const p=ensureManualPosture()[kind][side];
  if(p.source==="manual"){rows.push(kManualRows(kind,side));return}
  const exposure=kForcedExposure(kind,side);if(!exposure.ds||exposure.duration<=0)return;
  const table=kind==="shoulder"?postureShoulderTable:kind==="elbow"?postureElbowTable:postureWristTable;
  const criterion=kind==="shoulder"?"Flexión ≥80° o abducción ≥80° o extensión >20°":kind==="elbow"?"Flexo-extensión proyectada >60° (Kinovea); prono-supinación: evaluación manual":"Flexión/extensión proyectada >45° (vista lateral)";
  const origin="KINOVEA · "+exposure.ds.fileName;
  if(exposure.pendingCaptureSide){
   rows.push('<tr><td>'+(side==="right"?"Derecha":"Izquierda")+'</td><td>'+escK(origin)+'</td><td>Indique el lado de grabación en Asignación de marcadores.</td><td>—</td><td>—</td><td>—</td></tr>');
   return;
  }
  rows.push('<tr><td>'+(side==="right"?"Derecha":"Izquierda")+'</td><td>'+escK(origin)+'</td><td>'+criterion+'</td><td>'+postureTimeLabel(exposure.seconds)+'</td><td>'+fmt(exposure.pct,2)+' %</td><td>'+fmt(postureScore(table,exposure.pct),2)+'</td></tr>');
 });
 return '<details class="help-panel"><summary>Criterio de selección de muestras</summary><div class="help-content">Se utiliza el porcentaje de exposición más desfavorable por articulación y lado. No se suman tiempos de vídeos distintos.</div></details><div class="result-table-wrap"><table class="compact-table"><thead><tr><th>Extremidad</th><th>Origen</th><th>Criterio de postura forzada</th><th>Tiempo</th><th>% tiempo</th><th>Puntuación</th></tr></thead><tbody>'+(rows.length?rows.join(""):'<tr><td colspan="6">No hay datos de postura todavía.</td></tr>')+'</tbody></table></div>';
}
function postureModeForKind(kind){
 const state=ensureManualPosture().modes?.[kind];
 const mode=state==="porcentaje"?"porcentaje":"segundos";
 const el=document.getElementById("postureModo"+kind.charAt(0).toUpperCase()+kind.slice(1));
 if(el&&el.value!==mode)el.value=mode;
 return mode;
}
function postureInputSeconds(input,duration,kind){
 const value=Math.max(0,kNum(input,0));
 return postureModeForKind(kind)==="porcentaje"?duration*value/100:value;
}
function updatePostureModeUI(){
 const p=ensureManualPosture();
 ["shoulder","elbow","wrist"].forEach(kind=>{
   const mode=postureModeForKind(kind),unidad=mode==="porcentaje"?"% del tiempo":"segundos";
   p.modes[kind]=mode;
   const box=document.getElementById(kind==="shoulder"?"ocraShoulderPanel":kind==="elbow"?"ocraElbowPanel":"ocraWristPanel");
   if(!box)return;
   const selector=document.getElementById("postureModo"+kind.charAt(0).toUpperCase()+kind.slice(1));
   if(selector)selector.value=mode;
   box.querySelectorAll(".postura-unidad").forEach(el=>el.textContent=unidad);
   box.querySelectorAll("[data-manual-posture]").forEach(el=>{
     el.step="0.1";
     el.max=mode==="porcentaje"?"100":kManualDuration()>0?String(kManualDuration()):"";
     el.placeholder=mode==="porcentaje"?"%":"s";
     el.title=unidad;
   });
 });
}
function kPostureSideScore(kind,side){
 const exposure=kForcedExposure(kind,side);
 const table=kind==="shoulder"?postureShoulderTable:kind==="elbow"?postureElbowTable:postureWristTable;
 return Number.isFinite(exposure.pct)&&exposure.pct<=100+1e-8?postureScore(table,exposure.pct):NaN;
}
function kManualControls(kind,side,threshold){
 const p=ensureManualPosture()[kind][side],label=side==="right"?"Derecha":"Izquierda",availability=kKinoveaAvailability(kind,side),canK=availability.state==="ready",mode=postureModeForKind(kind),unidad=mode==="porcentaje"?"% del tiempo":"segundos";
 const criterion=kind==="shoulder"?"Flexión ≥80° o abducción ≥80° o extensión >20°":kind==="elbow"?(p.source==="kinovea"?"Flexo-extensión proyectada >60° (Kinovea); prono-supinación: evaluación manual":"Flexo-extensión >60° o prono-supinación >60°"):(p.source==="kinovea"?"Flexión/extensión proyectada >45° (vista lateral)":"Flexión/extensión >45° o desviación radial >15° / ulnar >20°");
 const scoreLabel=kind==="shoulder"?"Puntuación hombro":kind==="elbow"?"Puntuación codo":"Puntuación muñeca";
 const scoreId="postureSideScore_"+kind+"_"+side;
 return '<fieldset class="manual-posture-box paired-posture-side"><legend>'+label+' · origen del dato</legend><label class="paired-source-row">Fuente<select data-posture-source="'+kind+'" data-posture-side="'+side+'"><option value="kinovea" '+(p.source==="kinovea"?"selected":"")+' '+(!canK?"disabled":"")+'>Kinovea'+(availability.state==="none"?" · no disponible":availability.state==="partial"?" · no evaluable (ver aviso)":"")+'</option><option value="manual" '+(p.source==="manual"?"selected":"") +'>Manual</option></select></label><div class="manual-posture-fields paired-manual-row" '+(p.source==="manual"?"":"hidden")+'><label>Tiempo en postura forzada <span class="postura-unidad">'+unidad+'</span><input type="number" min="0" step="0.1" '+(mode==="porcentaje"?'max="100" placeholder="%"':(kManualDuration()>0?'max="'+kManualDuration()+'" ':'')+'placeholder="s"')+' title="'+unidad+'" data-manual-posture="'+kind+'" data-manual-side="'+side+'" data-manual-field="flex" value="'+(p.flex==null?"":fmt(p.flex,2).replace(",","."))+'"></label></div><div class="notice paired-criterion-row">'+criterion+'</div><div class="result-grid one-column posture-side-score"><div><span>'+scoreLabel+'</span><output id="'+scoreId+'">'+(p.source==='manual'&&p.flex==null?'—':fmt(kPostureSideScore(kind,side),2))+'</output></div></div></fieldset>';
}
function initPostureInputMode(){
 const el=document.getElementById("postureModo");if(!el)return;
 el.addEventListener("change",()=>{updatePostureModeUI();dirty=true;kRenderAnalyses();safeCalculate()});
 updatePostureModeUI();
}
function kPostureHelp(kind){
 if(kind==="shoulder")return ' <details class="help-panel"><summary>ⓘ Ayuda: cómo identificar la postura del hombro</summary><div class="help-content"><p><strong>Flexión:</strong> levantar el brazo hacia delante. Ejemplos: alcanzar un objeto alto situado delante, colocar algo en una estantería frontal o levantar una caja delante del cuerpo.</p><p><strong>Abducción:</strong> separar el brazo hacia un lado del cuerpo. Ejemplos: alcanzar un objeto colocado lateralmente, tender ropa o levantar el brazo hacia el lado para coger algo de una estantería.</p><p><strong>Extensión:</strong> llevar el brazo hacia atrás del cuerpo. Ejemplos: alcanzar un objeto situado detrás, llevar la mano hacia un bolsillo trasero o coger algo que queda detrás del cuerpo.</p></div></details>';
 if(kind==="elbow")return ' <details class="help-panel"><summary>ⓘ Ayuda: cómo identificar la postura del codo</summary><div class="help-content"><p><strong>Kinovea:</strong> el análisis automático evalúa únicamente la flexo-extensión proyectada del codo. Los marcadores actuales no permiten medir de forma fiable la pronación y supinación (rotación axial del antebrazo). La ausencia de exposición detectada no descarta una prono-supinación forzada.</p><p><strong>Evaluación manual:</strong> si existe prono-supinación forzada o no puede descartarse, seleccione Manual para el codo de la extremidad afectada. Introduzca el tiempo total del ciclo en que se cumple alguno de los criterios de flexo-extensión o prono-supinación, sin contar dos veces los intervalos coincidentes.</p><p><strong>Flexo-extensión:</strong> observar cuánto se abre o se cierra el codo. Ejemplos: trabajar con el brazo muy flexionado al acercar una herramienta al cuerpo, o extender el brazo para alcanzar un objeto.</p><p><strong>Prono-supinación:</strong> observar el giro del antebrazo sobre su eje. Ejemplos: girar una llave, utilizar un destornillador o girar la palma de la mano hacia arriba o hacia abajo.</p></div></details>';
 return ' <details class="help-panel"><summary>ⓘ Ayuda: cómo identificar la postura de la muñeca</summary><div class="help-content"><p><strong>Kinovea:</strong> el análisis automático mide la flexión/extensión proyectada en una vista lateral, con la muñeca alineada igual a 0°. Las desviaciones radial y ulnar requieren una vista adecuada y evaluación manual de su tiempo de exposición; no se distinguen automáticamente con estos tres puntos.</p><p><strong>Flexión/extensión:</strong> observar si la muñeca se dobla hacia la palma o hacia el dorso de la mano. Ejemplos: trabajar con la muñeca inclinada al utilizar una herramienta, escribir o manipular objetos.</p><p><strong>Desviación radial:</strong> desplazar la mano hacia el lado del pulgar. Ejemplos: inclinar la mano hacia el pulgar al manejar una herramienta o colocar una pieza.</p><p><strong>Desviación ulnar:</strong> desplazar la mano hacia el lado del meñique. Ejemplos: inclinar la mano hacia el meñique al manipular objetos o utilizar una herramienta.</p></div></details>';
}
function kPanel(kind,title,defaultThreshold){
 const id=kind==="shoulder"?"ocraShoulderPanel":kind==="elbow"?"ocraElbowPanel":"ocraWristPanel",box=document.getElementById(id);if(!box)return;
 const postureState=ensureManualPosture();
 const savedMode=postureState.modes?.[kind]==="porcentaje"?"porcentaje":"segundos";
 ensurePostureSourcesAvailable();
 const missing=kMissingMessage(kind);
 const warning=postureStudyMode()==="manual"
  ?''+(kinoveaState.data&&missing?'<div class="notice">'+escK(missing)+'</div>':"")
  :!kinoveaState.data
   ?'<div class="notice"><strong>Kinovea:</strong> no hay ningún JSON cargado. Puede introducir los datos MANUALMENTE.</div>'
   :missing
    ?'<div class="notice"><strong>JSON de Kinovea cargado.</strong> '+escK(missing)+'</div>'
    :'';
 const manualDuration=manualReferenceMarkup();
 const modeId="postureModo"+kind.charAt(0).toUpperCase()+kind.slice(1);
 const modeSelector='<div class="form-grid"><label>Unidad para el tiempo manual<select id="'+modeId+'" name="'+modeId+'"><option value="segundos" '+(savedMode==="segundos"?"selected":"")+' >Segundos</option><option value="porcentaje" '+(savedMode==="porcentaje"?"selected":"")+' >% del tiempo</option></select></label></div>';
 box.innerHTML='<strong>Datos de postura</strong>'+warning+modeSelector+manualDuration+'<div class="side-grid paired-side-grid posture-paired-grid">'+kManualControls(kind,"right",defaultThreshold)+kManualControls(kind,"left",defaultThreshold)+'</div><div id="'+kind+'Result" class="result-holder">'+kAnalysisRows(kind)+'</div>'+kPostureHelp(kind);
 ocraPrepareHelp(box);
 const modeEl=document.getElementById(modeId);if(modeEl)modeEl.onchange=()=>{
   const mode=modeEl.value==="porcentaje"?"porcentaje":"segundos";
   ensureManualPosture().modes[kind]=mode;
   updatePostureModeUI();
   dirty=true;
   kRenderAnalyses();
   safeCalculate();
 };
 box.querySelectorAll("[data-posture-source]").forEach(sel=>sel.onchange=()=>{
   const side=sel.dataset.postureSide,p=ensureManualPosture()[kind][side];
   p.source=sel.value;
   p.kinoveaFileId=sel.value==="kinovea"?kKinoveaFileId(kind,side):null;
   const manualBox=sel.closest(".manual-posture-box")?.querySelector(".manual-posture-fields");
   if(manualBox)manualBox.hidden=sel.value!=="manual";
   dirty=true;
   kRenderAnalyses();
   safeCalculate();
 });
 box.querySelectorAll("[data-manual-posture]").forEach(input=>{
 const updateManualPosture=()=>{
   const p=ensureManualPosture()[kind][input.dataset.manualSide];
   p[input.dataset.manualField]=input.value===""?null:Math.max(0,kNum(input.value,0));
   dirty=true;
   const result=document.getElementById(kind+"Result");
   if(result)result.innerHTML=kAnalysisRows(kind);
   const sideScore=document.getElementById("postureSideScore_"+kind+"_"+input.dataset.manualSide);
   if(sideScore)sideScore.textContent=fmt(kPostureSideScore(kind,input.dataset.manualSide),2);
   safeCalculate();
 };
 input.oninput=updateManualPosture;
 input.onchange=updateManualPosture;
});

}
function kRenderAnalyses(){["shoulder","elbow","wrist"].forEach(kind=>kPanel(kind,kind==="shoulder"?"hombro":kind==="elbow"?"codo":"muñeca",kind==="shoulder"?80:kind==="elbow"?60:45))}
function handInputSeconds(name,duration){
 const value=Math.max(0,kNum(document.querySelector('[name="'+name+'"]')?.value,0));
 const mode=document.getElementById("manoModo")?.value||"segundos";
 return mode==="porcentaje"?duration*value/100:value;
}
function handInputPct(name,duration){
 const value=Math.max(0,n(name));
 return manualExposurePct(value,duration,document.getElementById("manoModo")?.value||"segundos");
}
function updateHandModeUI(){
 const mode=document.getElementById("manoModo")?.value||"segundos";
 const unidad=mode==="porcentaje"?"% del tiempo":"segundos";
 document.querySelectorAll(".mano-unidad").forEach(el=>el.textContent=unidad);
 document.querySelectorAll('input[name="dxManoTiempo"],input[name="ixManoTiempo"],input[name="dxManoDedoTiempo"],input[name="ixManoDedoTiempo"]').forEach(el=>{
   el.step="0.1";el.max=mode==="porcentaje"?"100":kManualDuration()>0?String(kManualDuration()):"";el.placeholder=mode==="porcentaje"?"%":"s";el.title=unidad;
 });
}
function validateHandExposure(prefix,changedName){
 const mode=document.getElementById("manoModo")?.value||"segundos",duration=kManualDuration();
 const finger=document.querySelector('[name="'+prefix+'ManoDedoTiempo"]'),grip=document.querySelector('[name="'+prefix+'ManoTiempo"]'),warning=document.getElementById(prefix+"ManoAviso");
 if(!finger||!grip||!warning)return;
 const sum=Math.max(0,kNum(finger.value,0))+Math.max(0,kNum(grip.value,0)),limit=mode==="porcentaje"?100:duration;
 const missing=mode!=="porcentaje"&&duration<=0&&sum>0,exceeded=sum>limit+1e-9;
 warning.hidden=!(missing||exceeded);
 warning.textContent=missing?"Indique un ciclo o periodo observado válido en «Tiempos de exposición y ciclos».":"La suma del tiempo de uso de un solo dedo y del agarre no puede superar el tiempo de referencia (100 %).";
}
function initHandInputMode(){
 const el=document.getElementById("manoModo");if(!el)return;
 el.addEventListener("change",()=>{updateHandModeUI();["dx","ix"].forEach(prefix=>validateHandExposure(prefix,prefix+"ManoTiempo"));dirty=true;safeCalculate()});
 ["dx","ix"].forEach(prefix=>{
   [prefix+"ManoDedoTiempo",prefix+"ManoTiempo"].forEach(name=>{
     const input=document.querySelector('[name="'+name+'"]');
     input?.addEventListener("input",()=>{validateHandExposure(prefix,name)});
     input?.addEventListener("change",()=>{validateHandExposure(prefix,name);dirty=true;safeCalculate()});
   });
 });
 updateHandModeUI();
}
function renderHandPosture(){
 ["dx","ix"].forEach(prefix=>{
  const grip=document.querySelector('[name="'+prefix+'ManoAgarre"]'),pct=document.getElementById(prefix+"ManoPct"),score=document.getElementById(prefix+"ManoScore"),gripScoreEl=document.getElementById(prefix+"ManoAgarreScore"),fingerPctEl=document.getElementById(prefix+"ManoDedoPct"),fingerScoreEl=document.getElementById(prefix+"ManoDedoScore"),duration=kManualDuration(),p=handInputPct(prefix+"ManoTiempo",duration),fingerPct=handInputPct(prefix+"ManoDedoTiempo",duration),valid=Number.isFinite(p)&&Number.isFinite(fingerPct)&&p+fingerPct<=100+1e-8,fingerScore=valid?postureScore(postureFingerTable,fingerPct):NaN,gripScore=valid?((grip?.value==="none"||grip?.value==="grip")?0:postureScore(postureHandTable,p)):NaN;
   validateHandExposure(prefix,prefix+"ManoTiempo");
  const gripReady=!!grip?.value&&(grip.value==="none"||studyFieldPresent(prefix+"ManoTiempo")),fingerReady=studyFieldPresent(prefix+"ManoDedoTiempo"),referenceReady=document.getElementById("manoModo")?.value==="porcentaje"||duration>0;
  if(pct)pct.textContent=gripReady&&referenceReady?fmt(p,2)+" %":"—";
  if(fingerPctEl)fingerPctEl.textContent=fingerReady&&referenceReady?fmt(fingerPct,2)+" %":"—";
  if(gripScoreEl)gripScoreEl.textContent=gripReady&&referenceReady?fmt(gripScore,2):"—";
  if(fingerScoreEl)fingerScoreEl.textContent=fingerReady&&referenceReady?fmt(fingerScore,2):"—";
  if(score)score.textContent=gripReady&&fingerReady&&referenceReady?fmt(fingerScore+gripScore,2):"—";
 });
}
function postureScores(){
 const duration=kManualDuration(),result={};
 ["right","left"].forEach(side=>{
  const prefix=side==="right"?"dx":"ix",grip=document.querySelector('[name="'+prefix+'ManoAgarre"]');
  const shoulder=kPostureSideScore("shoulder",side),elbow=kPostureSideScore("elbow",side),wrist=kPostureSideScore("wrist",side);
  const handPct=handInputPct(prefix+"ManoTiempo",duration),fingerPct=handInputPct(prefix+"ManoDedoTiempo",duration);
  const valid=Number.isFinite(handPct)&&Number.isFinite(fingerPct)&&handPct+fingerPct<=100+1e-8;
  const handGrip=valid?((grip?.value==="none"||grip?.value==="grip")?0:postureScore(postureHandTable,handPct)):NaN;
  const handFinger=valid?postureScore(postureFingerTable,fingerPct):NaN,hand=handGrip+handFinger,stereoValue=stereo(prefix);
  const base=Math.max(shoulder,elbow,wrist,hand);
  result[side]={shoulder,elbow,wrist,hand,handGrip,handFinger,stereo:stereoValue,base,total:base+stereoValue};
 });
 return result;
}
function restoreKinoveaState(saved){
 kinoveaState={...kinoveaState,...saved,videoUrl:""};
 if(saved.range)kinoveaState.range={...{mode:"all",start:0,end:0,cycles:1},...saved.range};
 if(saved.dataSets){
  kinoveaState.dataSets=saved.dataSets.map(kRestoreDataSet);
  kinoveaState.data=kinoveaState.dataSets[0]?.data||null;
 }
 if(saved.shoulder)kinoveaState.shoulder=saved.shoulder;if(saved.elbow)kinoveaState.elbow=saved.elbow;if(saved.wrist)kinoveaState.wrist=saved.wrist;
 if(saved.postureManual)kinoveaState.postureManual={...ensureManualPosture(),...saved.postureManual};
 ensureManualPosture();
 ensurePostureSourcesAvailable();
 renderKRange();renderKinovea();
}

function renderKinoveaFileList(){
 const el=document.getElementById("kinoveaFileList"),host=document.getElementById("kinoveaFileInputs");if(!el||!host)return;
 const files=(kinoveaState.dataSets||[]).map(kNormaliseDataSet);
 host.replaceChildren();
 files.forEach((ds,i)=>{
 const box=document.createElement("div");box.className="calculation-box";
 box.innerHTML='<strong>JSON '+(i+1)+' · '+escK(ds.fileName)+'</strong><div>Datos cargados en el estudio</div><button type="button" class="toolbar-btn" data-replace>Sustituir archivo</button> <button type="button" class="toolbar-btn" data-remove>Eliminar</button><input type="file" accept=".json,application/json" hidden>';
 const input=box.querySelector("input");
 box.querySelector("[data-replace]").onclick=()=>input.click();
 input.onchange=async()=>{if(!input.files[0])return;try{await loadKinoveaJson(input.files[0],i);safeCalculate()}catch(err){kSetStatus("Error al leer el JSON: "+err.message)}};
 box.querySelector("[data-remove]").onclick=()=>{kinoveaState.dataSets.splice(i,1);kinoveaState.jsonFiles=kinoveaState.dataSets.map(x=>x.fileName);kinoveaState.data=kinoveaState.dataSets[0]?.data||null;dirty=true;ensurePostureSourcesAvailable();renderKinovea();renderKRange();safeCalculate()};
 host.append(box);
 });
 el.textContent=files.length?files.length+" archivo(s) JSON cargado(s).":"";
 el.hidden=!files.length;
 if(!files.length)addKinoveaFileInput();
}

async function sha256Hex(text){
 const bytes=new TextEncoder().encode(text);
 const hash=await crypto.subtle.digest("SHA-256",bytes);
 return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
async function loadKinoveaJson(file,replaceIndex=null){
 const txt=await file.text();
 const raw=JSON.parse(txt);
 const data=parseKinovea(raw);
 kinoveaState.dataSets=kinoveaState.dataSets||[];
 const hash=await sha256Hex(txt);
 if(kinoveaState.dataSets.some((x,i)=>x.sha256===hash&&i!==replaceIndex))throw Error("Este JSON ya está cargado.");
 if(replaceIndex===null&&kinoveaState.dataSets.length>=12)throw Error("Máximo de 12 archivos.");
 const ds={id:"kinovea_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,8),fileName:file.name,importedAt:new Date().toISOString(),producer:data.producer,kinoveaVersion:(data.producer||"").match(/Kinovea[.\s_-]*([0-9.]+)/i)?.[1]||null,sha256:hash,rawJson:raw,data,mapping:{},task:"",captureSide:"",range:{mode:"all",start:0,end:data.duration,cycles:1}};
 if(replaceIndex===null)kinoveaState.dataSets.push(ds);else kinoveaState.dataSets.splice(replaceIndex,1,ds);
 kinoveaState.data=kinoveaState.dataSets[0]?.data||null;
 kinoveaState.jsonFiles=kinoveaState.dataSets.map(x=>x.fileName);
 if(kinoveaState.dataSets.length===1)kinoveaState.range={mode:"all",start:0,end:data.duration,cycles:1};
 ensurePostureSourcesAvailable();
 dirty=true;renderKinovea();renderKRange();renderKinoveaFileList();
 kSetStatus("JSON de Kinovea cargado correctamente. El estudio conservará una copia del JSON original.");
}

function studyFieldPresent(name){const el=form.elements[name];return !!el&&String(el.value??"").trim()!==""&&Number.isFinite(Number(el.value))&&Number(el.value)>=0}
function updateInterruptionApplicability(){
 for(const prefix of ["dx","ix"]){
  const el=form.elements[prefix+"Interrupciones"];if(!el)continue;
  const cycle=studyCycleSeconds(),known=studyFieldPresent(prefix+"Acciones")&&cycle>0;
  const na=known&&n(prefix+"Acciones")*60/cycle<37.5;
  const empty=el.querySelector('option[value=""]');
  if(empty)empty.textContent=na?"No procede":"Seleccione una respuesta";
  if(na)el.value="";
  el.disabled=na;
 }
}
function calculate(){
 updateHandModeUI();
 updateInterruptionApplicability();
 const eff=shiftBaseMinutes(),pauses=n("tiempoPausas"),meal=n("pausaComer"),nonRep=n("noRepetitivo"),tntr=Math.max(0,eff-pauses-meal-nonRep);
 document.getElementById("turnoEfectivo").textContent=fmt(eff,1);document.getElementById("tntrPausas").textContent=fmt(pauses,1);document.getElementById("tntrComida").textContent=fmt(meal,1);document.getElementById("tntrNoRep").textContent=fmt(nonRep,1);document.getElementById("tiempoNeto").textContent=fmt(tntr,1);document.getElementById("duracionTNTR").textContent=fmt(tntr,1);
 const span=shiftSpanMinutes(),presence=document.getElementById("duracionPresencia"),source=document.getElementById("fuenteDuracionJornada");
 if(presence)presence.textContent=span>0?fmt(span,1):"—";
 if(source)source.innerHTML=span>0?"<strong>Base temporal utilizada:</strong> intervalo entre hora de inicio y fin ("+fmt(span,0)+" min). Las pausas y la comida se descuentan después.":"<strong>Base temporal utilizada:</strong> duración efectiva/oficial indicada, al no disponer de un horario completo.";
 recoveryState.start=form.elements.horaInicio?.value||"";
 recoveryState.end=form.elements.horaFin?.value||"";
 recoveryState.minPause=8;
 const recoveryResult=recoveryCalculateAndRender(),autoH=form.elements.recoveryInCycle?.checked?0:recoveryResult.valid?recoveryResult.hours:recoveryHours(eff,n("numPausas"),meal),rm=recoveryMultiplier(autoH);
 document.getElementById("recAutomatico").textContent=fmt(autoH,1)+" h";
 document.getElementById("recMultAutomatico").textContent=fmt(rm,3);
 const md=durationMultiplier(tntr);document.getElementById("multDuracion").textContent=fmt(md,3);
 const cycles=n("ciclosEfectivos"),obs=n("cicloObservado"),cycle=cycles>0?60*tntr/cycles:0,diff=cycle>0&&obs>0?Math.abs(cycle-obs)/cycle*100:null;
 document.getElementById("cicloNeto").textContent=cycle?fmt(cycle,2):"—";document.getElementById("criterioCicloNota")&&(document.getElementById("criterioCicloNota").innerHTML=cycles>0?"<strong>Criterio utilizado:</strong> se utiliza el <strong>ciclo calculado</strong> porque se han introducido ciclos efectivos.":"<strong>Criterio utilizado:</strong> no se han introducido ciclos efectivos, por lo que se utiliza el <strong>ciclo observado</strong>.");document.getElementById("diferenciaCiclo").textContent=diff===null?"—":fmt(diff,2);document.getElementById("minNoJustificados").textContent=diff===null?"—":fmt(Math.abs(cycle-obs)*cycles/60,2);document.getElementById("alertaCiclo").textContent=diff===null?"—":diff>5?"Revisar: > 5 %":"Concordante: ≤ 5 %";
 const actionCycle=studyCycleSeconds(tntr),dxA=n("dxAcciones"),ixA=n("ixAcciones"),dxMin=actionCycle>0?dxA*60/actionCycle:0,ixMin=actionCycle>0?ixA*60/actionCycle:0,dxF=freq(dxMin,form.elements.dxInterrupciones.value==="si"),ixF=freq(ixMin,form.elements.ixInterrupciones.value==="si"),dxF34s=forceInputSeconds("dxFuerza34",actionCycle),dxF57s=forceInputSeconds("dxFuerza57",actionCycle),dxF810s=forceInputSeconds("dxFuerza810",actionCycle),ixF34s=forceInputSeconds("ixFuerza34",actionCycle),ixF57s=forceInputSeconds("ixFuerza57",actionCycle),ixF810s=forceInputSeconds("ixFuerza810",actionCycle),dxF34=actionCycle>0?lookup(force34,dxF34s/actionCycle):0,dxF57=actionCycle>0?lookup(force57,dxF57s/actionCycle):0,dxF810=actionCycle>0?lookup(force810,dxF810s/actionCycle):0,ixF34=actionCycle>0?lookup(force34,ixF34s/actionCycle):0,ixF57=actionCycle>0?lookup(force57,ixF57s/actionCycle):0,ixF810=actionCycle>0?lookup(force810,ixF810s/actionCycle):0,dxForce=forceScore(dxF34s,dxF57s,dxF810s,actionCycle),ixForce=forceScore(ixF34s,ixF57s,ixF810s,actionCycle),dxS=stereo("dx"),ixS=stereo("ix"),a=parseFloat(form.querySelector('[name="compA"]:checked')?.dataset.compA)||0,b=parseFloat(form.querySelector('[name="compB"]:checked')?.dataset.compB)||0,comp=a+b;
 const pendingOutputs=new Set();
 for(const prefix of ["dx","ix"]){
  if(!studyFieldPresent(prefix+"Acciones")||!(actionCycle>0))pendingOutputs.add(prefix+"AccionesMin");
  if(pendingOutputs.has(prefix+"AccionesMin")||(!form.elements[prefix+"Interrupciones"].disabled&&!form.elements[prefix+"Interrupciones"].value))pendingOutputs.add(prefix+"Frecuencia");
  if(!(actionCycle>0)||["34","57","810"].some(k=>!studyFieldPresent(prefix+"Fuerza"+k)))pendingOutputs.add(prefix+"FuerzaScore");
  if(!["CycleOver15","Cycle815","Cycle8","Half","Almost","Reviewed"].some(k=>form.elements[prefix+"Stereo"+k]?.checked))pendingOutputs.add(prefix+"StereoScore");
 }
 for(const k of ["A","B"])if(!form.querySelector('[name="comp'+k+'"]:checked')){pendingOutputs.add("comp"+k);pendingOutputs.add("compTotal")}
 const setOptional=(id,v,d=2)=>{const el=document.getElementById(id);if(el)el.textContent=pendingOutputs.has(id)?"—":fmt(v,d)};setOptional("dxAccionesMin",dxMin);setOptional("ixAccionesMin",ixMin);setOptional("dxFrecuencia",dxF);setOptional("ixFrecuencia",ixF);setOptional("dxFuerzaScore",dxForce);setOptional("ixFuerzaScore",ixForce);setOptional("dxStereoScore",dxS);setOptional("ixStereoScore",ixS);setOptional("compA",a);setOptional("compB",b);setOptional("compTotal",comp);setOptional("finalFreqActionsDx",dxMin);setOptional("finalFreqActionsIx",ixMin);setOptional("finalForce34Dx",dxF34);setOptional("finalForce57Dx",dxF57);setOptional("finalForce810Dx",dxF810);setOptional("finalForce34Ix",ixF34);setOptional("finalForce57Ix",ixF57);setOptional("finalForce810Ix",ixF810);setOptional("finalStereoDx",dxS);setOptional("finalStereoIx",ixS);setOptional("finalCompADx",a);setOptional("finalCompAIx",a);setOptional("finalCompBDx",b);setOptional("finalCompBIx",b);
 const ps=postureScores(),dxPosture=ps.right.total,ixPosture=ps.left.total;
 document.getElementById("finalPostureDx").textContent=fmt(dxPosture,2);document.getElementById("finalPostureIx").textContent=fmt(ixPosture,2);
 document.getElementById("finalShoulderDx")&&(document.getElementById("finalShoulderDx").textContent=fmt(ps.right.shoulder,2));document.getElementById("finalShoulderIx")&&(document.getElementById("finalShoulderIx").textContent=fmt(ps.left.shoulder,2));
 document.getElementById("finalElbowDx")&&(document.getElementById("finalElbowDx").textContent=fmt(ps.right.elbow,2));document.getElementById("finalElbowIx")&&(document.getElementById("finalElbowIx").textContent=fmt(ps.left.elbow,2));
 document.getElementById("finalWristDx")&&(document.getElementById("finalWristDx").textContent=fmt(ps.right.wrist,2));document.getElementById("finalWristIx")&&(document.getElementById("finalWristIx").textContent=fmt(ps.left.wrist,2));
 document.getElementById("finalHandDx")&&(document.getElementById("finalHandDx").textContent=fmt(ps.right.hand,2));document.getElementById("finalHandIx")&&(document.getElementById("finalHandIx").textContent=fmt(ps.left.hand,2));document.getElementById("finalHandGripDx")&&(document.getElementById("finalHandGripDx").textContent=fmt(ps.right.handGrip,2));document.getElementById("finalHandGripIx")&&(document.getElementById("finalHandGripIx").textContent=fmt(ps.left.handGrip,2));document.getElementById("finalHandFingerDx")&&(document.getElementById("finalHandFingerDx").textContent=fmt(ps.right.handFinger,2));document.getElementById("finalHandFingerIx")&&(document.getElementById("finalHandFingerIx").textContent=fmt(ps.left.handFinger,2));
 const dxIssues=[...manualExposureIssue("right"),...kCaptureSideIssue("right")],ixIssues=[...manualExposureIssue("left"),...kCaptureSideIssue("left")];
 const validation=document.getElementById("manualExposureValidation");
 if(validation){validation.hidden=!dxIssues.length&&!ixIssues.length;validation.textContent=[...dxIssues.map(msg=>"Derecha · "+msg),...ixIssues.map(msg=>"Izquierda · "+msg)].join(" ");if(!validation.hidden)validation.textContent+=" Revise los datos indicados para obtener el índice final.";}
 const dxBase=dxF+dxForce+dxPosture+comp,ixBase=ixF+ixForce+ixPosture+comp,dxFinal=(studyRequiredIssues().length||dxIssues.length)?NaN:dxBase*(rm??1)*md,ixFinal=(studyRequiredIssues().length||ixIssues.length)?NaN:ixBase*(rm??1)*md;
 const set=(id,v,d=2)=>document.getElementById(id).textContent=Number.isFinite(v)?fmt(v,d):"—";
 set("finalFreqDx",dxF);set("finalForceDx",dxForce);set("finalCompDx",comp);set("finalBaseDx",dxBase);set("finalRecDx",rm??1,3);set("finalDurDx",md,3);set("resultadoFinalDx",dxFinal);setRiskBlock("resultadoFinalDx",dxFinal);setClassificationOutput("clasificacionDx",dxFinal);document.getElementById("tmeProbabilityDx").textContent=tmeProbability(eff>0?dxFinal:NaN);
 set("finalFreqIx",ixF);set("finalForceIx",ixForce);set("finalCompIx",comp);set("finalBaseIx",ixBase);set("finalRecIx",rm??1,3);set("finalDurIx",md,3);set("resultadoFinalIx",ixFinal);setRiskBlock("resultadoFinalIx",ixFinal);setClassificationOutput("clasificacionIx",ixFinal);document.getElementById("tmeProbabilityIx").textContent=tmeProbability(eff>0?ixFinal:NaN);
}
function safeCalculate(){try{calculate();refreshManualReference();renderHandPosture();renderWordTables();refreshStudyGate();return true}catch(error){console.error("OCRA calculate:",error);status.textContent="Se ha producido un error en el cálculo. La navegación continúa disponible.";return false}}
function markDirty(){dirty=true;status.textContent="";safeCalculate()}
function addKinoveaFileInput(){
 const container=document.getElementById("kinoveaFileInputs");if(!container)return;
 const count=(kinoveaState.dataSets||[]).length+container.querySelectorAll("input[data-kinovea-file]").length;
 if(count>=12){kSetStatus("Ya se han alcanzado los 12 archivos JSON permitidos.");return}
 const slot=count+1,wrap=document.createElement("label");wrap.setAttribute("data-kinovea-slot",slot);
 wrap.innerHTML="JSON "+slot+'<input type="file" accept=".json,application/json" data-kinovea-file>';
 container.appendChild(wrap);
 const input=wrap.querySelector("input");
 input.addEventListener("change",async e=>{
   const file=e.target.files?.[0];if(!file)return;
   try{
     await loadKinoveaJson(file);
     renderKinoveaFileList();
   }catch(err){kSetStatus("Error al leer el JSON de Kinovea: "+err.message)}
 });
}
const addKinoveaJsonBtn=document.getElementById("addKinoveaJsonBtn");
if(addKinoveaJsonBtn)addKinoveaJsonBtn.addEventListener("click",addKinoveaFileInput);



let simulationState={baseline:null,current:null,initialised:false};
let simRecoveryState={start:"",end:"",minPause:8,pauses:[],lastResult:null};

function simClone(v){return JSON.parse(JSON.stringify(v));}
function simNum(id){
 const el=document.getElementById(id);
 const raw=el?.tagName==="OUTPUT"?el.textContent:el?.value;
 const v=Number(String(raw??"").replace(",","."));return Number.isFinite(v)?Math.max(0,v):0;
}
function simSet(id,value){
 const el=document.getElementById(id);if(!el)return;
 if(el.type==="checkbox")el.checked=!!value;
 else if(el.tagName==="OUTPUT")el.textContent=value??"";
 else el.value=value??"";
}
function simText(id){return document.getElementById(id)?.textContent||"—";}
const simStereoDefs=[
 {key:"CycleOver15",form:"StereoCycleOver15",score:0,label:"Tiempo de ciclo superior a 15 segundos."},
 {key:"Cycle815",form:"StereoCycle815",score:1.5,label:"Tiempo de ciclo entre 9 y 15 segundos."},
 {key:"Cycle8",form:"StereoCycle8",score:3,label:"Tiempo de ciclo igual o inferior a 8 segundos."},
 {key:"Half",form:"StereoHalf",score:1.5,label:"Repetición de las mismas acciones técnicas la mayoría de las veces (más de la mitad)."},
 {key:"Almost",form:"StereoAlmost",score:3,label:"Repetición de las mismas acciones técnicas casi todo el tiempo."}
];
function simStereoReasonIds(){return simStereoDefs.flatMap(d=>["simStereo"+d.key+"Dx","simStereo"+d.key+"Ix"])}
function simRenderStereoReasons(side,prefix){
 const box=document.getElementById("simStereoReasons"+side);if(!box)return;
 const active=simStereoDefs.filter(d=>!!form.elements[prefix+d.form]?.checked);
 if(!active.length){box.innerHTML='<div class="placeholder">No se aplicó ningún criterio de estereotipia en el estudio original.</div>';return}
 box.innerHTML=active.map(d=>'<label class="check-row"><input id="simStereo'+d.key+side+'" data-sim-stereo-reason type="checkbox" checked> '+d.label+' · '+String(d.score).replace(".",",")+' puntos</label>').join("");
}
function simControlIds(){
 return [
  "simCycles","simObservedCycle","simActionsDx","simActionsIx",
  "simInterruptionsDx","simInterruptionsIx","simForceMode","simForceDx34","simForceDx57","simForceDx810",
  "simForceIx34","simForceIx57","simForceIx810",
  "simShoulderAngleDx","simShoulderTimeDx","simShoulderPctInputDx","simShoulderAngleIx","simShoulderTimeIx","simShoulderPctInputIx",
  "simElbowAngleDx","simElbowTimeDx","simElbowPctInputDx","simElbowAngleIx","simElbowTimeIx","simElbowPctInputIx",
  "simWristAngleDx","simWristTimeDx","simWristPctInputDx","simWristAngleIx","simWristTimeIx","simWristPctInputIx",
  "simHandMode",
  ...simStereoReasonIds(),
  "simFingerTimeDx","simFingerTimeIx","simGripDx","simGripIx","simGripTimeDx","simGripTimeIx","simCompA","simCompB"
 ];
}
function simReadState(){
 const o={};
 simControlIds().forEach(id=>{
   const el=document.getElementById(id);if(!el)return;
   o[id]=el.type==="checkbox"?!!el.checked:el.value;
 });
 return o;
}
function simWriteState(o){
 simControlIds().forEach(id=>{
   const el=document.getElementById(id),v=o?.[id];if(!el||v===undefined)return;
   if(el.type==="checkbox"){el.checked=!!v;return}
   if(id==="simCompA"||id==="simCompB"){
     const exact=[...el.options].find(opt=>String(opt.value)===String(v));
     const fallback=[...el.options].find(opt=>String(opt.dataset.score||"")===String(v));
     el.value=(exact||fallback)?.value||"none";
     return;
   }
   el.value=String(v);
 });
 updateSimHandModeUI();
 simRenderChanged();
 simCalculate();
}
function simActualTNTR(){
 const el=document.getElementById("tiempoNeto"),v=Number(String(el?.textContent||"").replace(",","."));return Number.isFinite(v)?v:0;
}
function simActualRecoveryHours(){
 const eff=shiftBaseMinutes(),meal=n("pausaComer");
 const r=recoveryState.lastResult;
 return r?.valid&&Number.isFinite(r.hours)?r.hours:recoveryHours(eff,n("numPausas"),meal);
}
function simPostureTime(kind,side,tntr=studyNetMinutes()){
 try{
   const exposure=kForcedExposure(kind,side);
   return Number.isFinite(exposure.pct)?Math.max(0,Math.min(100,exposure.pct)/100*studyCycleSeconds(tntr)):0;
 }catch(e){return 0}
}
function simHandTimeFromStudy(name,tntr){
 const pct=handInputPct(name,kManualDuration());
 if(!Number.isFinite(pct))return 0;
 return document.getElementById("manoModo")?.value==="porcentaje"?pct:pct/100*studyCycleSeconds(tntr);
}
// Los archivos de simulación ya guardados usaban segundos del TNTR.
// Conservar su porcentaje de exposición al convertirlos a segundos del ciclo.
function simLegacyToCycle(state,tntr){
 const converted=simClone(state||{}),duration=Math.max(0,tntr)*60,cycles=Math.max(0,kNum(converted.simCycles,0));
 const cycle=cycles>0?duration/cycles:Math.max(0,kNum(converted.simObservedCycle,0));
 if(duration<=0||cycle<=0)return converted; // No inventar una referencia; se validará el tiempo.
 ["Shoulder","Elbow","Wrist"].forEach(kind=>["Dx","Ix"].forEach(side=>{
   const timeKey="sim"+kind+"Time"+side,pctKey="sim"+kind+"PctInput"+side;
   const pct=Math.max(0,kNum(converted[timeKey],0))*100/duration;
   converted[timeKey]=pct*cycle/100;converted[pctKey]=pct;
 }));
 if(converted.simHandMode!=="porcentaje")["Dx","Ix"].forEach(side=>["simFingerTime","simGripTime"].forEach(key=>{
   converted[key+side]=Math.max(0,kNum(converted[key+side],0))*cycle/duration;
 }));
 return converted;
}
function simRestoreSaved(saved){
 let current=saved?.current&&typeof saved.current==="object"?saved.current:null;
 let baseline=saved?.baseline&&typeof saved.baseline==="object"?saved.baseline:current;
 if(!current)return simSetInitialFromStudy();
 simulationState={baseline:simClone(baseline||{}),current:simClone(current),initialised:true};
 if(saved?.recovery&&typeof saved.recovery==="object"){
   simRecoveryState=simClone(saved.recovery);
   simSet("simRecoveryStart",simRecoveryState.start||"");
   simSet("simRecoveryEnd",simRecoveryState.end||"");
   simRecoveryRenderInputs();
   if(simRecoveryState.inherited)simRecoveryApplyStoredResult();else simRecoveryCalculate();
 }
 if(saved.timeReference!=="cycle"){
   const oldBaselineTNTR=Number.isFinite(saved.recoveryBaseline?.initialTNTR)?saved.recoveryBaseline.initialTNTR:studyNetMinutes();
   baseline=simLegacyToCycle(baseline,oldBaselineTNTR);current=simLegacyToCycle(current,simNum("simTNTR"));
   simulationState.baseline=simClone(baseline);
 }
 simulationState.recoveryBaseline=simClone(saved.recoveryBaseline||simRecoveryState);
 simulationState.recoveryCurrent=simClone(simRecoveryState);
 simWriteState(current);
 simulationState.current=simReadState();
 simRenderChanged();
 simCalculate();
}
function simPostureRepresentativeAngle(kind,side){
 const exposure=kForcedExposure(kind,side);
 // El tiempo manual ya está clasificado como forzado. El ángulo inicial
 // de simulación es únicamente orientativo, no una medición.
 if(ensureManualPosture()[kind][side].source==="manual"&&exposure.pct>0)return kind==="shoulder"?80:kind==="elbow"?60.1:45.1;
 return Number.isFinite(exposure.angle)?exposure.angle:0;
}
function simSetInitialFromStudy(){
 simRenderStereoReasons("Dx","dx");simRenderStereoReasons("Ix","ix");
 const baseline={},eff=shiftBaseMinutes(),pauses=n("tiempoPausas"),meal=n("pausaComer"),nonRep=n("noRepetitivo"),tntr=Math.max(0,eff-pauses-meal-nonRep);
 const originalHandMode=document.getElementById("manoModo")?.value==="porcentaje"?"porcentaje":"segundos";
 simSet("simTNTR",tntr);simSet("simHandMode",originalHandMode);updateSimHandModeUI();simSetText("simShiftDuration",eff);simSetText("simNonRep",nonRep);simSet("simCycles",n("ciclosEfectivos"));simSet("simObservedCycle",n("cicloObservado"));simSet("simActionsDx",n("dxAcciones"));simSet("simActionsIx",n("ixAcciones"));simSet("simInterruptionsDx",form.elements.dxInterrupciones?.value||"si");simSet("simInterruptionsIx",form.elements.ixInterrupciones?.value||"si");simSet("simForceMode",document.getElementById("fuerzaModo")?.value||"segundos");
 ["Dx","Ix"].forEach(side=>{const p=side.toLowerCase();simSet("simForce"+side+"34",n(p+"Fuerza34"));simSet("simForce"+side+"57",n(p+"Fuerza57"));simSet("simForce"+side+"810",n(p+"Fuerza810"));simSet("simFingerTime"+side,simHandTimeFromStudy(p+"ManoDedoTiempo",tntr));simSet("simGrip"+side,form.elements[p+"ManoAgarre"]?.value||"none");simSet("simGripTime"+side,simHandTimeFromStudy(p+"ManoTiempo",tntr));const bodySide=p==="dx"?"right":"left";["shoulder","elbow","wrist"].forEach(kind=>{const key=kind.charAt(0).toUpperCase()+kind.slice(1),t=simPostureTime(kind,bodySide,tntr);simSet("sim"+key+"Time"+side,t);simSet("sim"+key+"Angle"+side,t>0?simPostureRepresentativeAngle(kind,bodySide):0)})});
 simSetInitialComplementaryOptions();simInitialisePosturePercentages();Object.assign(baseline,simReadState());simulationState={baseline:simClone(baseline),current:simClone(baseline),initialised:true};simRenderChanged();simCalculate();
}
// Al entrar desde un estudio recién completado, heredar su exposición actual.
// No sobrescribir una simulación que el usuario haya editado.
function simRefreshFromStudyIfUnmodified(){
 if(studyRequiredIssues().length)return;
 if(!simulationState?.initialised){simSetInitialFromStudy();simRecoveryInitFromStudy();simulationState.recoveryBaseline=simClone(simRecoveryState);simulationState.recoveryCurrent=simClone(simRecoveryState);simCalculate();return;}
 if(simStateHasChanges(simulationState.baseline,simReadState())||simRecoveryHasChanges(simulationState.recoveryBaseline,simRecoveryState))return;
 if(manualExposureIssue("right").length||manualExposureIssue("left").length||kCaptureSideIssue("right").length||kCaptureSideIssue("left").length){
   const el=document.getElementById("simStatus");if(el)el.textContent="Revise el tiempo de referencia y los datos pendientes en la evaluación antes de iniciar la simulación.";
   return;
 }
 simSetInitialFromStudy();
 simRecoveryInitFromStudy();
 simulationState.baseline=simClone(simReadState());
 simulationState.current=simClone(simulationState.baseline);
 simulationState.recoveryBaseline=simClone(simRecoveryState);
 simulationState.recoveryCurrent=simClone(simRecoveryState);
 simCalculate();
}
function simSetInitialComplementaryOptions(){
 const a=document.getElementById("simCompA"),b=document.getElementById("simCompB");if(!a||!b)return;
 const build=(select,name,scoreAttr)=>{if(select.options.length)return;const none=document.createElement("option");none.value="none";none.textContent="Ningún factor";none.dataset.score="0";select.appendChild(none);form.querySelectorAll('[name="'+name+'"]').forEach((el,i)=>{const o=document.createElement("option");o.value="factor_"+i;o.textContent=el.parentElement.textContent.trim();o.dataset.score=el.dataset[scoreAttr]||el.value;o.dataset.sourceIndex=String(i);select.appendChild(o)})};
 build(a,"compA","compA");build(b,"compB","compB");
 const setFromRadio=(select,name)=>{const radios=[...form.querySelectorAll('[name="'+name+'"]')],i=radios.findIndex(el=>el.checked);select.value=i>=0?"factor_"+i:"none"};
 setFromRadio(a,"compA");setFromRadio(b,"compB");
}
function simAngleActive(kind,angle){
 const a=Number(angle)||0;
 return kind==="shoulder"?a>=80:kind==="elbow"?a>60:a>45;
}
function simCycleSeconds(tntr=Math.max(0,simNum("simTNTR"))){
 const cycles=simNum("simCycles"),observed=simNum("simObservedCycle");
 return cycles>0?Math.max(0,60*tntr/cycles):observed;
}
function simHandMode(){return document.getElementById("simHandMode")?.value==="porcentaje"?"porcentaje":"segundos"}
function simHandInputSeconds(id,tntr){
 const value=Math.max(0,simNum(id)),duration=simCycleSeconds(tntr);
 return simHandMode()==="porcentaje"?duration*value/100:value;
}
function updateSimHandModeUI(){
 const mode=simHandMode(),unit=mode==="porcentaje"?"% ciclo":"s";
 document.querySelectorAll(".sim-hand-unit").forEach(el=>el.textContent=unit);
 ["Dx","Ix"].forEach(side=>["simFingerTime"+side,"simGripTime"+side].forEach(id=>{
   const el=document.getElementById(id);if(!el)return;
   el.max=mode==="porcentaje"?"100":"";
   el.step="0.1";
 }));
}
function convertSimHandMode(fromMode,toMode){
 if(fromMode===toMode)return;
 const duration=simCycleSeconds();
 ["Dx","Ix"].forEach(side=>["simFingerTime"+side,"simGripTime"+side].forEach(id=>{
   const el=document.getElementById(id);if(!el)return;
   const value=Math.max(0,Number(el.value)||0);
   const converted=fromMode==="segundos"?(duration>0?value/duration*100:0):value*duration/100;
   el.value=String(Number(converted.toFixed(2)));
 }));
}
function validateSimHandExposure(prefix,changedId,tntr){
 const duration=simCycleSeconds(tntr),finger=document.getElementById("simFingerTime"+prefix),grip=document.getElementById("simGripTime"+prefix),warning=document.getElementById("simHandWarning"+prefix),limit=simHandMode()==="porcentaje"?100:duration;
 if(!finger||!grip)return;
 const total=Math.max(0,Number(finger.value)||0)+Math.max(0,Number(grip.value)||0);
 if(warning)warning.hidden=total>limit+1e-9?false:true;
}
function simExposureIssue(prefix,cycle){
 const issues=[];
 ["Shoulder","Elbow","Wrist"].forEach((kind,i)=>{
    const value=simNum("sim"+kind+"Time"+prefix);
    if(value>cycle+1e-8)issues.push(["Hombro","Codo","Muñeca"][i]+": el tiempo supera el ciclo simulado o falta definirlo.");
 });
 const limit=simHandMode()==="porcentaje"?100:cycle;
 if(simNum("simFingerTime"+prefix)+simNum("simGripTime"+prefix)>limit+1e-8)issues.push("Mano-dedo: la suma supera el tiempo de ciclo o el 100 %.");
 return issues;
}
function simPostureSide(side,tntr){
 const prefix=side==="right"?"Dx":"Ix",duration=simCycleSeconds(tntr);
 const scores={};
 ["shoulder","elbow","wrist"].forEach(kind=>{
   const key=kind.charAt(0).toUpperCase()+kind.slice(1),angle=simNum("sim"+key+"Angle"+prefix),time=simNum("sim"+key+"Time"+prefix);
   const active=simAngleActive(kind,angle),actualPct=active?manualExposurePct(time,duration,"segundos"):0;
   simSetText("sim"+key+"Pct"+prefix,fmt(actualPct,2)+" %");
   const table=kind==="shoulder"?postureShoulderTable:kind==="elbow"?postureElbowTable:postureWristTable;
   scores[kind]=postureScore(table,actualPct);
 });
 const fingerPct=manualExposurePct(simNum("simFingerTime"+prefix),duration,simHandMode());
 const grip=document.getElementById("simGrip"+prefix)?.value||"none";
 const gripPct=manualExposurePct(simNum("simGripTime"+prefix),duration,simHandMode());
 scores.hand=postureScore(postureFingerTable,fingerPct)+((grip==="none"||grip==="grip")?0:postureScore(postureHandTable,gripPct));
 const checkedStereo=[...document.querySelectorAll("#simStereoReasons"+prefix+" [data-sim-stereo-reason]:checked")];
 const stereoScores=checkedStereo.map(el=>{const def=simStereoDefs.find(d=>el.id==="simStereo"+d.key+prefix);return def?.score||0});
 scores.stereo=stereoScores.includes(3)?3:(stereoScores.includes(1.5)?1.5:0);
 const shoulder=scores.shoulder;
 return {shoulder,elbow:scores.elbow,wrist:scores.wrist,hand:scores.hand,handGrip:(grip==="none"||grip==="grip")?0:postureScore(postureHandTable,gripPct),handFinger:postureScore(postureFingerTable,fingerPct),stereo:scores.stereo,total:Math.max(shoulder,scores.elbow,scores.wrist,scores.hand)+scores.stereo};
}
function simSyncPostureField(id){
 const m=id.match(/^sim(Shoulder|Elbow|Wrist)(Time|PctInput)(Dx|Ix)$/);if(!m)return;
 const kind=m[1],mode=m[2],side=m[3],duration=simCycleSeconds();
 const timeId="sim"+kind+"Time"+side,pctId="sim"+kind+"PctInput"+side;
 if(mode==="Time"){
   const seconds=simNum(timeId);
   simSet(pctId,duration>0?seconds/duration*100:0);
 }else{
   const pct=Math.min(100,simNum(pctId));
   simSet(timeId,duration*pct/100);
 }
}
function simInitialisePosturePercentages(){
 ["Shoulder","Elbow","Wrist"].forEach(kind=>["Dx","Ix"].forEach(side=>{
   const duration=simCycleSeconds(),seconds=simNum("sim"+kind+"Time"+side);
   simSet("sim"+kind+"PctInput"+side,duration>0?seconds/duration*100:0);
 }));
}
function simCalculate(){
 if(studyRequiredIssues().length)return;
 if(!simulationState.initialised)return;
 const tntr=Math.max(0,simNum("simTNTR")),cycle=simCycleSeconds(tntr);
 simSet("simTNTR",tntr);
 simInitialisePosturePercentages();
 ["Dx","Ix"].forEach(prefix=>validateSimHandExposure(prefix,"",tntr));
 const dxMin=cycle>0?simNum("simActionsDx")*60/cycle:0,ixMin=cycle>0?simNum("simActionsIx")*60/cycle:0;
 const dxF=freq(dxMin,document.getElementById("simInterruptionsDx")?.value==="si"),ixF=freq(ixMin,document.getElementById("simInterruptionsIx")?.value==="si");
 const forceMode=document.getElementById("simForceMode")?.value||"segundos";
 const fSeconds=(id)=>{const v=simNum(id);return forceMode==="porcentaje"&&cycle>0?cycle*v/100:v};
 const dxF34s=fSeconds("simForceDx34"),dxF57s=fSeconds("simForceDx57"),dxF810s=fSeconds("simForceDx810");
 const ixF34s=fSeconds("simForceIx34"),ixF57s=fSeconds("simForceIx57"),ixF810s=fSeconds("simForceIx810");
 const dxForce=forceScore(dxF34s,dxF57s,dxF810s,cycle),ixForce=forceScore(ixF34s,ixF57s,ixF810s,cycle);
 const dxPost=simPostureSide("right",tntr),ixPost=simPostureSide("left",tntr);
 const compA=Number(document.getElementById("simCompA")?.selectedOptions[0]?.dataset.score)||0,compB=Number(document.getElementById("simCompB")?.selectedOptions[0]?.dataset.score)||0,comp=compA+compB;
 const recoveryHours=simRecoveryState.inCycle?0:simRecoveryState.lastResult?.valid&&Number.isFinite(simRecoveryState.lastResult.hours)
   ?Math.min(9,Math.max(0,simRecoveryState.lastResult.hours))
   :simActualRecoveryHours(),rm=recoveryMultiplier(recoveryHours),md=durationMultiplier(tntr);
 const dxIssues=simExposureIssue("Dx",cycle),ixIssues=simExposureIssue("Ix",cycle);
 const dxBase=dxF+dxForce+dxPost.total+comp,ixBase=ixF+ixForce+ixPost.total+comp,dxFinal=dxIssues.length?NaN:dxBase*rm*md,ixFinal=ixIssues.length?NaN:ixBase*rm*md;
 const validation=document.getElementById("simExposureValidation");
 if(validation){validation.hidden=!dxIssues.length&&!ixIssues.length;validation.textContent=[...dxIssues.map(msg=>"Derecha · "+msg),...ixIssues.map(msg=>"Izquierda · "+msg)].join(" ");}
 simSetText("simResultDx",fmt(dxFinal,2));simSetText("simResultIx",fmt(ixFinal,2));setRiskBlock("simResultDx",dxFinal);setRiskBlock("simResultIx",ixFinal);setClassificationOutput("simClassificationDx",dxFinal);simSetText("simTmeProbabilityDx",tmeProbability(dxFinal));setClassificationOutput("simClassificationIx",ixFinal);simSetText("simTmeProbabilityIx",tmeProbability(ixFinal));
 simSetText("simFreqDx",fmt(dxF,2));simSetText("simFreqIx",fmt(ixF,2));
 simSetText("simPostureDx",fmt(dxPost.total,2));simSetText("simPostureIx",fmt(ixPost.total,2));
 simSetText("simGripScoreDx",fmt(dxPost.handGrip,2));simSetText("simGripScoreIx",fmt(ixPost.handGrip,2));simSetText("simFingerScoreDx",fmt(dxPost.handFinger,2));simSetText("simFingerScoreIx",fmt(ixPost.handFinger,2));simSetText("simHandScoreDx",fmt(dxPost.hand,2));simSetText("simHandScoreIx",fmt(ixPost.hand,2));simSetText("simStereoScoreDx",fmt(dxPost.stereo,2));simSetText("simStereoScoreIx",fmt(ixPost.stereo,2));
 simSetText("simForceResultDx",fmt(dxForce,2));simSetText("simForceResultIx",fmt(ixForce,2));
 simSetText("simRecoveryHours",fmt(recoveryHours,1));
 simSetText("simCycleDuration",fmt(cycle,2));
 simSetText("simRecoveryFactor",fmt(rm,3));simSetText("simDurationFactor",fmt(md,3));
 const st=document.getElementById("simStatus");
 if(st)st.innerHTML="<strong>Simulación activa.</strong> Índices calculados sobre una copia temporal. El estudio original no se modifica.";
 simulationState.current=simReadState();
 simRenderChanged();
 renderWordTables();
}
function simSetText(id,value){const el=document.getElementById(id);if(el)el.textContent=value;}
function simStateHasChanges(baseline,current){
 const ids=simControlIds();
 return ids.some(id=>String(baseline?.[id]??"")!==String(current?.[id]??""));
}
function simRecoveryHasChanges(a,b){
 if(!a||!b)return false;
 const normal=x=>JSON.stringify({start:x.start||"",end:x.end||"",pauses:x.pauses||[],inCycle:x.inCycle===true});
 return normal(a)!==normal(b);
}
function simSavedHasChanges(saved){
 if(!saved||typeof saved!=="object")return false;
 const baseline=saved.baseline,current=saved.current;
 if(!baseline||!current)return false;
 return simStateHasChanges(baseline,current)||simRecoveryHasChanges(saved.recoveryBaseline||saved.recoveryBaselineState,saved.recovery);
}
function simRenderChanged(){
 const box=document.getElementById("simChangesList");if(!box||!simulationState.baseline)return;
 const current=simulationState.current||simReadState(),rows=[];
 const labels={
  simCycles:"Ciclos efectivos",simObservedCycle:"Ciclo observado",simActionsDx:"Acciones DX",simActionsIx:"Acciones IX",
  simInterruptionsDx:"Interrupciones DX",simInterruptionsIx:"Interrupciones IX",simForceMode:"Unidad de fuerza",
  simForceDx34:"Fuerza DX Borg 3–4",simForceDx57:"Fuerza DX Borg 5–7",simForceDx810:"Fuerza DX Borg 8–10",
  simForceIx34:"Fuerza IX Borg 3–4",simForceIx57:"Fuerza IX Borg 5–7",simForceIx810:"Fuerza IX Borg 8–10",
  simShoulderAngleDx:"Ángulo hombro DX",simShoulderTimeDx:"Tiempo hombro DX",simShoulderPctInputDx:"% hombro DX",simShoulderAngleIx:"Ángulo hombro IX",simShoulderTimeIx:"Tiempo hombro IX",simShoulderPctInputIx:"% hombro IX",
  simElbowAngleDx:"Ángulo codo DX",simElbowTimeDx:"Tiempo codo DX",simElbowPctInputDx:"% codo DX",simElbowAngleIx:"Ángulo codo IX",simElbowTimeIx:"Tiempo codo IX",simElbowPctInputIx:"% codo IX",
  simWristAngleDx:"Ángulo muñeca DX",simWristTimeDx:"Tiempo muñeca DX",simWristPctInputDx:"% muñeca DX",simWristAngleIx:"Ángulo muñeca IX",simWristTimeIx:"Tiempo muñeca IX",simWristPctInputIx:"% muñeca IX",
  simHandMode:"Unidad mano-dedo",
  simStereoHalfDx:"Movimientos repetitivos > mitad DX",simStereoHalfIx:"Movimientos repetitivos > mitad IX",
  simStereoCycle815Dx:"Ciclo 8–15 s DX",simStereoCycle815Ix:"Ciclo 8–15 s IX",
  simStereoStaticDx:"Postura estática >50 % DX",simStereoStaticIx:"Postura estática >50 % IX",
  simStereoAlmostDx:"Movimiento repetitivo casi todo el tiempo DX",simStereoAlmostIx:"Movimiento repetitivo casi todo el tiempo IX",
  simStereoCycle8Dx:"Ciclo <8 s DX",simStereoCycle8Ix:"Ciclo <8 s IX",
  simFingerTimeDx:"Tiempo un solo dedo DX",simFingerTimeIx:"Tiempo un solo dedo IX",simGripDx:"Agarre DX",simGripIx:"Agarre IX",simGripTimeDx:"Tiempo agarre DX",simGripTimeIx:"Tiempo agarre IX",
  simCompA:"Complementarios A",simCompB:"Complementarios B"
 };
 Object.keys(labels).forEach(id=>{
   const a=simulationState.baseline[id],b=current[id];
   if(a===undefined||b===undefined)return;
   if(String(a)!==String(b)){
     const el=document.getElementById(id),format=v=>el?.type==="checkbox"?(v?"Sí":"No"):String(v);
     rows.push("<div><strong>"+labels[id]+"</strong><span>"+escK(format(a))+" → "+escK(format(b))+"</span></div>");
   }
 });
 const recoveryBaseline=simulationState.recoveryBaseline, recoveryCurrent=simulationState.recoveryCurrent||simRecoveryState;
 if(recoveryBaseline){
   if(simRecoveryHasChanges(recoveryBaseline,recoveryCurrent))rows.push("<div><strong>Pausas y recuperación</strong><span>Se ha modificado el horario, las pausas o la recuperación dentro del ciclo</span></div>");
 }
 box.innerHTML=rows.length?rows.join(""):'<div class="placeholder">No se han realizado cambios.</div>';
}
function simRecoveryRenderInputs(){
 const inCycle=document.getElementById("simRecoveryInCycle");if(inCycle)inCycle.checked=simRecoveryState.inCycle===true;
 const tbody=document.getElementById("simRecoveryPausesBody");if(!tbody)return;
 const rows=simRecoveryState.pauses||[];
 tbody.innerHTML=rows.map((p,i)=>'<tr><td>'+(i+1)+'</td><td><select data-sim-recovery-type="'+i+'"><option value="pause" '+(p.type==="pause"?"selected":"")+'>Pausa habitual</option><option value="meal" '+(p.type==="meal"?"selected":"")+'>Comida</option></select></td><td><input type="time" data-sim-recovery-start="'+i+'" value="'+escK(p.start||"")+'"></td><td><input type="time" data-sim-recovery-end="'+i+'" value="'+escK(p.end||"")+'"></td><td><input type="checkbox" data-sim-recovery-habitual="'+i+'" '+(p.habitual!==false?"checked":"")+'></td><td><button type="button" class="toolbar-btn" data-sim-recovery-remove="'+i+'">Eliminar</button></td></tr>').join("")||'<tr><td colspan="6">No hay pausas añadidas.</td></tr>';
 tbody.querySelectorAll("[data-sim-recovery-type]").forEach(x=>x.onchange=()=>{simRecoveryState.pauses[Number(x.dataset.simRecoveryType)].type=x.value;dirty=true;simRecoveryCalculate();});
 tbody.querySelectorAll("[data-sim-recovery-start]").forEach(x=>x.onchange=()=>{simRecoveryState.pauses[Number(x.dataset.simRecoveryStart)].start=x.value;dirty=true;simRecoveryCalculate();});
 tbody.querySelectorAll("[data-sim-recovery-end]").forEach(x=>x.onchange=()=>{simRecoveryState.pauses[Number(x.dataset.simRecoveryEnd)].end=x.value;dirty=true;simRecoveryCalculate();});
 tbody.querySelectorAll("[data-sim-recovery-habitual]").forEach(x=>x.onchange=()=>{simRecoveryState.pauses[Number(x.dataset.simRecoveryHabitual)].habitual=x.checked;dirty=true;simRecoveryCalculate();});
 tbody.querySelectorAll("[data-sim-recovery-remove]").forEach(x=>x.onclick=()=>{simRecoveryState.pauses.splice(Number(x.dataset.simRecoveryRemove),1);dirty=true;simRecoveryRenderInputs();simRecoveryCalculate();});
}
function simRecoveryApplyStoredResult(){
 const domStart=document.getElementById("simRecoveryStart")?.value||simRecoveryState.start||"";
 const domEnd=document.getElementById("simRecoveryEnd")?.value||simRecoveryState.end||"";
 simRecoveryState.start=domStart;
 simRecoveryState.end=domEnd;
 let result=simRecoveryState.lastResult;
 if(!result?.valid&&domStart&&domEnd){
   result=calculateRecoverySchedule({...simRecoveryState,start:domStart,end:domEnd,minPause:8,pauses:(simRecoveryState.pauses||[]).map(p=>({...p}))});
   simRecoveryState.lastResult=result;
 }
 const tntr=Number.isFinite(simRecoveryState.initialTNTR)?simRecoveryState.initialTNTR:simActualTNTR();
 const shift=Number.isFinite(simRecoveryState.initialShiftDuration)?simRecoveryState.initialShiftDuration:shiftBaseMinutes();
 const nonRep=Number.isFinite(simRecoveryState.initialNonRep)?simRecoveryState.initialNonRep:n("noRepetitivo");
 simSet("simTNTR",fmt(tntr,1));
 simSetText("simShiftDuration",fmt(shift,1));
 simSetText("simNonRep",fmt(nonRep,1));
 if(simRecoveryState.inCycle){
   simSetText("simRecoveryScheduleHours",fmt(0,1));
   simSetText("simRecoveryScheduleFactor",fmt(1,3));
 }else if(result?.valid){
   simSetText("simRecoveryScheduleHours",fmt(result.hours,1));
   simSetText("simRecoveryScheduleFactor",fmt(recoveryMultiplier(result.hours),3));
 }else{
   simSetText("simRecoveryScheduleHours","—");
   simSetText("simRecoveryScheduleFactor","—");
 }
 simSetText("simDurationScheduleFactor",fmt(durationMultiplier(tntr),3));
 const detail=document.getElementById("simRecoveryScheduleDetail");
 if(detail){
   if(simRecoveryState.inCycle){
     detail.innerHTML='<div class="notice">Recuperación dentro del ciclo: multiplicador 1,00.</div>';
   }else if(result?.valid){
     const meal=result.meal?"Comida válida: "+recoveryMinutesToTime(recoveryTimeToMinutes(domStart)+result.meal.start)+"–"+recoveryMinutesToTime(recoveryTimeToMinutes(domStart)+result.meal.end)+" ("+fmt(result.meal.duration,0)+" min).":"No hay comida ≥30 min; cualquier comida corta se trata como pausa.";
     detail.innerHTML='<div class="notice"><strong>Datos iniciales del estudio.</strong> '+meal+'</div>';
   }else{
     detail.innerHTML='<div class="placeholder">'+escK(result?.reason||"No hay un cálculo de recuperación válido en el estudio original.")+'</div>';
   }
 }
 simulationState.recoveryCurrent=JSON.parse(JSON.stringify(simRecoveryState));
 simCalculate();
}
function simRecoveryCalculate(){
 simRecoveryState.start=document.getElementById("simRecoveryStart")?.value||"";
 simRecoveryState.end=document.getElementById("simRecoveryEnd")?.value||"";
 simRecoveryState.minPause=8;
 simRecoveryState.inherited=false;
 const result=calculateRecoverySchedule(simRecoveryState);
 simRecoveryState.lastResult=result;
 simulationState.recoveryCurrent=JSON.parse(JSON.stringify(simRecoveryState));
 let tntr=simActualTNTR();
 if(result.valid){
   const primary=result.meal;
   const validPauses=(result.pauses||[]).filter(p=>p.habitual&&p.duration>=8&&p.start>=0&&p.end<=result.duration);
   const pauseMinutes=validPauses.filter(p=>!primary||p.id!==primary.id).reduce((s,p)=>s+p.duration,0);
   const mealMinutes=primary?primary.duration:0;
   const nonRep=n("noRepetitivo");
   tntr=Math.max(0,result.duration-pauseMinutes-mealMinutes-nonRep);
   simSet("simTNTR",fmt(tntr,1));
   simSetText("simShiftDuration",fmt(result.duration,1));
   simSetText("simNonRep",fmt(nonRep,1));
 }else{
   simSet("simTNTR",fmt(simActualTNTR(),1));
   simSetText("simShiftDuration","—");
   simSetText("simNonRep",fmt(n("noRepetitivo"),1));
 }
 const hours=simRecoveryState.inCycle?0:result.valid?result.hours:null;
 simSetText("simRecoveryScheduleHours",Number.isFinite(hours)?fmt(hours,1):"—");
 simSetText("simRecoveryScheduleFactor",Number.isFinite(hours)?fmt(recoveryMultiplier(hours),3):"—");
 simSetText("simDurationScheduleFactor",fmt(durationMultiplier(tntr),3));
 const detail=document.getElementById("simRecoveryScheduleDetail");
 if(detail)detail.innerHTML=simRecoveryState.inCycle?'<div class="notice">Recuperación dentro del ciclo: multiplicador 1,00.</div>':result.valid?'':'<div class="placeholder">'+escK(result.reason||"Indique inicio y fin del turno.")+'</div>';
 simCalculate();
}
function simRecoveryInitFromStudy(){
 const sourceStart=recoveryState.start||form.elements.horaInicio?.value||"";
 const sourceEnd=recoveryState.end||form.elements.horaFin?.value||"";
 const sourcePauses=(recoveryState.pauses||[]).map(p=>({...p}));
 const calculatedSource=sourceStart&&sourceEnd?calculateRecoverySchedule({...recoveryState,start:sourceStart,end:sourceEnd,minPause:8,pauses:sourcePauses}):null;
 const sourceResult=recoveryState.lastResult?.valid?simClone(recoveryState.lastResult):(calculatedSource||recoveryState.lastResult||null);
 simRecoveryState={
   start:sourceStart,
   end:sourceEnd,
   minPause:8,
   pauses:sourcePauses,
   inCycle:!!form.elements.recoveryInCycle?.checked,
   mealId:recoveryState.mealId??null,
   lastResult:sourceResult,
   inherited:true,
   initialTNTR:simActualTNTR(),
   initialShiftDuration:shiftBaseMinutes(),
   initialNonRep:n("noRepetitivo")
 };
 simSet("simRecoveryStart",simRecoveryState.start);
 simSet("simRecoveryEnd",simRecoveryState.end);
 simRecoveryRenderInputs();
 simRecoveryApplyStoredResult();
}
function simRecoveryInit(){
 const inCycle=document.getElementById("simRecoveryInCycle");
 inCycle?.addEventListener("change",()=>{simRecoveryState.inCycle=inCycle.checked;dirty=true;simRecoveryCalculate()});
 const add=document.getElementById("simAddRecoveryPauseBtn");
 document.getElementById("simRecoveryStart")?.addEventListener("change",()=>{simRecoveryState.start=document.getElementById("simRecoveryStart").value;dirty=true;simRecoveryCalculate();});
 document.getElementById("simRecoveryEnd")?.addEventListener("change",()=>{simRecoveryState.end=document.getElementById("simRecoveryEnd").value;dirty=true;simRecoveryCalculate();});
 add?.addEventListener("click",()=>{simRecoveryState.pauses.push({id:"sim_pause_"+Date.now().toString(36),type:"pause",start:"",end:"",habitual:true,label:""});dirty=true;simRecoveryRenderInputs();simRecoveryCalculate();});
 document.getElementById("simCloseRecoveryBtn")?.addEventListener("click",()=>window.OCRA_Navigation?.closeSimulationRecovery?.());
 simRecoveryInitFromStudy();
}
function initSimulation(){
 const root=document.querySelector('[data-screen="16"]');if(!root)return;
 document.getElementById("simOpenRecoveryBtn")?.addEventListener("click",()=>window.OCRA_Navigation?.showSimulationRecovery?.());
 simRenderStereoReasons("Dx","dx");simRenderStereoReasons("Ix","ix");
 const handModeEl=document.getElementById("simHandMode");if(handModeEl){handModeEl.dataset.prevMode=handModeEl.value||"segundos";handModeEl.addEventListener("change",()=>{const from=handModeEl.dataset.prevMode||"segundos",to=simHandMode();convertSimHandMode(from,to);handModeEl.dataset.prevMode=to;updateSimHandModeUI();["Dx","Ix"].forEach(side=>validateSimHandExposure(side,"simGripTime"+side,Math.max(0,simNum("simTNTR"))));dirty=true;simCalculate();simRenderChanged();});updateSimHandModeUI()}
 const events=simControlIds().map(id=>document.getElementById(id)).filter(el=>el&&!el.matches("[data-sim-stereo-reason]")&&el.id!=="simHandMode");
 events.forEach(el=>el.addEventListener("input",e=>{const tntr=Math.max(0,simNum("simTNTR"));if(/^sim(FingerTime|GripTime)(Dx|Ix)$/.test(e.target.id)){const m=e.target.id.match(/(Dx|Ix)$/);validateSimHandExposure(m[1],e.target.id,tntr)}simSyncPostureField(e.target.id);dirty=true;simCalculate();}));
 events.forEach(el=>el.addEventListener("change",e=>{const tntr=Math.max(0,simNum("simTNTR"));if(/^sim(FingerTime|GripTime)(Dx|Ix)$/.test(e.target.id)){const m=e.target.id.match(/(Dx|Ix)$/);validateSimHandExposure(m[1],e.target.id,tntr)}simSyncPostureField(e.target.id);dirty=true;simCalculate();}));
 root.addEventListener("change",e=>{if(!e.target.matches("[data-sim-stereo-reason]"))return;dirty=true;simCalculate();simRenderChanged();});
 document.getElementById("simResetBtn")?.addEventListener("click",()=>{
   if(simulationState.baseline){
     simWriteState(simulationState.baseline);
     if(simulationState.recoveryBaseline){
       simRecoveryState=JSON.parse(JSON.stringify(simulationState.recoveryBaseline));
       simSet("simRecoveryStart",simRecoveryState.start||"");
       simSet("simRecoveryEnd",simRecoveryState.end||"");
       simRecoveryRenderInputs();
       if(simRecoveryState.inherited)simRecoveryApplyStoredResult();else simRecoveryCalculate();
     }
     simulationState.current=simClone(simulationState.baseline);
     simulationState.recoveryCurrent=JSON.parse(JSON.stringify(simRecoveryState));
     dirty=true;
     simRenderChanged();
     simCalculate();
   }
 });
 simSetInitialComplementaryOptions();
 simSetInitialFromStudy();
 simInitialisePosturePercentages();
 simRecoveryInit();
 simulationState.baseline=simClone(simReadState());
 simulationState.current=simClone(simulationState.baseline);
 simulationState.recoveryBaseline=JSON.parse(JSON.stringify(simRecoveryState));
 simulationState.recoveryCurrent=JSON.parse(JSON.stringify(simRecoveryState));
 simRenderChanged();
 simCalculate();
}

// Reglas de cumplimentación del estudio; independientes de las fórmulas OCRA.
// Cumplimentación postural por articulación, extremidad y fuente seleccionada.
function studyPostureIssues(){
 const issues=[],p=ensureManualPosture(),duration=kManualDuration();
 const sections={shoulder:["10","Hombro"],elbow:["11","Codo"],wrist:["12","Muñeca"]};
 for(const [kind,[screen,label]] of Object.entries(sections)){
   for(const side of ["right","left"]){
     const name=label+" · "+(side==="right"?"derecha":"izquierda");
     const add=message=>issues.push({screen,label:name+": "+message});
     const entry=p[kind][side];
     if(entry.source==="manual"){
       const value=entry.flex,mode=p.modes[kind];
       if(value===null||value===undefined||value===""){add("tiempo de exposición pendiente");continue}
       if(!Number.isFinite(value)||value<0){add("tiempo de exposición no válido");continue}
       if(mode==="porcentaje"){if(value>100)add("exposición superior al 100 %")}
       else if(value>0&&duration<=0)add("falta un periodo de referencia válido");
       else if(value>duration+1e-8)add("exposición superior al periodo de referencia");
     }else{
       if(kKinoveaAvailability(kind,side).state!=="ready"){add("Kinovea no evaluable; revise los marcadores o introduzca el dato manualmente");continue}
       const exposure=kForcedExposure(kind,side);
       if(exposure.pendingCaptureSide){add("indique hacia dónde mira la persona");continue}
       if(!exposure.ds||!(exposure.duration>0)||!Number.isFinite(exposure.pct)||exposure.pct<0||exposure.pct>100)add("exposición Kinovea no válida");
     }
   }
 }
 return issues;
}
function refreshStudyGate(){
 const issues=studyRequiredIssues();
 if(issues.length&&simulationState.initialised)simulationState={baseline:null,current:null,initialised:false};
 const screens=[...document.querySelectorAll(".screen:not(.simulation-recovery-screen)")];
 for(const screen of screens.filter(el=>["15","16"].includes(el.dataset.screen)||el.id==="ocraReportTablesScreen")){
   let panel=screen.querySelector("[data-ocra-study-gate]");
   if(!panel){panel=document.createElement("div");panel.dataset.ocraStudyGate="";panel.className="notice";panel.setAttribute("role","status");const heading=screen.querySelector(".screen-title");if(heading)heading.after(panel);else screen.prepend(panel)}
   panel.replaceChildren();
   panel.hidden=!issues.length;
   for(const child of [...screen.children]){
     if(child===panel||child.classList.contains("screen-title"))continue;
     if(issues.length){if(!child.hidden){child.dataset.ocraGateHidden="1";child.hidden=true;child.style.setProperty("display","none","important")}}
     else if(child.dataset.ocraGateHidden){child.hidden=false;child.style.removeProperty("display");delete child.dataset.ocraGateHidden}
   }
   if(!issues.length)continue;
   const title=document.createElement("strong");title.textContent="Complete los datos pendientes";panel.append(title);
   const list=document.createElement("ul");
   for(const issue of issues){
     const li=document.createElement("li"),button=document.createElement("button");
     button.type="button";button.className="toolbar-btn";button.textContent=issue.label;
     button.addEventListener("click",()=>{const index=screens.findIndex(el=>el.dataset.screen===issue.screen);if(index>=0)window.OCRA_Navigation.show(index)});
     li.append(button);list.append(li);
   }
   panel.append(list);
 }
}
function studyRequiredIssues(){
 const issues=[];
 const field=name=>form.elements[name];
 const present=name=>String(field(name)?.value??"").trim()!=="";
 const number=(name,min=0)=>present(name)&&Number.isFinite(Number(field(name).value))&&Number(field(name).value)>=min;
 const add=(screen,label)=>issues.push({screen,label});
 const requireNumber=(screen,name,label,min=0)=>{if(!number(name,min))add(screen,label)};
 const start=present("horaInicio"),end=present("horaFin");
 if(start||end){if(!start||!end||field("horaInicio").value===field("horaFin").value||shiftSpanMinutes()<=0)add("1","Horario de inicio y fin válido")}
 else if(!(number("turnoEfectivoManual",1)||number("turnoOficial",1)))add("1","Duración del turno");
 requireNumber("1","noRepetitivo","Tiempo de trabajo no repetitivo");
 if(!field("recoveryReviewed")?.checked)add("1","Confirmar revisión de recuperación y pausas");
 const intervals=[],shiftStart=recoveryTimeToMinutes(field("horaInicio")?.value),span=shiftSpanMinutes();
 for(const [i,p] of (recoveryState.pauses||[]).entries()){
   const a=recoveryTimeToMinutes(p.start),b=recoveryTimeToMinutes(p.end);
   if(a===null||b===null||a===b||shiftStart===null||!span){add("1","Horario de pausa "+(i+1));continue}
   const from=(a-shiftStart+1440)%1440,to=from+(b-a+1440)%1440;
   if(to>span||intervals.some(x=>from<x.to&&to>x.from))add("1","Pausa fuera de jornada o solapada "+(i+1));
   intervals.push({from,to});
 }
 if(studyNetMinutes()<=0)add("3","Tiempo neto de trabajo repetitivo superior a cero");
 if(!(studyCycleSeconds()>0))add("3","Tiempo de ciclo válido");
 if(!(number("ciclosEfectivos",1)||number("cicloObservado",0.000001)))add("3","Ciclos efectivos o tiempo de ciclo observado");
 for(const prefix of ["dx","ix"]){
   const side=prefix==="dx"?"derecha":"izquierda";
   requireNumber("6",prefix+"Acciones","Acciones técnicas · "+side);
   if(number(prefix+"Acciones")&&n(prefix+"Acciones")>0&&studyCycleSeconds()>0&&n(prefix+"Acciones")*60/studyCycleSeconds()>=37.5&&!["si","no"].includes(field(prefix+"Interrupciones")?.value))add("6","Breves interrupciones · "+side);
   const selected=["CycleOver15","Cycle815","Cycle8","Half","Almost"].some(key=>field(prefix+"Stereo"+key)?.checked);
   if(!selected&&!field(prefix+"StereoReviewed")?.checked)add("6","Estereotipia · "+side);
   for(const [key,label] of [["34","3–4"],["57","5–7"],["810","8–10"]])requireNumber("7",prefix+"Fuerza"+key,"Borg "+label+" · "+side);
   const forceTotal=["34","57","810"].reduce((sum,key)=>sum+n(prefix+"Fuerza"+key),0);
   const forceLimit=field("fuerzaModo")?.value==="porcentaje"?100:studyCycleSeconds();
   if(forceTotal>forceLimit+1e-8)add("7","Tiempo total de fuerza superior al periodo de referencia · "+side);
   const grip=field(prefix+"ManoAgarre")?.value;
   if(!grip)add("12","Tipo de agarre · "+side);
   if(grip&&grip!=="none")requireNumber("12",prefix+"ManoTiempo","Tiempo de agarre · "+side);
   requireNumber("12",prefix+"ManoDedoTiempo","Tiempo de uso de un dedo · "+side);
 }
 for(const key of ["A","B"])if(!form.querySelector('[name="comp'+key+'"]:checked'))add("14","Factores complementarios "+key);
 for(const side of ["right","left"])for(const message of manualExposureIssue(side))if(message.startsWith("Mano-dedo"))add("12",message+" · "+(side==="right"?"derecha":"izquierda"));
 return issues.concat(studyPostureIssues());
}
function initCore(){
["dx","ix"].forEach(prefix=>{
 const none=form.elements[prefix+"StereoReviewed"];
 if(!none)return;
 const factors=["CycleOver15","Cycle815","Cycle8","Half","Almost"].map(key=>form.elements[prefix+"Stereo"+key]).filter(Boolean);
 none.addEventListener("change",()=>{if(none.checked)factors.forEach(el=>el.checked=false);markDirty()});
 factors.forEach(el=>el.addEventListener("change",()=>{if(el.checked)none.checked=false;markDirty()}));
});
document.querySelectorAll("[data-ocra-zero-force]").forEach(button=>button.addEventListener("click",()=>{
 const prefix=button.dataset.ocraZeroForce;
 ["Fuerza34","Fuerza57","Fuerza810"].forEach(key=>{form.elements[prefix+key].value="0"});
 markDirty();
}));
["dx","ix"].forEach(prefix=>{
 const grip=form.elements[prefix+"ManoAgarre"];
 grip?.addEventListener("change",()=>{
   if(grip.value==="none")form.elements[prefix+"ManoTiempo"].value="0";
   markDirty();
 });
});
initRecoverySchedule();
initForceInputMode();
initHandInputMode();
initPostureStudyMode();
kRenderAnalyses();

fields.forEach(f=>{f.addEventListener("input",markDirty);f.addEventListener("change",markDirty)});
document.getElementById("homeBtn").addEventListener("click",()=>{if(!dirty||confirm("¿Volver a modalidades? Se perderán los cambios sin guardar.")){dirty=false;location.href="../"}});
document.getElementById("saveBtn").addEventListener("click",async()=>{const d=values(),json=JSON.stringify(d,null,2),blob=new Blob([json],{type:"application/json"});try{if(window.showSaveFilePicker){const handle=await window.showSaveFilePicker({suggestedName:"estudio-ocra.json",types:[{description:"Estudio OCRA",accept:{"application/json":[".json"]}}]});const writable=await handle.createWritable();await writable.write(blob);await writable.close();dirty=false;status.textContent="Estudio guardado correctamente en la ubicación seleccionada.";}else{const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="estudio-ocra.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);dirty=false;status.textContent="Estudio guardado. El navegador ha utilizado su carpeta de descargas predeterminada.";}}catch(error){if(error?.name==="AbortError"){status.textContent="Guardado cancelado. El estudio no se ha modificado.";return}console.error("OCRA save:",error);status.textContent="No se ha podido guardar el estudio.";}});
document.getElementById("loadBtn").addEventListener("click",()=>{if(!dirty||confirm("¿Cargar otro estudio? Se perderán los cambios sin guardar."))fileInput.click()});
fileInput.addEventListener("change",async()=>{const file=fileInput.files[0];if(!file)return;try{apply(JSON.parse(await file.text()))}catch(e){status.textContent="No se ha podido cargar el estudio. El archivo no tiene un formato OCRA válido."}fileInput.value=""});
document.getElementById("newBtn").addEventListener("click",()=>{if(dirty&&!confirm("¿Crear un estudio nuevo? Se perderán los datos no guardados."))return;form.reset();kinoveaState={jsonFiles:[],dataSets:[],data:null,mapping:{},range:{mode:"all",start:0,end:0,cycles:1}};recoveryState={method:"schedule",start:"",end:"",minPause:8,pauses:[],mealId:null,lastResult:null};simulationState={baseline:null,current:null,initialised:false};simRecoveryState={start:"",end:"",minPause:8,pauses:[],lastResult:null};ensureManualPosture();recoveryRenderInputs();recoveryCalculateAndRender();renderKinovea();safeCalculate();dirty=false;status.textContent="Nuevo estudio iniciado.";window.OCRA_Navigation.show(0);});
document.getElementById("simulationBtn")?.addEventListener("click",()=>{window.OCRA_Navigation?.showSimulation?.()});
["wordTablesBtn","resultsWordTablesBtn","simulationWordTablesBtn"].forEach(id=>document.getElementById(id)?.addEventListener("click",()=>{renderWordTables();window.OCRA_Navigation?.showReportTables?.()}));
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue=true}});


}

function initKinovea(){
addKinoveaFileInput();
bindKinovea();
renderKinovea();
}

function ocraReportText(id){
 const el=document.getElementById(id);
 return String(el?.textContent||"—").trim()||"—";
}
function ocraReportNumber(id){
 const v=Number(String(ocraReportText(id)).replace(",","."));
 return Number.isFinite(v)?v:NaN;
}
function ocraReportEsc(value){
 return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function ocraReportRows(rows){
 return rows.map(r=>'<tr class="'+(r[3]||"")+'"><td>'+ocraReportEsc(r[0])+'</td><td class="'+(r[4]||"")+'">'+ocraReportEsc(r[1])+'</td><td class="'+(r[5]||"")+'">'+ocraReportEsc(r[2])+'</td></tr>').join("");
}
function ocraReportTable(title,rows){
 return '<div class="report-table-block"><h3>'+ocraReportEsc(title)+'</h3><table class="ocra-report-table"><thead><tr><th>Factor / resultado</th><th>Derecha (DX)</th><th>Izquierda (IX)</th></tr></thead><tbody>'+ocraReportRows(rows)+'</tbody></table><div class="report-table-actions"><button type="button" class="toolbar-btn copy-report-table">Copiar tabla para Word</button></div></div>';
}
function ocraStudyReportRows(){
 return [
  ["Frecuencia",ocraReportText("finalFreqDx"),ocraReportText("finalFreqIx")],
  ["Acciones/min",ocraReportText("finalFreqActionsDx"),ocraReportText("finalFreqActionsIx")],
  ["Fuerza",ocraReportText("finalForceDx"),ocraReportText("finalForceIx")],
  ["Borg 3–4",ocraReportText("finalForce34Dx"),ocraReportText("finalForce34Ix")],
  ["Borg 5–7",ocraReportText("finalForce57Dx"),ocraReportText("finalForce57Ix")],
  ["Borg 8–10",ocraReportText("finalForce810Dx"),ocraReportText("finalForce810Ix")],
  ["Postura + estereotipia",ocraReportText("finalPostureDx"),ocraReportText("finalPostureIx")],
  ["Hombro",ocraReportText("finalShoulderDx"),ocraReportText("finalShoulderIx")],
  ["Codo",ocraReportText("finalElbowDx"),ocraReportText("finalElbowIx")],
  ["Muñeca",ocraReportText("finalWristDx"),ocraReportText("finalWristIx")],
  ["Mano-dedo",ocraReportText("finalHandDx"),ocraReportText("finalHandIx")],
  ["· Agarre",ocraReportText("finalHandGripDx"),ocraReportText("finalHandGripIx")],
  ["· Un solo dedo",ocraReportText("finalHandFingerDx"),ocraReportText("finalHandFingerIx")],
  ["Estereotipia",ocraReportText("finalStereoDx"),ocraReportText("finalStereoIx")],
  ["Complementarios",ocraReportText("finalCompDx"),ocraReportText("finalCompIx")],
  ["· Bloque A",ocraReportText("finalCompADx"),ocraReportText("finalCompAIx")],
  ["· Bloque B",ocraReportText("finalCompBDx"),ocraReportText("finalCompBIx")],
  ["Suma de factores",ocraReportText("finalBaseDx"),ocraReportText("finalBaseIx")],
  ["Factor de recuperación",ocraReportText("finalRecDx"),ocraReportText("finalRecIx")],
  ["Factor de duración",ocraReportText("finalDurDx"),ocraReportText("finalDurIx")],
  ["Índice OCRA",ocraReportText("resultadoFinalDx"),ocraReportText("resultadoFinalIx"),"report-total-row","risk-fill "+reportRiskClass("clasificacionDx"),"risk-fill "+reportRiskClass("clasificacionIx")],
  ["Clasificación",ocraReportText("clasificacionDx"),ocraReportText("clasificacionIx"),"report-total-row","risk-fill "+reportRiskClass("clasificacionDx"),"risk-fill "+reportRiskClass("clasificacionIx")],
  ["Probabilidad estimada de TME",ocraReportText("tmeProbabilityDx"),ocraReportText("tmeProbabilityIx")]
 ];
}
function ocraSimulationReportRows(){
 const tntr=Math.max(0,simNum("simTNTR"));
 const dxPost=simPostureSide("right",tntr),ixPost=simPostureSide("left",tntr);
 const compA=Number(document.getElementById("simCompA")?.selectedOptions[0]?.dataset.score)||0;
 const compB=Number(document.getElementById("simCompB")?.selectedOptions[0]?.dataset.score)||0;
 const comp=compA+compB;
 const dxBase=ocraReportNumber("simFreqDx")+ocraReportNumber("simForceResultDx")+ocraReportNumber("simPostureDx")+comp;
 const ixBase=ocraReportNumber("simFreqIx")+ocraReportNumber("simForceResultIx")+ocraReportNumber("simPostureIx")+comp;
 return [
  ["Frecuencia",ocraReportText("simFreqDx"),ocraReportText("simFreqIx")],
  ["Fuerza",ocraReportText("simForceResultDx"),ocraReportText("simForceResultIx")],
  ["Postura + estereotipia",ocraReportText("simPostureDx"),ocraReportText("simPostureIx")],
  ["Hombro",fmt(dxPost.shoulder,2),fmt(ixPost.shoulder,2)],
  ["Codo",fmt(dxPost.elbow,2),fmt(ixPost.elbow,2)],
  ["Muñeca",fmt(dxPost.wrist,2),fmt(ixPost.wrist,2)],
  ["Mano-dedo",ocraReportText("simHandScoreDx"),ocraReportText("simHandScoreIx")],
  ["· Agarre",ocraReportText("simGripScoreDx"),ocraReportText("simGripScoreIx")],
  ["· Un solo dedo",ocraReportText("simFingerScoreDx"),ocraReportText("simFingerScoreIx")],
  ["Estereotipia",ocraReportText("simStereoScoreDx"),ocraReportText("simStereoScoreIx")],
  ["Complementarios",fmt(comp,2),fmt(comp,2)],
  ["· Bloque A",fmt(compA,2),fmt(compA,2)],
  ["· Bloque B",fmt(compB,2),fmt(compB,2)],
  ["Suma de factores",fmt(dxBase,2),fmt(ixBase,2)],
  ["Factor de recuperación",ocraReportText("simRecoveryFactor"),ocraReportText("simRecoveryFactor")],
  ["Factor de duración",ocraReportText("simDurationFactor"),ocraReportText("simDurationFactor")],
  ["Índice OCRA",ocraReportText("simResultDx"),ocraReportText("simResultIx"),"report-total-row","risk-fill "+reportRiskClass("simClassificationDx"),"risk-fill "+reportRiskClass("simClassificationIx")],
  ["Clasificación",ocraReportText("simClassificationDx"),ocraReportText("simClassificationIx"),"report-total-row","risk-fill "+reportRiskClass("simClassificationDx"),"risk-fill "+reportRiskClass("simClassificationIx")],
  ["Probabilidad estimada de TME",ocraReportText("simTmeProbabilityDx"),ocraReportText("simTmeProbabilityIx")]
 ];
}
function ocraInlineComputedStyle(el){
 const cs=window.getComputedStyle(el),props=["background-color","color","font-family","font-size","font-weight","font-style","text-align","vertical-align","border","border-top","border-right","border-bottom","border-left","padding","width","line-height","white-space"];
 return props.map(p=>p+":"+cs.getPropertyValue(p)+";").join("");
}
function ocraTableToWordHtml(table){
 const clone=table.cloneNode(true);
 clone.setAttribute("border","0");
 clone.setAttribute("cellpadding","0");
 clone.setAttribute("cellspacing","0");
 clone.setAttribute("width","100%");
 clone.style.cssText="width:100%;border-collapse:collapse;border-spacing:0;mso-table-lspace:0pt;mso-table-rspace:0pt;font-family:Arial,sans-serif;font-size:10pt;color:#000;background:#fff;";
 clone.querySelectorAll("tr").forEach(row=>{
   row.style.cssText="page-break-inside:avoid;mso-yfti-irow:0;font-family:Arial,sans-serif;font-size:10pt;height:auto;mso-height-source:auto;";
 });
 clone.querySelectorAll("th,td").forEach(cell=>{
   const isHeader=cell.tagName==="TH";
   const classes=[...cell.classList];
   let bg="#FFFFFF",color=isHeader?"#759CBF":"#000000";
   if(classes.includes("green")){bg="#00B050";color="#FFFFFF"}
   else if(classes.includes("yellow")){bg="#FFFF00";color="#000000"}
   else if(classes.includes("light-red")){bg="#F4CCCC";color="#000000"}
   else if(classes.includes("red")){bg="#FF0000";color="#FFFFFF"}
   else if(classes.includes("purple")){bg="#7030A0";color="#FFFFFF"}
   cell.setAttribute("bgcolor",bg);
   cell.setAttribute("valign","middle");
   cell.style.cssText=[
     "font-family:Arial,sans-serif",
     "font-size:10pt",
     "mso-ansi-font-size:10pt",
     "mso-bidi-font-size:10pt",
     "line-height:10.5pt",
     "mso-line-height-rule:exactly",
     "color:"+color,
     "background-color:"+bg,
     "mso-pattern:"+bg+" auto",
     "border:0.5pt solid #759CBF",
     "padding:1.5pt 4pt",
     "mso-padding-alt:1.5pt 4pt 1.5pt 4pt",
     "vertical-align:middle",
     "text-align:left",
     "font-weight:"+(isHeader||classes.includes("report-total-row")||classes.includes("risk-fill")?"700":"400")
   ].join(";")+";";
 });
 clone.querySelectorAll("thead th").forEach(cell=>{
   cell.setAttribute("bgcolor","#FFFFFF");cell.style.backgroundColor="#FFFFFF";cell.style.color="#759CBF";cell.style.fontWeight="700";
 });
 clone.querySelectorAll("tbody td:first-child").forEach(cell=>{
   cell.setAttribute("bgcolor","#FFFFFF");cell.style.backgroundColor="#FFFFFF";cell.style.color="#759CBF";cell.style.fontWeight="700";
 });
 clone.querySelectorAll("td.risk-fill").forEach(cell=>{
   let bg="#FFFFFF",fg="#000000";
   if(cell.classList.contains("green")){bg="#00B050";fg="#FFFFFF"}
   else if(cell.classList.contains("yellow")){bg="#FFFF00";fg="#000000"}
   else if(cell.classList.contains("light-red")){bg="#F4CCCC";fg="#000000"}
   else if(cell.classList.contains("red")){bg="#FF0000";fg="#FFFFFF"}
   else if(cell.classList.contains("purple")){bg="#7030A0";fg="#FFFFFF"}
   cell.setAttribute("bgcolor",bg);
   cell.style.backgroundColor=bg;
   cell.style.color=fg;
   cell.style.fontFamily="Arial, sans-serif";
   cell.style.fontSize="10pt";
   cell.style.fontWeight="700";
   cell.style.textAlign="center";
   cell.style.setProperty("mso-pattern",bg+" auto");
   cell.style.setProperty("mso-ansi-font-size","10pt");
   cell.style.setProperty("mso-bidi-font-size","10pt");
 });
 return '<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style><!--@page{size:A4;margin:1.5cm;}body,table,thead,tbody,tr,th,td,p,span{font-family:Arial,sans-serif!important;font-size:10pt!important;mso-ansi-font-size:10pt;mso-bidi-font-size:10pt;}body{margin:0;}table{border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;width:100%;}tr{page-break-inside:avoid;height:auto;mso-height-source:auto;}th,td{padding:1.5pt 4pt!important;line-height:10.5pt!important;mso-line-height-rule:exactly;}p{margin:0!important;mso-margin-top-alt:0;mso-margin-bottom-alt:0;line-height:10.5pt!important;mso-line-height-rule:exactly;}--></style></head><body style="font-family:Arial,sans-serif;font-size:10pt;mso-ansi-font-size:10pt;mso-bidi-font-size:10pt;background:#fff;margin:0;">'+clone.outerHTML+'</body></html>';
}
async function copyOCRAReportTable(button){
 const table=button.closest(".report-table-block")?.querySelector(".ocra-report-table");if(!table)return;
 const html=ocraTableToWordHtml(table),text=table.innerText;
 const done=()=>{const old=button.textContent;button.textContent="✓ Tabla copiada";setTimeout(()=>button.textContent=old,1800)};
 const fallback=()=>{const holder=document.createElement("div");holder.contentEditable="true";holder.style.position="fixed";holder.style.left="-9999px";holder.innerHTML=html;document.body.appendChild(holder);const range=document.createRange();range.selectNodeContents(holder);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);document.execCommand("copy");sel.removeAllRanges();holder.remove();done()};
 try{
  if(navigator.clipboard&&window.ClipboardItem)await navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([html],{type:"text/html"}),"text/plain":new Blob([text],{type:"text/plain"})})]).then(done).catch(fallback);
  else fallback();
 }catch(e){fallback()}
}
function ocraRiskSummaryTable(title,dxIndexId,ixIndexId,dxClassId,ixClassId,dxTmeId,ixTmeId){
 const dxClass=reportRiskClass(dxClassId),ixClass=reportRiskClass(ixClassId);
 return '<div class="report-table-block ocra-risk-summary-block"><h3>'+ocraReportEsc(title)+'</h3><table class="ocra-report-table ocra-risk-summary-table"><thead><tr><th>ÍNDICE DE RIESGO CHECK LIST OCRA</th><th>IR</th><th>NIVEL DE RIESGO</th><th>PROB. ESTIMADA TME</th></tr></thead><tbody>'+
   '<tr><td class="risk-summary-label">EXTREMIDAD DERECHA</td><td class="risk-summary-ir">'+ocraReportEsc(ocraReportText(dxIndexId))+'</td><td class="risk-fill '+dxClass+'">'+ocraReportEsc(ocraReportText(dxClassId))+'</td><td>'+ocraReportEsc(ocraReportText(dxTmeId))+'</td></tr>'+
   '<tr><td class="risk-summary-label">EXTREMIDAD IZQUIERDA</td><td class="risk-summary-ir">'+ocraReportEsc(ocraReportText(ixIndexId))+'</td><td class="risk-fill '+ixClass+'">'+ocraReportEsc(ocraReportText(ixClassId))+'</td><td>'+ocraReportEsc(ocraReportText(ixTmeId))+'</td></tr>'+
   '</tbody></table><div class="report-table-actions"><button type="button" class="toolbar-btn copy-report-table">Copiar tabla para Word</button></div></div>';
}
function ocraStudyRiskSummaryTable(){
 return ocraRiskSummaryTable("Resumen índice de riesgo OCRA · Evaluación","resultadoFinalDx","resultadoFinalIx","clasificacionDx","clasificacionIx","tmeProbabilityDx","tmeProbabilityIx");
}
function ocraSimulationRiskSummaryTable(){
 return ocraRiskSummaryTable("Resumen índice de riesgo OCRA · Simulación","simResultDx","simResultIx","simClassificationDx","simClassificationIx","simTmeProbabilityDx","simTmeProbabilityIx");
}
function renderWordTables(){
 const host=document.getElementById("ocraReportTables");if(!host)return;
 if(studyRequiredIssues().length){host.replaceChildren();return;}
 const selected=[...document.querySelectorAll("[data-ocra-report-table]")].filter(x=>x.checked).map(x=>x.dataset.ocraReportTable);
 const blocks=[];
 if(selected.includes("study"))blocks.push(ocraReportTable("Resultados de la evaluación OCRA",ocraStudyReportRows()));
 if(simulationState.initialised&&selected.includes("simulation"))blocks.push(ocraReportTable("Resultados de la simulación OCRA",ocraSimulationReportRows()));
 if(selected.includes("studyRiskSummary"))blocks.push(ocraStudyRiskSummaryTable());
 if(simulationState.initialised&&selected.includes("simulationRiskSummary"))blocks.push(ocraSimulationRiskSummaryTable());
 host.innerHTML=blocks.join("")||'<p class="report-tables-empty">Seleccione al menos una tabla.</p>';
 host.querySelectorAll(".copy-report-table").forEach(button=>button.addEventListener("click",()=>copyOCRAReportTable(button)));
}
function initWordTables(){
 document.querySelectorAll("[data-ocra-report-table]").forEach(input=>input.addEventListener("change",renderWordTables));
 document.getElementById("generateOCRAReportTables")?.addEventListener("click",renderWordTables);
 renderWordTables();
}
// Ayudas contextuales: interrogante circular y ventana emergente como MAPO.
let ocraHelpSerial=0;
function ocraOpenHelp(title,content,trigger){
 const dialog=document.createElement("dialog"),heading=document.createElement("h3");
 heading.id="ocraHelpTitle"+(++ocraHelpSerial);heading.textContent=title;
 dialog.className="ocra-help-dialog";dialog.setAttribute("aria-labelledby",heading.id);
 const body=content.cloneNode(true);body.classList.add("ocra-help-body");
 const bar=document.createElement("div"),close=document.createElement("button");
 bar.className="ocra-help-actions";close.type="button";close.className="toolbar-btn";close.textContent="Cerrar";
 bar.append(close);dialog.append(heading,body,bar);document.body.append(dialog);
 close.addEventListener("click",()=>dialog.close());
 dialog.addEventListener("close",()=>{dialog.remove();if(trigger.isConnected)trigger.focus()},{once:true});
 dialog.addEventListener("click",ev=>{if(ev.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom)dialog.close();});
 dialog.showModal();close.focus();
}
function ocraPrepareHelp(root=document){
 root.querySelectorAll("details.help-panel").forEach(panel=>{
   const summary=panel.querySelector("summary"),content=panel.querySelector(".help-content");
   if(!summary||!content)return;
   const title=summary.textContent.replace(/^ⓘ\s*/,"").trim(),row=document.createElement("div"),trigger=document.createElement("button"),label=document.createElement("span");
   row.className="ocra-help-row";trigger.type="button";trigger.className="ocra-help-trigger";trigger.textContent="?";trigger.setAttribute("aria-label",title);trigger.setAttribute("aria-haspopup","dialog");label.textContent=title;
   trigger.addEventListener("click",()=>ocraOpenHelp(title,content,trigger));row.append(trigger,label);panel.replaceWith(row);
 });
}
function ocraInitHelp(){
 const cycleHelp=document.getElementById("ocraCycleRecoveryHelp")?.content?.firstElementChild;
 if(cycleHelp)document.querySelectorAll("[data-ocra-cycle-recovery-help]").forEach(trigger=>trigger.addEventListener("click",()=>ocraOpenHelp("Recuperación dentro del ciclo",cycleHelp,trigger)));
 document.querySelectorAll("[data-ocra-manual-help]").forEach(el=>el.innerHTML=manualReferenceMarkup());
 ocraPrepareHelp(document);
}
function initApp(){
  // La navegación se inicializa primero y no depende del cálculo ni de Kinovea.
  initNavigation();
  try{initCore()}catch(error){console.error("OCRA initCore:",error);status.textContent="El estudio está disponible, pero se ha producido un error al inicializar algunos controles."}
  try{ocraInitHelp()}catch(error){console.error("OCRA help:",error)}
  try{initSimulation()}catch(error){console.error("OCRA initSimulation:",error)}
  try{initWordTables()}catch(error){console.error("OCRA initWordTables:",error)}
  try{initKinovea()}catch(error){console.error("OCRA initKinovea:",error);kSetStatus("Los controles de Kinovea no se han podido inicializar correctamente.")}
}

initApp();

})();