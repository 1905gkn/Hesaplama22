const statuses = {working:'Çalışılıyor', waiting:'Bekliyor', done:'Bitti'};

function elapsed(from, to) {
  const start = Date.parse(from);
  const end = typeof to === 'number' ? to : Date.parse(to);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return '—';
  const minutes = Math.floor((end - start) / 60000);
  const parts = [[1440,'g'],[60,'sa'],[1,'dk']];
  return parts.map(([unit,label],index) => {
    const value = Math.floor(minutes / unit) % (index === 1 ? 24 : index === 2 ? 60 : Infinity);
    return value ? value+' '+label : '';
  }).filter(Boolean).join(' ') || '1 dk’dan az';
}


const demoStorage = 'rafex.crm-work-demo.v1';

function readDemoJobs(now=Date.now()) {
  try {
    const saved = JSON.parse(localStorage.getItem(demoStorage));
    if (Array.isArray(saved)) return saved;
  } catch {}
  return ['Örnek · Raf yerleşimi','Örnek · Teklif çizimi','Örnek · Ölçü kontrolü'].map((title,index) => ({
    id:index+1,title,status:'waiting',assignedAt:new Date(now-(index+1)*1800000).toISOString()
  }));
}

function changeDemoJobs(jobs, change, now=Date.now()) {
  if (change.order) {
    const active = new Map(jobs.filter(job=>job.status==='working').map(job=>[job.id,job]));
    let index=0;
    return jobs.map(job=>job.status==='working'?active.get(change.order[index++]):job);
  }
  return jobs.map(job=>{
    if (job.id!==change.id || job.status===change.status) return job;
    const stamp=new Date(now).toISOString();
    const workMs=(job.workMs||0)+since(job.activeSince,now);
    const waitMs=(job.waitMs||0)+since(job.waitSince || (job.status==='waiting'&&!job.startedAt ? job.assignedAt : null),now);
    return {...job,status:change.status,workMs,waitMs,
      waitSince:change.status==='waiting'?stamp:null,
      startedAt:job.startedAt || (change.status==='working'?stamp:null),
      activeSince:change.status==='working'?stamp:null,
      finishedAt:change.status==='done'?stamp:null};
  });
}


function since(stamp,now) {
  const start=Date.parse(stamp);
  return Number.isFinite(start)?Math.max(0,now-start):0;
}

function formatDuration(ms) {return elapsed(new Date(0).toISOString(),ms);}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function mountCrmWork(notes) {
  const layout = element('div',null,'crm-work-home');
  const panel = element('aside',null,'crm-work-panel');
  const header = element('header');
  const title = element('h3','CRM İş Takibi');
  title.id = 'crmWorkTitle';
  panel.setAttribute('aria-labelledby',title.id);
  const refresh = element('button','Yenile');
  refresh.type = 'button';
  const notice = element('p');
  notice.setAttribute('role','status');
  const lists = element('div');
  header.append(title,refresh);
  panel.append(header,element('small','Demo · Örnek işler'));
  panel.append(notice,lists);
  notes.before(layout);
  layout.append(notes,panel);

  let jobs = [], busy = false, dragged = null;
  const now = () => Date.now();
  const timers = new Map();

  function duration(job) {
    const wait = formatDuration((job.waitMs||0)+since(job.waitSince || (job.status==='waiting'&&!job.startedAt ? job.assignedAt : null),now()));
    if (job.status === 'waiting') return 'Bekleme '+wait;
    const work = job.startedAt ? formatDuration((job.workMs||0)+since(job.activeSince,now())) : '—';
    if (job.status === 'working') return 'Çalışma '+work+' · Bekleme '+wait;
    return 'Tamamlanma '+elapsed(job.assignedAt,job.finishedAt)+' · Çalışma '+work+' · Bekleme '+wait;
  }

  function activeIds() {
    return jobs.filter(job => job.status === 'working').map(job => job.id);
  }

  function move(id, targetId, restoreFocus=false) {
    const order = activeIds();
    const from = order.indexOf(id), to = order.indexOf(targetId);
    if (from < 0 || to < 0 || from === to || busy) return;
    order.splice(to,0,order.splice(from,1)[0]);
    void update({order},restoreFocus?id:null);
  }

  function render() {
    const completedOpen = lists.querySelector('details')?.open;
    timers.clear();
    lists.replaceChildren();
    for (const [state,label] of Object.entries(statuses)) {
      const section = element(state === 'done' ? 'details' : 'section');
      if (state === 'done') section.open = !!completedOpen;
      const group = jobs.filter(job => job.status === state);
      section.append(element(state === 'done' ? 'summary' : 'h4',label+' ('+group.length+')'));
      for (const [index,job] of group.entries()) {
        const row = element('article',null,'crm-work-row');
        const name = element('strong',job.title);
        const timer = element('small',duration(job));
        timers.set(job,timer);
        const select = element('select');
        select.setAttribute('aria-label',job.title+' durumu');
        for (const [key,label] of Object.entries(statuses)) {
          const option = element('option',label);
          option.value = key;
          select.append(option);
        }
        select.value = state;
        select.addEventListener('change',() => void update({id:job.id,status:select.value}));
        row.append(name,select,timer);
        if (state === 'working') {
          const handle = element('button','⠿');
          handle.type = 'button';
          handle.dataset.jobHandle = String(job.id);
          handle.draggable = true;
          handle.title = 'Sürükle veya ok tuşlarıyla sırala';
          handle.setAttribute('aria-label',job.title+' sırasını değiştir');
          handle.addEventListener('dragstart',event => {
            dragged = job.id;
            event.dataTransfer.setData('text/plain',String(job.id));
            event.dataTransfer.effectAllowed = 'move';
          });
          handle.addEventListener('dragend',() => {dragged = null;});
          handle.addEventListener('keydown',event => {
            const offset = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
            if (!offset) return;
            event.preventDefault();
            if (group[index+offset]) move(job.id,group[index+offset].id,true);
          });
          row.addEventListener('dragover',event => {if (dragged !== null) event.preventDefault();});
          row.addEventListener('drop',event => {
            event.preventDefault();
            if (dragged !== null) move(dragged,job.id);
            dragged = null;
          });
          row.prepend(handle);
        }
        section.append(row);
      }
      lists.append(section);
    }
  }

  function update(change,focusId=null) {
    if (busy) return;
    busy = true;
    refresh.disabled = true;
    for (const control of lists.querySelectorAll('select,button')) control.disabled = true;
    notice.textContent = change ? 'Kaydediliyor…' : 'Yükleniyor…';
    try {
      if (change) {
        jobs = changeDemoJobs(jobs,change);
        localStorage.setItem(demoStorage,JSON.stringify(jobs));
      } else {
        jobs = readDemoJobs();
        localStorage.setItem(demoStorage,JSON.stringify(jobs));
      }
      notice.textContent = jobs.length ? '' : 'Atanmış iş yok.';
    } catch (error) {
      notice.textContent = 'Demo verileri tarayıcıya kaydedilemedi.';
    } finally {
      busy = false;
      refresh.disabled = false;
      render();
      if(focusId!==null) [...lists.querySelectorAll('[data-job-handle]')].find(handle=>handle.dataset.jobHandle===String(focusId))?.focus();
    }
  }
  refresh.addEventListener('click',() => void update());
  const interval = setInterval(() => {
    if (!panel.isConnected) { clearInterval(interval); return; }
    for (const [job,timer] of timers) timer.textContent = duration(job);
  },30000);
  void update();
}

const page = document.getElementById('page');
if (page) {
  const scan = () => {
    const notes = page.querySelector('.todo-card');
    if (notes && !notes.closest('.crm-work-home')) mountCrmWork(notes);
  };
  new MutationObserver(scan).observe(page,{childList:true});
  scan();
}
