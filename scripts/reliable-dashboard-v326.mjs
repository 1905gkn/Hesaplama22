export function transform(html){
 if(html.includes('async function reliableDashboardV326'))return html;
 const anchor='      let homeDashboardData = null;';
 if(!html.includes(anchor)||!html.includes('await req("/api/dashboard")'))throw Error('Dashboard v326 integration missing');
 const runtime=`      async function reliableDashboardV326(){
        const grid=document.getElementById('dashboardGrid');
        const key='rafex-reference-rates-v326';
        const valid=r=>r && /^\\d{4}-\\d{2}-\\d{2}$/.test(r.date) && Number.isFinite(Date.parse(r.date)) && r.date<=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()) && ['eurTry','usdTry','eurUsd'].every(k=>Number.isFinite(r[k])&&r[k]>0);
        let saved=null;try{saved=JSON.parse(localStorage.getItem(key));if(!valid(saved))saved=null;}catch{}
        const weatherKey='rafex-last-weather-v326';
        const validWeather=w=>w && ['temperature','apparentTemperature','windSpeed','weatherCode','fetchedAt'].every(k=>Number.isFinite(w[k])) && Date.now()-w.fetchedAt>=-60000 && Date.now()-w.fetchedAt<=21600000;
        let weather=homeDashboardData?.weather;
        if(!validWeather(weather))try{weather=JSON.parse(localStorage.getItem(weatherKey));}catch{}
        weather=validWeather(weather)?{...weather,cached:true}:null;
        homeDashboardData={rates:saved?{...saved,cached:true}:null,weather};
        if(saved||weather)renderHomeDashboard(homeDashboardData);
        // Rates are independent of the legacy weather/dashboard service.
        const refreshWeather=async()=>{
          let d;try{const response=await fetch('/api/weather',{signal:AbortSignal.timeout(10000)});if(response.ok)d=await response.json();}catch{}
          if(!validWeather(d?.weather)||document.getElementById('dashboardGrid')!==grid)return false;
          if(validWeather(homeDashboardData?.weather)&&homeDashboardData.weather.fetchedAt>d.weather.fetchedAt)return;
          try{localStorage.setItem(weatherKey,JSON.stringify(d.weather));}catch{}
          homeDashboardData={...homeDashboardData,weather:d.weather};
          renderHomeDashboard(homeDashboardData);
          return !d.weather.cached;
        };
        refreshWeather().then(fresh=>{if(fresh===false&&grid)setTimeout(()=>{if(document.getElementById('dashboardGrid')===grid)refreshWeather();},20000);});
        const refreshRates=async()=>{
          let rates=null;
          try{
            const response=await fetch('/api/exchange-rates',{signal:AbortSignal.timeout(12000)});
            if(response.ok){const data=await response.json();if(valid(data.rates))rates=data.rates;}
          }catch{}
          if(document.getElementById('dashboardGrid')!==grid)return homeDashboardData;
          if(!rates||(saved&&saved.date>rates.date))rates=saved?{...saved,cached:true}:null;
          if(rates&&!rates.cached){
            saved=rates;
            try{localStorage.setItem(key,JSON.stringify(rates));}catch{}
          }
          homeDashboardData={...homeDashboardData,rates};
          if(grid)setTimeout(async()=>{
            if(document.getElementById('dashboardGrid')!==grid)return;
            await refreshRates();
            if(document.getElementById('dashboardGrid')===grid)renderHomeDashboard(homeDashboardData);
          },rates&&!rates.cached?300000:30000);
          return homeDashboardData;
        };
        return refreshRates();
      }
`;
 html=html.replace(anchor,runtime+anchor).replace('await req("/api/dashboard")','await reliableDashboardV326()');
 html=html.replace(' && meta === currentRateDate && !data.stale',' && /^\\d{4}-\\d{2}-\\d{2}$/.test(meta) && meta <= currentRateDate');
 html=html.replace('esc(translatedUiText("Günlük gösterge kuru"))','esc((data.rates?.cached ? "Son doğrulanmış kur · bağlantı bekleniyor" : meta < currentRateDate ? "Son yayımlanan referans kuru" : "Günlük referans kuru") + " · " + (data.rates?.basis || "Referans"))');
 html=html.replace('Bugünün kuru doğrulanamadı.','Kur kaynağına ulaşılamadı; kayıtlı kur bulunmuyor.');
 html=html.replace('const info = weatherInfo(Number(data.weather.weatherCode));','const info = weatherInfo(Number(data.weather.weatherCode));\n            const cachedWeatherInfo = data.weather.cached ? `<div class="dashboard-meta">${esc(translatedUiText("Son alınan hava durumu"))} · ${esc(new Date(data.weather.fetchedAt).toLocaleTimeString(localeForLanguage(),{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Istanbul"}))}</div>` : "";');
 html=html.replace('${esc(translatedUiText("km/sa"))}</div></article>','${esc(translatedUiText("km/sa"))}</div>${cachedWeatherInfo}</article>');
 return html;
}

