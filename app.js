"use strict";
const q=id=>document.getElementById(id), ids=['t','eps','w','end','bank','cur','tier'];
const labels={missing:'Missing file',conflict:'Version conflict',prior:'Prior day unverified',break:'Balance break',ready:'Ready'};
const dates=DATA.dates;
const rows=new Map();
for(const r of DATA.facts){const key=r[0]+':'+r[1];if(!rows.has(key))rows.set(key,[]);rows.get(key).push(r)}
for(let d=DATA.start;d<dates.length;d++)q('end').add(new Option(dates[d],d));
q('end').selectedIndex=q('end').options.length-1;
const base=ids.map(id=>q(id).value); let prior=null,evidence=[];
const current=(a,d,t)=>{
  const list=(rows.get(a+':'+d)||[]).filter(r=>r[5]<=t);
  if(!list.length)return {type:'missing'};
  const v=Math.max(...list.map(r=>r[4])), top=list.filter(r=>r[4]===v), row=top.at(-1);
  if(new Set(top.map(r=>r.slice(6).join(','))).size>1)return {type:'conflict',row};
  return {type:'ready',row};
};
function render(reason,kind){
 const [t,eps,w,end,bank,cur,tier]=ids.map(id=>+q(id).value);
 const bins=[], first=Math.max(DATA.start,end-w+1);
 const totals={missing:0,conflict:0,prior:0,break:0,ready:0};
 evidence=[];
 for(let d=first;d<=end;d++){
   const result={missing:0,conflict:0,prior:0,break:0,ready:0};bins.push({d,result});
   for(let a=0;a<DATA.accounts;a++){
      if((bank>=0&&a%4!==bank)||(cur>=0&&Math.floor(a/4)%3!==cur)||(tier>=0&&Math.floor(a/12)%2!==tier))continue;
      const now=current(a,d,t), prev=current(a,d-1,t);
      let type=now.type, gap='';
      if(type==='ready'){
        if(prev.type!=='ready')type='prior';
        else{gap=now.row[6]-prev.row[7];if(Math.abs(gap)>eps)type='break'}
      }
      result[type]++;totals[type]++;
      evidence.push([dates[d],a, a%4, ['USD','CAD','INR'][Math.floor(a/4)%3],type,now.row?.[4]??'',now.row?.[5]??'',now.type==='ready'?now.row[6]:'',prev.type==='ready'?prev.row[7]:'',gap]);
   }
 }
 const flags=evidence.length-totals.ready;
 const curr=[flags,evidence.length,totals.ready];
 const fmt=n=>n.toLocaleString('en-US');
 function compare(i){
   return prior ? fmt(prior[i])+' → '+fmt(curr[i]) : fmt(curr[i]);
 }
 q('summary').textContent=kind+' · '+reason+' · '+flags+' exceptions / '+evidence.length+' account-days · '+totals.ready+' ready.'
    +(end-w+1<DATA.start?' Lookback clipped to available demo dates.':'');
 q('comparison').textContent=prior
    ? 'Previous view → current view'+(prior.every((v,i)=>v===curr[i])?' · These totals did not change.':'.')
    : 'Default close policy and scope. Change a control to compare.';
 q('metric-scope').textContent=compare(1);
 q('metric-flags').textContent=compare(0);
 q('metric-ready').textContent=compare(2);
 prior=curr;
 const heading=bins.map(({d})=>'<th scope=col title="'+dates[d]+'" aria-label="'+dates[d]+'">'+dates[d].slice(5)+'</th>').join('');
 const lines=Object.entries(labels).filter(([k])=>k!=='ready').map(([k,name])=>'<tr><th scope=row>'+name+'</th>'+bins.map(({d,result})=>'<td class="'+(result[k]?'hot':'zero')+'" aria-label="'+dates[d]+': '+result[k]+'">'+result[k]+'</td>').join('')+'<td>'+totals[k]+'</td></tr>').join('');
 q('fig').innerHTML='<table><caption>Exception count by business day and cause</caption><thead><tr><th scope=col>Reason</th>'+heading+'<th scope=col>Total</th></tr></thead><tbody>'+lines+'</tbody><tfoot><tr><th scope=row>Ready</th>'+bins.map(({result})=>'<td>'+result.ready+'</td>').join('')+'<td>'+totals.ready+'</td></tr></tfoot></table>';
}
const lastSettings=[...base];
for(const id of ids)q(id).addEventListener('input',()=>{
 const i=ids.indexOf(id), el=q(id), old=lastSettings[i], val=el.value;
 const label=value=>Array.from(el.options||[]).find(option=>option.value===value)?.textContent||value;
 const name=el.parentNode.firstChild.textContent.trim();
 const reason=old===val?name+': '+label(val):name+': '+label(old)+' → '+label(val);
 lastSettings[i]=val;
 render(reason,id==='t'||id==='eps'?'Policy simulation':'Scope change');
});
q('reset').onclick=()=>{
 ids.forEach((id,i)=>{q(id).value=base[i];lastSettings[i]=base[i]});
 render('Default policy and scope restored','Baseline reset');
};
q('csv').onclick=()=>{
 const csv='business_date,account,bank_id,currency,result,statement_version,delivery_minute_utc,opening_minor_units,prior_closing_minor_units,gap_minor_units\n'+evidence.map(x=>x.join(',')).join('\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
 const a=document.createElement('a');a.href=url;a.download='statement-close-evidence.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
};
render('Default settings','Baseline');
