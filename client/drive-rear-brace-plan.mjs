export function driveRearBracePlan(bays){
 const count=Math.max(0,Math.round(Number(bays)||0));
 const braceBays=[],openBays=[],unassignedBays=[];
 if(count<2)return {braceBays,openBays,unassignedBays:count?[1]:[]};
 if(count===3||count===5){
  braceBays.push([1,2]);
  if(count===5)braceBays.push([4,5]);
  return {braceBays,openBays,unassignedBays:[3]};
 }
 const sets=Math.ceil((count+3)/5);
 const openCount=count-2*sets;
 const gapCount=Math.min(sets-1,Math.floor(openCount/2));
 const threeBayGaps=openCount-2*gapCount;
 let bay=1;
 for(let i=0;i<sets;i++){
  braceBays.push([bay,bay+1]);
  bay+=2;
  const gap=i<gapCount?(i<threeBayGaps?3:2):0;
  for(let j=0;j<gap;j++)openBays.push(bay++);
 }
 return {braceBays,openBays,unassignedBays};
}
