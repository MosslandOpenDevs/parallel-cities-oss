export const valid=n=>Number.isSafeInteger(n)&&n>=0;
const complete=p=>Array.isArray(p)&&p.length===2&&p.every(valid);
export const sales=(n,rate)=>valid(n)&&[1,2,3].includes(rate)?Math.floor(n*rate/100):null;

// Only the source bin is available to the automatic picker. Ties stay at A.
export function pick(pair){
  return complete(pair)?Number(pair[1]>pair[0]):null;
}
export function trial(rows,i,lag,rate,choice){
  if(![1,2,3].includes(rate)||![1,2,3].includes(lag)||![0,1].includes(choice)||
    !Number.isInteger(i)||i<0||!complete(rows?.[i])||!complete(rows[i+lag]))return null;
  const counts=rows[i+lag],units=counts.map(n=>sales(n,rate));
  return {counts,units,choice,delta:units[choice]-units[1-choice]};
}
export function compare(records,lag,rate){
  const totals=[0,0,0];
  let usable=0,missed=0,swaps=0,skipped=0;
  for(const rows of Object.values(records)){
    for(let i=0;i<rows.length-lag;i++){
      const choice=pick(rows[i]);
      const result=trial(rows,i,lag,rate,choice);
      if(!result){skipped++;continue;}
      usable++;
      if(result.delta<0)missed++;
      const winner=pick(result.counts);
      if(rows[i][0]!==rows[i][1]&&result.counts[0]!==result.counts[1]&&choice!==winner)swaps++;
      for(const [j,site] of [0,1,choice].entries())totals[j]+=result.units[site];
    }
  }
  return {totals,usable,missed,swaps,skipped};
}

// Keep missing observations distinct from ties and true zero counts.
export function windowAt(rows,start,lag){
  const ends=[rows[start],rows[start+lag]];
  const leads=ends.map(pair=>!complete(pair)?null:pair[0]===pair[1]?"=":pair[0]>pair[1]?"A":"B");
  const kind=leads.includes(null)?"gap":leads.includes("=")?"tie":
    leads[0]===leads[1]?"steady":"switch";
  return {start,leads,kind};
}
