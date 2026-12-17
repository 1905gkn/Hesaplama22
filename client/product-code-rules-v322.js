/* Product-code primitives. Dimensions are millimetres; thickness is mm. */
(function(root){
  'use strict';
  function positive(value){
    const number=Number(String(value).replace(',','.'));
    return Number.isFinite(number)&&number>0?number:null;
  }
  function dimension(value,threshold){
    const number=positive(value);
    if(number===null||!Number.isInteger(number))return '';
    return (number<threshold?'0':'')+String(number);
  }
  function thickness(value){
    const number=positive(value);
    return number===null?'':String(Math.round(number*100));
  }
  function shim(width){
    return ({90:'SIMK100090100',100:'SIMK100090100',120:'SIMK120100',127:'SIMK12725016010',140:'SIM140100'})[Number(width)]||'';
  }
  function weldedShoe(width){
    const number=Number(width);
    if(number===140)return 'APKHR120240140';
    return [90,100,120,127].includes(number)?'APKHR'+String(number).padStart(3,'0'):'';
  }
  function profileData(profile){
    const match=String(profile||'').match(/HR\s*(\d{2,3})[.x×]\d+(?:[.x×]([\d,]+(?:\.\d+)?))?/i);
    return match?{width:Number(match[1]),thickness:positive(match[2])}:null;
  }
  function frame(profile,height,depth){
    const data=profileData(profile),h=dimension(height,10000),d=positive(depth);
    if(!data||!data.thickness||!h||!d||!Number.isInteger(d))return '';
    const family=data.width===127?'HR127105':'HR'+String(data.width).padStart(3,'0');
    return family+String(Number(height)).padStart(5,'0')+String(d).padStart(4,'0')+thickness(data.thickness);
  }
  function ccBeam(profile,length){
    const match=String(profile||'').match(/^CC\s*(\d+)[x×.]\s*(\d+)[x×.]\s*(\d+(?:[,.]\d+)?)/i);
    const l=dimension(length,1000);
    if(!match||!l)return '';
    const h=String(Number(match[1])).padStart(3,'0'),w=String(Number(match[2])).padStart(3,'0');
    return 'CCT'+h+l+h+w+thickness(match[3]);
  }
  function fixed(value,width){
    const n=positive(value);
    return n!==null&&Number.isInteger(n)?String(n).padStart(width,'0'):'';
  }
  function localizedInteger(value){return Number(String(value||'').replaceAll('.',''));}
  function yds(profile,length){
    const data=profileData(profile),type=({90:272,100:284,120:323,127:375,140:425})[data?.width];
    const l=fixed(length,5),t=thickness(data?.thickness);
    return type&&l&&['150','200','250','300'].includes(t)?'YDS'+l+type+t:'';
  }
  function boxBeam(profile,length,system){
    let source=String(profile||'').replace(/^ST(?:37|52)[\s|]+(?=\d+\s*[x×]\s*\d+\s*[x×])/i,'Kutu');
    if(system==='mekik2'&&/^\d+\s*[x×]\s*\d+\s*[x×]/i.test(source))source='Kutu'+source;
    const m=source.match(/^Kutu\s*(\d+)(?:\s*[x×.]\s*(\d+)\s*[x×.]\s*|\s*[|·]\s*)(\d+(?:[,.]\d+)?)/i);
    const l=fixed(length,4);
    if(!m||!l)return '';
    const a=Number(m[1]),b=Number(m[2]||50),t=thickness(m[3]);
    return ['150','200','250'].includes(t)?(system==='mekik2'?'MT':system==='mr'?'MRKT':'HRKT')+l+fixed(Math.max(a,b),3)+fixed(Math.min(a,b),3)+t:'';
  }
  function zsBeam(type,length,gauge,system){
    const m=String(type).match(/^ZS(35|55|65)$/i),l=fixed(length,4),t=thickness(gauge);
    return m&&l&&l.length===4&&['150','200'].includes(t)?(system==='mr'?'ZTmR':'ZTHR')+m[1]+l+t:'';
  }
  function tray(width,depth,gauge,system){
    const w=fixed(width,3),d=fixed(depth,4),t=fixed(Math.round(positive(gauge)*100),3);
    return w.length===3&&d.length===4&&t.length===3?(system==='b2b-accessory'?'TCC':'TZS')+w+d+t:'';
  }
  function drivePalletType(rack){
    const width=Number(rack?.palW??rack?.palletWidth),depth=Number(rack?.palD??rack?.palletDepth);
    return width===1200?(depth===800?'E':depth===1000?'A':''):'';
  }
  function mekikFlow(rack){
    return String(rack?.systemType||'fifo').trim().toUpperCase().replaceAll('İ','I');
  }
  function mekikPalletType(rack){
    return drivePalletType(rack)||drivePalletType({palW:rack?.palD??rack?.palletDepth,palD:rack?.palW??rack?.palletWidth});
  }
  function mekikStandardRailLength(depth,type,mode){
    if(!Number.isInteger(depth)||depth<5||depth>30||!['E','A'].includes(type)||!['FIFO','FILO'].includes(mode))return 0;
    // Mekik ray kataloğu, Kitap1.xlsxDASD.xlsx, RAY UZUNLUĞU sütunu.
    return (type==='E'?4350+(depth-5)*850:5350+(depth-5)*1050)+(mode==='FIFO'?150:0);
  }
  function mekikRailExtensionRows(rack,stepped,railThickness=rack?.railThickness??2.5){
    const levels=Number(rack?.levels),bays=Number(rack?.bays);
    const height=Number(rack?.railHeight??150);
    const gauge=thickness(railThickness);
    const type=mekikPalletType(rack),mode=mekikFlow(rack);
    if(!Number.isInteger(levels)||levels<1||levels>15||!Number.isInteger(bays)||bays<1||!type||![150,170].includes(height)||!['200','250','300'].includes(gauge))return [];
    const pieces=(length,depth)=>{
      const standard=mekikStandardRailLength(depth,type,mode);
      return standard&&Number.isFinite(length)?Math.max(0,Math.ceil((length-standard)/50)):0;
    };
    const forLane=model=>{
      let longest=0;
      for(const floor of model.floors)for(const run of floor.runs){
        const depth=floor.positions.filter(at=>at>=run.start&&at+Number(rack.palD??rack.palletDepth)<=run.end+1).length;
        longest=Math.max(longest,pieces(run.end-run.start,depth));
      }
      return longest;
    };
    const qty=stepped?.lanes?stepped.lanes.reduce((sum,lane)=>sum+forLane(lane.model),0)
      :bays*(stepped?forLane(stepped):pieces(Number(rack.railLength??rack.depthMm),Number(rack.depth)));
    return qty?[{name:'Mekik ray uzatma parçası',qty,spec:levels+' kat · H '+height+' mm · 50 mm · K '+String(Number(gauge)/100).replace('.',',')+' mm',unit:'adet'}]:[];
  }
  function driveDepthField(depth){
    const count=Number(depth);
    return Number.isInteger(count)&&count>=2&&count<=15?fixed(count,2):'';
  }
  function driveRail(depth,rack,gauge){
    const type=drivePalletType(rack),count=driveDepthField(depth),t=thickness(gauge);
    return type&&count&&['200','250','300'].includes(t)?'DR'+count+type+t:'';
  }
  function driveGuideRail(depth,rack){
    const type=drivePalletType(rack),count=driveDepthField(depth);
    return type&&count?'KR'+count+'D'+type+'ST':'';
  }
  function driveDepthProfile(depth,rack){
    const type=drivePalletType(rack),count=driveDepthField(depth);
    return type&&count?'DPR'+type+count:'';
  }
  function driveFootWidth(rack){
    const width=profileData(rack?.footProfile)?.width??profileData(rack?.footProfileKey)?.width??Number(rack?.footType);
    return [90,100,120,127,140].includes(width)?fixed(width,3):'';
  }
  function barrierCode(rack){
    const layout=rack?.b2bLayout,settings=rack?.b2b;
    const depth=fixed(layout?.frameDepth??settings?.footDepth,4);
    if(depth.length!==4)return '';
    const rows=Number(layout?.rowCount??(settings?.rowType==='double'?2:settings?.rowType==='single'?1:0));
    if(rows===1)return 'TBK'+depth;
    if(rows!==2)return '';
    const gap=layout?.rowGap??settings?.rowGap;
    if(!/^\d{1,4}$/.test(String(gap)))return '';
    return 'CBK'+depth+String(gap).padStart(4,'0');
  }
  // The same overall width can represent different frame depths and ties.
  // Resolve the host in the current area before grouping, even for a region export.
  function groupBarriers(symbols,racks,format){
    const groups=new Map();
    let byId;
    for(const item of symbols){
      if(item?.type!=='barrier')continue;
      let code='';
      if(item.rackId!=null){
        byId??=new Map(racks.filter(r=>r?.id!=null).map(r=>[String(r.id),r]));
        code=barrierCode(byId.get(String(item.rackId)));
      }
      const width=Math.round(Number(item.widthMm));
      const label=width>0?format(width)+' mm':'Özel ölçü';
      const key=code?code+' · '+label:label;
      groups.set(key,(groups.get(key)||0)+1);
    }
    return groups;
  }
  function codeFor(item,spec,system,rack){
    const text=String(spec||''),name=String(item||'').toLocaleLowerCase('tr-TR');
    const layout=rack?.b2bLayout;
    if(name==='uakz ayak koruma'||name==='uaz ayak koruma')return 'UAKZ';
    if(name==='uaks ayak koruma')return 'UAKS';
    if(name==='bariyer koruma')return barrierCode(rack);
    if(name==='h travers'){
      const length=fixed(layout?.sectionWidth||rack?.widthMm,4),depth=fixed(layout?.frameDepth||rack?.b2b?.footDepth,4);
      return length&&depth?'HTCC50'+length+depth+'80402':'';
    }
    if(name==='palet dayama profili'||name==='palet dayama l parçası'){
      const width=profileData(rack?.footProfile)?.width??profileData(rack?.footProfileKey)?.width??profileData(rack?.b2b?.footProfile)?.width??Number(rack?.footType);
      const family='HR'+([90,100,120].includes(width)?fixed(width,3):'120');
      if(name==='palet dayama l parçası')return 'LP'+family;
      const length=fixed(localizedInteger(text.match(/^L\s+([\d.]+)\s*mm$/i)?.[1])||layout?.sectionWidth||rack?.widthMm,4);
      return length?'PDP'+length+family:'';
    }
    const p=profileData(text);
    const supportWidth=p?.width??(system==='mekik2'?Number(driveFootWidth(rack)):undefined);
    if(name==='ayak pabucu'&&/kaynaklı/i.test(text))return weldedShoe(supportWidth);
    if(name==='şim')return shim(supportWidth);
    if(name==='kimyasal dübel')return 'KIDM12120';
    if(name==='klipsli dübel'&&/^8\s*[×x]\s*75\s*mm$/i.test(text.trim()))return 'KLDM08075';
    if(name==='mr emniyet pimi')return 'EPMR';
    if(name==='emniyet pimi'||name==='toplama katı emniyet pimi')return 'EPHR';
    if(name==='mr ayak toplama'||name==='mr ayak'){
      const match=text.match(/^MR\s*60\s*·\s*(\d+(?:[,.]\d+)?)\s*mm.*·\s*H\s+([\d.]+)\s*[×x]\s*D\s+([\d.]+)\s*mm$/i);
      if(!match)return '';
      const height=localizedInteger(match[2]),depth=localizedInteger(match[3]),gauge=thickness(match[1]);
      return height>=1500&&height<=5000&&depth>=300&&depth<=900&&['150','200'].includes(gauge)
        ? 'MR060'+fixed(height,4)+fixed(depth,4)+gauge : '';
    }
    if(name==='ayak takımı'){
      const h=text.match(/Yükseklik\s+([\d.]+)\s*mm/i),d=text.match(/Derinlik\s+([\d.]+)\s*mm/i);
      return h&&d?frame(text,Number(h[1].replaceAll('.','')),Number(d[1].replaceAll('.',''))):'';
    }
    if(name==='ayak profili'){
      const l=text.match(/\bL\s+([\d.]+)\s*mm/i);
      return l?yds(p?text:rack?.footProfile,localizedInteger(l[1])):'';
    }
    if(name==='travers'||name==='kutu travers'||name==='toplama katı kutu travers'){
      const first=text.match(/^([\d.]+)\s*mm\s*·\s*(.+)$/i);
      const last=text.match(/^(.+?)\s*·\s*(?:L\s+)?([\d.]+)\s*mm$/i);
      const profile=first?.[2]||last?.[1]||'',length=localizedInteger(first?.[1]||last?.[2]);
      return ccBeam(profile,length)||boxBeam(profile,length,system);
    }
    if(name==='zs travers'||name==='zs toplama traversi'||name==='toplama katı zs travers'){
      const m=text.match(/^(ZS(?:35|55|65))\s*[·|]\s*(\d+(?:[,.]\d+)?)\s*mm.*[·|]\s*(?:L\s+)?([\d.]+)\s*mm$/i);
      return m?zsBeam(m[1],localizedInteger(m[3]),m[2],system||(name==='zs travers'?'mr':'b2b')):'';
    }
    if(name==='tava'||name==='toplama katı tavası'||name==='toplama katı tava'){
      const m=text.match(/^([\d.]+)\s*[×x]\s*([\d.]+)\s*mm\s*·\s*(\d+(?:[,.]\d+)?)\s*mm/i);
      return m?tray(localizedInteger(m[1]),localizedInteger(m[2]),m[3],name==='tava'&&(!system||system==='b2b')?'b2b-accessory':system):'';
    }
    if(system==='drive'&&['palet dayama traversi','üst bağlantı traversi','üst travers'].includes(name)){
      const match=text.match(/^([\d.]+)\s*mm(?:\s*·|$)/i);
      const length=fixed(localizedInteger(match?.[1]),4);
      if(!length)return '';
      return name==='palet dayama traversi'?'PDTDH'+length:'UTTC90'+length+'200H';
    }
    if(name==='arka çapraz profil l=3000'&&system==='drive')return 'ACP3000';
    if(name==='l parçası'&&system==='drive'){
      const width=driveFootWidth(rack);
      return width?'LPHR'+width:'';
    }
    if(name==='deprem çaprazı profili'&&system==='drive')return 'ACP2500040060200E';
    if(name==='deprem çaprazı'&&system==='drive'){
      const levels=Number(text.match(/^(\d+)\s+kat\b/i)?.[1]);
      const profileWidth=driveFootWidth(rack);
      if(!Number.isInteger(levels)||levels<1||!profileWidth)return '';
      return 'ACSKZ'+levels+profileWidth+'150';
    }
    if(name==='tek yönlü konsol'&&system==='drive')return 'TYKHR120';
    if(system==='mekik2'){
      if(name==='palet yastığı')return 'PYL1200';
      if(name==='forklift stoperi')return 'FS0600';
      if(name==='giriş konsolu')return 'GKTHR';
      if(name==='arka stoper')return 'ASSAC185';
      if(name==='mekik ray uzatma parçası'){
        const match=text.match(/^(\d+)\s+kat\s*·\s*H\s+(150|170)\s+mm\s*·\s*50 mm\s*·\s*K\s+(\d+(?:[,.]\d+)?)\s+mm$/i);
        const level=Number(match?.[1]);
        const gauge=thickness(match?.[3]);
        return Number.isInteger(level)&&level>=1&&level<=15&&['200','250','300'].includes(gauge)?'MRUP'+fixed(level,2)+match[2]+gauge:'';
      }
      if(name==='yatay çapraz seti'){
        const type=mekikPalletType(rack);
        const depth=Number(rack?.depth??rack?.depthPallets),mode=mekikFlow(rack);
        return type&&Number.isInteger(depth)&&depth>=1&&depth<=60&&['FIFO','FILO'].includes(mode)?'YCS'+depth+'D'+type+mode:'';
      }
    }
    if(name==='ray'&&system==='mekik2'){
      const count=Number(text.match(/(?:^|·)\s*(\d+)\s+derinlik\s*$/i)?.[1]);
      const height=text.match(/(?:^|·)\s*H\s+(150|170)\s*mm\b/i)?.[1];
      const gauge=thickness(text.match(/(?:^|·)\s*(\d+(?:[,.]\d+)?)\s*mm\s+kalınlık/i)?.[1]);
      const type=mekikPalletType(rack),mode=mekikFlow(rack);
      return Number.isInteger(count)&&count>=5&&count<=30&&height&&type&&['FIFO','FILO'].includes(mode)&&['200','250','300'].includes(gauge)
        ? 'MER'+count+'D'+type+height+mode+gauge : '';
    }
    if(['ray','derinliğine profil','kılavuz rayı'].includes(name)&&system==='drive'){
      const depth=text.match(/(?:^|·)\s*(\d+)\s+derinlik\s*$/i);
      if(!depth)return '';
      if(name==='derinliğine profil')return driveDepthProfile(depth[1],rack);
      if(name==='kılavuz rayı')return driveGuideRail(depth[1],rack);
      const gauge=text.match(/(?:^|·)\s*(\d+(?:[,.]\d+)?)\s*mm\s+kalınlık/i);
      return driveRail(depth[1],rack,gauge?.[1]??rack?.railThickness);
    }
    if(name==='düz arabağ'){
      const l=text.match(/^([\d.]+)\s*(?:×|mm)/);
      const length=fixed(localizedInteger(l?.[1]),4);
      return length?(system==='mekik2'?'MDAB'+length+'K':'DAB90'+length):'';
    }
    return '';
  }
  function split(spec){
    const protection=/^(UAK[ZS]|TBK\d{4}|CBK\d{8})(?:\s*·\s*([\s\S]*))?$/.exec(String(spec||'').trim());
    if(protection)return {code:protection[1],description:protection[2]||''};
    if(String(spec||'').trim()==='EPHR')return {code:'EPHR',description:''};
    const text=String(spec||''),match=text.match(/^((?:PYL1200|FS0600|GKTHR|ASSAC185|MRUP(?:(?:0[1-9]|1[0-5])(?:150|170)(?:200|250|300)?|1[0-5]|[1-9])|KIDM12120|YCS\d{1,2}D[EA](?:FIFO|FILO)|MR060\d{11}|HR\d+|HTCC50\d{8}80402|PDP\d{4}HR(?:090|100|120)|CCT\d+|APKHR\d+|SIMK?\d+|KLDM(?:12110|08075)|EPHR|EPMR|YDS\d+|HRKT\d+|MRKT\d+|MT\d{13}|MDAB\d+K|ZTmR\d+|ZTHR\d+|TCC\d+|TZS\d+|DP\d{1,2}D[EA]\d+|MER\d{1,2}D[EA](?:150|170)(?:FIFO|FILO)(?:200|250|300)|DR\d{2}[EA](?:200|250|300)|DPR[EA]?\d{2}|KR\d{2}D[EA]ST|UTTC90\d+200H|PDTDH\d+|TYKHR120|LPHR(?:090|100|120|127|140)|ACP3000|ACP2500040060200E|ACSKZ\d+(?:090|100|120|127|140)150|DAB90\d+))\s*·\s*([\s\S]*)$/);
    return match?{code:match[1],description:match[2]}:{code:'',description:text};
  }
  root.rafexProductCodeRulesV322=Object.freeze({dimension,thickness,shim,weldedShoe,profileData,frame,ccBeam,boxBeam,zsBeam,tray,yds,driveRail,driveDepthProfile,driveGuideRail,mekikStandardRailLength,mekikRailExtensionRows,groupBarriers,codeFor,split,anchor:'KIDM12120',safetyPin:'EPHR'});
})(typeof window==='undefined'?globalThis:window);

