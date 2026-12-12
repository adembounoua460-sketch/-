(() => {
  const $ = id => document.getElementById(id);
  const homeScreen = $('homeScreen'), gameScreen = $('gameScreen'), board = $('board');
  const COLORS = ['#35a9ff','#ff5575','#38d99b','#ff9d43','#ffd34e'];
  const COLOR_NAMES = ['الأزرق','الأحمر','الأخضر','البرتقالي','الأصفر'];
  const SIZE = 7;
  // نقاط البداية والنهاية لكل لون. المراحل تزيد عدد الأزواج تدريجياً.
  const levels = [
    [{a:[1,1],b:[1,5]},{a:[2,1],b:[2,5]},{a:[3,1],b:[3,5]},{a:[4,1],b:[4,5]}],
    [{a:[1,1],b:[1,5]},{a:[2,1],b:[2,5]},{a:[3,1],b:[3,5]},{a:[4,1],b:[4,5]},{a:[5,1],b:[5,5]}],
    [{a:[1,0],b:[1,6]},{a:[2,0],b:[2,6]},{a:[3,0],b:[3,6]},{a:[4,0],b:[4,6]},{a:[5,0],b:[5,6]}],
    [{a:[0,1],b:[6,1]},{a:[0,2],b:[6,2]},{a:[0,3],b:[6,3]},{a:[0,4],b:[6,4]},{a:[0,5],b:[6,5]}],
    [{a:[1,1],b:[5,1]},{a:[1,2],b:[5,2]},{a:[1,3],b:[5,3]},{a:[1,4],b:[5,4]},{a:[1,5],b:[5,5]}]
  ];
  let levelIndex=0, paths=[], active=null, moves=0, completed=false;
  let endpoints=new Map();

  function key(r,c){return `${r},${c}`}
  function inBounds(r,c){return r>=0&&c>=0&&r<SIZE&&c<SIZE}
  function setup(){
    const pairs=levels[levelIndex % levels.length];
    endpoints=new Map(); paths=Array(pairs.length).fill(null); active=null; moves=0; completed=false;
    pairs.forEach((p,i)=>{endpoints.set(key(...p.a),{color:i,end:0});endpoints.set(key(...p.b),{color:i,end:1});});
    $('levelNumber').textContent=String(levelIndex+1).padStart(2,'0');
    $('nextBtn').disabled=true; $('movesText').textContent='الحركات: 0';
    $('statusText').textContent='ابدأ من نقطة ملوّنة واسحب نحو نظيرتها.';
    draw();
  }
  function occupiedByOther(r,c,color){
    return paths.some((p,i)=>i!==color && p && p.some(([rr,cc])=>rr===r&&cc===c));
  }
  function draw(){
    board.innerHTML='';
    const pairs=levels[levelIndex % levels.length];
    const connected=paths.filter(Boolean).length;
    $('progressText').textContent=`${connected} / ${pairs.length} مسارات`;
    $('progressBar').style.width=`${connected/pairs.length*100}%`;
    for(let r=0;r<SIZE;r++) for(let c=0;c<SIZE;c++){
      const el=document.createElement('div'); el.className='cell'; el.dataset.r=r;el.dataset.c=c;
      const ep=endpoints.get(key(r,c));
      let colorIndex=ep?ep.color:-1;
      if(ep){el.classList.add('endpoint');el.style.setProperty('--c',COLORS[colorIndex]);}
      let pathColor=-1;
      paths.forEach((p,i)=>{if(p&&p.some(([rr,cc])=>rr===r&&cc===c))pathColor=i;});
      if(active&&active.cells.some(([rr,cc])=>rr===r&&cc===c))pathColor=active.color;
      if(pathColor>=0&&!ep){el.classList.add('path');el.style.setProperty('--c',COLORS[pathColor]);}
      if(active&&active.cells.some(([rr,cc])=>rr===r&&cc===c))el.classList.add('active');
      board.appendChild(el);
    }
  }
  function cellFromEvent(e){
    const target=document.elementFromPoint(e.clientX,e.clientY);
    const cell=target&&target.closest('.cell');
    if(!cell||!board.contains(cell))return null;
    return [Number(cell.dataset.r),Number(cell.dataset.c)];
  }
  function startPath(pos){
    if(completed)return;
    const ep=endpoints.get(key(...pos)); if(!ep)return;
    const old=paths[ep.color];
    if(old) paths[ep.color]=null;
    active={color:ep.color,cells:[pos],startEnd:ep.end};
    moves++; $('movesText').textContent=`الحركات: ${moves}`;
    draw();
  }
  function extendPath(pos){
    if(!active||!pos)return;
    const cells=active.cells, last=cells[cells.length-1];
    if(pos[0]===last[0]&&pos[1]===last[1])return;
    if(Math.abs(pos[0]-last[0])+Math.abs(pos[1]-last[1])!==1)return;
    const ep=endpoints.get(key(...pos));
    if(cells.length>1&&pos[0]===cells[cells.length-2][0]&&pos[1]===cells[cells.length-2][1]){cells.pop();draw();return;}
    if(cells.some(([r,c])=>r===pos[0]&&c===pos[1]))return;
    if(occupiedByOther(...pos,active.color))return;
    if(ep&&ep.color!==active.color)return;
    if(ep&&ep.color===active.color&&ep.end===active.startEnd)return;
    cells.push(pos); draw();
    if(ep&&ep.color===active.color&&ep.end!==active.startEnd){
      paths[active.color]=cells.slice();active=null;draw();checkWin();
    }
  }
  function checkWin(){
    const total=levels[levelIndex % levels.length].length;
    if(paths.filter(Boolean).length===total){
      completed=true;$('statusText').textContent='أحسنت! أكملت جميع المسارات.';
      $('nextBtn').disabled=false;
    }
  }
  board.addEventListener('pointerdown',e=>{
    const pos=cellFromEvent(e);if(!pos)return;
    const ep=endpoints.get(key(...pos));if(!ep)return;
    board.setPointerCapture(e.pointerId);startPath(pos);e.preventDefault();
  });
  board.addEventListener('pointermove',e=>{if(active)extendPath(cellFromEvent(e));});
  board.addEventListener('pointerup',()=>{if(active){active=null;draw();}});
  board.addEventListener('pointercancel',()=>{if(active){active=null;draw();}});
  $('startBtn').addEventListener('click',()=>{homeScreen.classList.add('hidden');gameScreen.classList.remove('hidden');setup();});
  $('homeBtn').addEventListener('click',()=>{gameScreen.classList.add('hidden');homeScreen.classList.remove('hidden');});
  $('resetBtn').addEventListener('click',setup);
  $('prevBtn').addEventListener('click',()=>{levelIndex=Math.max(0,levelIndex-1);setup();});
  $('nextBtn').addEventListener('click',()=>{levelIndex++;setup();});
  $('hintBtn').addEventListener('click',()=>{$('statusText').textContent='تلميح: ابدأ من إحدى النقطتين، وتحرك خانة واحدة في كل مرة.';});
})();
