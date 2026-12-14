      /* bounded-plan-v247: exact reachability, then original lexicographic preference */
      function m2PlanWithLengths(railLength, hasExtra, footLengths, braceLengths, fineTune, fineTarget = "", terminalLength = 0) {
        const remainingLength=railLength-terminalLength;
        if(!Number.isSafeInteger(remainingLength)||remainingLength<0||remainingLength>30*footLengths[0]+(hasExtra?30:29)*braceLengths[0])return null;
        const gcd=(a,b)=>b?gcd(b,a%b):a;
        const unit=[...footLengths,...braceLengths].reduce(gcd,0);
        if(!unit||remainingLength%unit)return null;
        const target=remainingLength/unit,mask=(1n<<BigInt(target+1))-1n;
        const footSteps=footLengths.map(n=>BigInt(n/unit)),braceSteps=braceLengths.map(n=>BigInt(n/unit));
        const extend=(bits,steps)=>{let result=0n;for(const step of steps)result|=bits<<step;return result&mask;};
        const has=(bits,total)=>total>=0&&total%unit===0&&((bits>>BigInt(total/unit))&1n)!==0n;
        const braceRows=[1n];
        const braceRow=count=>{while(braceRows.length<=count)braceRows.push(extend(braceRows[braceRows.length-1],braceSteps));return braceRows[count];};
        for(let frameCount=1;frameCount<=30;frameCount++){
          const footCount=frameCount-Number(terminalLength>0&&!hasExtra);
          const braceCount=frameCount-Number(!hasExtra||terminalLength>0);
          if(remainingLength<footCount*footLengths.at(-1)+braceCount*braceLengths.at(-1)||remainingLength>footCount*footLengths[0]+braceCount*braceLengths[0])continue;
          const mixed=[braceRow(braceCount)];
          for(let n=1;n<=footCount;n++)mixed.push(extend(mixed[n-1],footSteps));
          if(!has(mixed[footCount],remainingLength))continue;
          let remaining=remainingLength;const feet=[],braces=[];
          for(let n=footCount;n>0;n--){const length=footLengths.find(value=>has(mixed[n-1],remaining-value));feet.push(length);remaining-=length;}
          for(let n=braceCount;n>0;n--){const length=braceLengths.find(value=>has(braceRow(n-1),remaining-value));braces.push(length);remaining-=length;}
          if(terminalLength)(hasExtra?braces:feet).push(terminalLength);
          return {feet,braces,fineTune,fineTarget};
        }
        return null;
      }
      function m2PlanMaximumDepth(){return typeof m2ActiveModule!=="undefined"&&m2ActiveModule==="drive"?1050:1200;}
      const m2PlanCacheV247=new Map();
      function m2FifoTerminalLength(systemType){
        return systemType==="fifo"&&typeof m2ActiveModule!=="undefined"&&m2ActiveModule==="mekik2"?1200:0;
      }
      function m2Plan(railLength, hasExtra, systemType) {
        const maximum=m2PlanMaximumDepth(),terminal=m2FifoTerminalLength(systemType),key=railLength+'|'+Boolean(hasExtra)+'|'+maximum+'|'+terminal;
        if(!m2PlanCacheV247.has(key)){
          const standard=m2StandardLengths.filter(n=>n<=maximum),fine=m2FineLengths.filter(n=>n<=maximum);
          const plan=m2PlanWithLengths(railLength,hasExtra,standard,standard,false,"",terminal)||m2PlanWithLengths(railLength,hasExtra,standard,fine,true,'brace',terminal)||m2PlanWithLengths(railLength,hasExtra,fine,fine,true,'both',terminal);
          if(m2PlanCacheV247.size>=128)m2PlanCacheV247.delete(m2PlanCacheV247.keys().next().value);
          m2PlanCacheV247.set(key,plan);
        }
        const plan=m2PlanCacheV247.get(key);return plan?{...plan,feet:[...plan.feet],braces:[...plan.braces]}:null;
      }
