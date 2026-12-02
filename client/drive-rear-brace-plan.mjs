export function driveRearBracePlan(bays){
 const count=Math.max(0,Math.round(Number(bays)||0));
 const sets=count<4?0:Math.round(count/4);
 const openCount=count-2*sets;
 const gapCount=sets+1;
 const baseGap=Math.floor(openCount/gapCount),extraGaps=openCount%gapCount;
 const gaps=Array(gapCount).fill(baseGap);
 // Give inner gaps the extra eyes first so the outer gaps stay short.
 for(let i=0;i<extraGaps;i++)gaps[(i+1)%gapCount]++;
 const braceBays=[],openBays=[];
 let bay=1;
 for(const [index,gap] of gaps.entries()){
  for(let i=0;i<gap;i++)openBays.push(bay++);
  if(index<sets){braceBays.push([bay,bay+1]);bay+=2;}
 }
 return {braceBays,openBays};
}
