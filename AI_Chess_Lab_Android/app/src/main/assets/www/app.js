const $ = id => document.getElementById(id);
const symbols = {K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘",P:"♙",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
let board = Array.from({length:8},()=>Array(8).fill(""));
let turn="w", selected=null, editPiece=null, flipped=false, worker=null, engineReady=false, searching=false;
let history=[], undoStack=[];
const startFen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
function loadStart(){loadFen(startFen,false);history=[];undoStack=[];renderHistory();}
function saveUndo(){undoStack.push({board:board.map(r=>r.slice()),turn});if(undoStack.length>80)undoStack.shift();}
function coords(r,c){return String.fromCharCode(97+c)+(8-r);}
function boardFen(){
  const rows=board.map(row=>{let s="",empty=0;for(const p of row){if(!p)empty++;else{if(empty){s+=empty;empty=0;}s+=p;}}if(empty)s+=empty;return s;});
  return rows.join("/")+" "+turn+" - - 0 1";
}
function render(){
  const el=$("board");el.innerHTML="";
  for(let vr=0;vr<8;vr++)for(let vc=0;vc<8;vc++){
    const r=flipped?7-vr:vr,c=flipped?7-vc:vc,p=board[r][c],sq=document.createElement("button");
    sq.className="square "+((r+c)%2===0?"light":"dark")+(selected&&selected[0]===r&&selected[1]===c?" selected":"")+(p?(p===p.toUpperCase()?" white-piece":" black-piece"):"");
    sq.type="button";sq.dataset.r=r;sq.dataset.c=c;sq.setAttribute("aria-label",coords(r,c)+(p?" "+p:""));
    if(vc===0)sq.innerHTML=`<span class="coord">${8-r}</span>`;
    if(p)sq.insertAdjacentHTML("beforeend",`<span class="piece">${symbols[p]}</span>`);
    if(vr===7)sq.insertAdjacentHTML("beforeend",`<span class="coord" style="left:auto;right:4px;top:auto;bottom:2px">${String.fromCharCode(97+c)}</span>`);
    sq.addEventListener("click",()=>tapSquare(r,c));
    sq.addEventListener("dragover",e=>e.preventDefault());
    sq.addEventListener("drop",e=>{e.preventDefault();const from=JSON.parse(e.dataTransfer.getData("text/plain")||"null");if(from)movePiece(from[0],from[1],r,c);});
    if(p){sq.draggable=true;sq.addEventListener("dragstart",e=>e.dataTransfer.setData("text/plain",JSON.stringify([r,c])));}
    el.appendChild(sq);
  }
  $("fenBox").value=boardFen();
}
function tapSquare(r,c){
  if(editPiece!==null){saveUndo();board[r][c]=editPiece==="erase"?"":editPiece;selected=null;render();return;}
  if(selected){const [sr,sc]=selected;if(sr===r&&sc===c){selected=null;render();return;}if(board[sr][sc]){movePiece(sr,sc,r,c);return;}}
  if(board[r][c]){selected=[r,c];render();}
}
function movePiece(sr,sc,tr,tc){
  if(sr===tr&&sc===tc)return;saveUndo();
  const piece=board[sr][sc],captured=board[tr][tc];
  board[tr][tc]=piece;board[sr][sc]="";turn=turn==="w"?"b":"w";selected=null;
  history.push(`${coords(sr,sc)} → ${coords(tr,tc)}${captured?" × "+captured:""}`);
  render();renderHistory();$("bestMove").textContent="—";$("eval").textContent="—";$("engineNote").textContent="Позиция изменилась. Запусти анализ заново.";
}
function renderHistory(){const h=$("history");h.innerHTML=history.length?history.slice().reverse().map((x,i)=>`<div class="history-item">${history.length-i}. ${x}</div>`).join(""):"Пока ходов нет";}
function loadFen(fen,keepUndo=true){
  try{
    const parts=fen.trim().split(/\s+/);if(parts.length<2)throw Error("Неполный FEN");
    const rows=parts[0].split("/");if(rows.length!==8)throw Error("В FEN должно быть 8 рядов");
    const next=rows.map(row=>{const a=[];for(const ch of row){if(/[1-8]/.test(ch))for(let i=0;i<Number(ch);i++)a.push("");else if(symbols[ch])a.push(ch);else throw Error("Неизвестный символ FEN");}if(a.length!==8)throw Error("В каждом ряду должно быть 8 клеток");return a;});
    if(parts[1]!=="w"&&parts[1]!=="b")throw Error("Неверно указана сторона хода");
    if(keepUndo)saveUndo();board=next;turn=parts[1];selected=null;history=[];render();renderHistory();$("engineNote").textContent="FEN загружен. Можно анализировать, если в позиции по одному королю каждого цвета.";
  }catch(e){$("engineNote").textContent="Ошибка FEN: "+e.message;}
}
function validForEngine(){
  const flat=board.flat();const wk=flat.filter(x=>x==="K").length,bk=flat.filter(x=>x==="k").length;
  if(wk!==1||bk!==1)return "Для Stockfish нужны ровно один белый и один чёрный король.";
  return "";
}
function setStatus(t,cls=""){const s=$("engineStatus");s.className="status "+cls;s.innerHTML=`<span class="dot"></span> ${t}`;}
function startEngine(){
  if(worker)return;
  try{
    worker=new Worker("engine-worker.js");
    worker.onmessage=e=>handleEngine(String(e.data));
    worker.onerror=()=>{setStatus("Ошибка загрузки","error");$("engineNote").textContent="Не удалось загрузить Stockfish. Проверь подключение к интернету и путь к файлам движка в engine-worker.js.";};
    worker.postMessage("uci");
  }catch(e){setStatus("Недоступен","error");$("engineNote").textContent="Браузер не смог создать Worker: "+e.message;}
}
function handleEngine(line){
  if(line==="uciok"){worker.postMessage("isready");return;}
  if(line==="readyok"){engineReady=true;setStatus("Готов","ready");$("engineNote").textContent="Stockfish готов. Анализ выполняется локально на устройстве.";return;}
  if(line.startsWith("info ")){
    const m=line.match(/\bdepth (\d+)/),sc=line.match(/\bscore (cp|mate) (-?\d+)/),pv=line.match(/\bpv (.+)$/);
    if(m)$("engineNote").textContent="Глубина: "+m[1];
    if(sc){let val=sc[1]==="mate"?"Мат за "+sc[2]:((Number(sc[2])/100)*(turn==="w"?1:-1)).toFixed(2);$("eval").textContent=val;let cp=sc[1]==="mate"?(Number(sc[2])>0?1000:-1000):Number(sc[2])*(turn==="w"?1:-1);$("evalBar").style.width=Math.max(2,Math.min(98,50+cp/30))+"%";}
    if(pv)$("bestMove").textContent=pv[1].split(" ")[0];
  }
  if(line.startsWith("bestmove")){searching=false;$("analyzeBtn").disabled=false;$("stopBtn").disabled=true;}
}
function analyze(){
  const err=validForEngine();if(err){$("engineNote").textContent=err;return;}
  if(!worker)startEngine();
  if(!engineReady){$("engineNote").textContent="Stockfish загружается… Нажми «Анализировать» ещё раз после загрузки.";return;}
  if(searching)worker.postMessage("stop");
  worker.postMessage("position fen "+boardFen());
  worker.postMessage("go depth "+$("depthSelect").value);
  searching=true;$("analyzeBtn").disabled=true;$("stopBtn").disabled=false;setStatus("Анализирует…","ready");
}
$("palette").addEventListener("click",e=>{const b=e.target.closest("button[data-piece]");if(!b)return;editPiece=b.dataset.piece;document.querySelectorAll("#palette button").forEach(x=>x.classList.toggle("active",x===b));selected=null;});
$("turnSelect").addEventListener("change",e=>{turn=e.target.value;render();});
$("resetBtn").onclick=()=>{loadStart();editPiece=null;document.querySelectorAll("#palette button").forEach(x=>x.classList.remove("active"));};
$("clearBtn").onclick=()=>{saveUndo();board=Array.from({length:8},()=>Array(8).fill(""));history=[];render();renderHistory();};
$("undoBtn").onclick=()=>{const s=undoStack.pop();if(!s)return;board=s.board;turn=s.turn;history.pop();render();renderHistory();};
$("flipBtn").onclick=()=>{flipped=!flipped;render();};
$("analyzeBtn").onclick=analyze;
$("stopBtn").onclick=()=>{if(worker)worker.postMessage("stop");searching=false;$("analyzeBtn").disabled=false;$("stopBtn").disabled=true;setStatus("Остановлен");};
$("copyFenBtn").onclick=()=>navigator.clipboard.writeText(boardFen()).then(()=>$("engineNote").textContent="FEN скопирован.");
$("copyPromptBtn").onclick=()=>{const prompt="Проанализируй эту шахматную позицию и предложи один следующий ход в формате UCI (например, e2e4). Не выдумывай фигуры. FEN: "+boardFen();navigator.clipboard.writeText(prompt).then(()=>$("engineNote").textContent="Запрос для нейросети скопирован.");};
$("loadFenBtn").onclick=()=>loadFen($("fenInput").value);
let installPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").classList.remove("hidden");});
$("installBtn").onclick=async()=>{if(installPrompt){installPrompt.prompt();installPrompt=null;$("installBtn").classList.add("hidden");}};
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
loadStart();render();startEngine();
