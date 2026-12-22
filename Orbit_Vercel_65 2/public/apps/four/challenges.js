"use strict";

const inviteOptions=[
  ["wide",5],["wide",10],["wide",20],["classic",5],["classic",10],["classic",20],["mega",5],["mega",10],["mega",20]
];
const inviteLetters="ABCDEFGHJ";
const inviteAlphabet="23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const packGroups=[
  {name:"Warm-up",detail:"Build confidence with flexible boards.",pool:allRows.filter(row => row[4] >= 6 && row[5] === 0)},
  {name:"Classic cards",detail:"All tiles are between 1 and 13.",pool:CATALOG},
  {name:"One way",detail:"Each board has exactly one solution.",pool:allRows.filter(row => row[4] === 1)},
  {name:"Many methods",detail:"Each board has at least eight solutions.",pool:allRows.filter(row => row[4] >= 8)},
  {name:"Fraction focus",detail:"These methods need fractional intermediates.",pool:allRows.filter(row => row[5] >= 3)},
  {name:"Big numbers",detail:"Every board has a tile from 70 to 100.",pool:WIDE_CATALOG.filter(row => row[3] >= 70)},
  {name:"Tight spots",detail:"Exactly two solutions per board.",pool:allRows.filter(row => row[4] === 2)},
  {name:"Mixed bag",detail:"Five boards drawn from the full Archive.",pool:allRows}
];
const packsPerGroup=128;
const packCount=packGroups.length*packsPerGroup;
const packSize=5;

function packCode(id) { return "P"+String(id).padStart(4,"0"); }
function packGroup(id) { return packGroups[Math.floor((id-1)/packsPerGroup)]; }
function packTitle(id) { return packGroup(id).name+" · "+packCode(id); }
function packDeck(id) {
  const pool=packGroup(id).pool;
  const picked=new Set();
  const deck=[];
  let random=hash("pack-v1:"+id) || 1;
  for (let index=0;index<packSize;index++) {
    random^=random<<13;
    random^=random>>>17;
    random^=random<<5;
    let at=(random>>>0)%pool.length;
    while (picked.has(at)) at=(at+1)%pool.length;
    picked.add(at);
    deck.push(pool[at]);
  }
  return deck;
}
function parseInvite(value) {
  const input=value.trim().toUpperCase().replace(/[\s-]/g,"");
  const packMatch=/^P(\d{1,4})$/.exec(input);
  if (packMatch) {
    const id=Number(packMatch[1]);
    if (id>=1 && id<=packCount) return {invite:packCode(id),size:packSize,seed:packCode(id),packId:id};
    return null;
  }
  const match=/^F([A-HJ])([2-9A-HJ-NP-Z]{5})$/.exec(input);
  if (!match) return null;
  const [range,size]=inviteOptions[inviteLetters.indexOf(match[1])];
  return {invite:"F"+match[1]+"-"+match[2],range,size,seed:"f"+match[2].toLowerCase()};
}
function createInvite(range,size) {
  const option=inviteOptions.findIndex(([r,n]) => r === range && n === size);
  const bytes=crypto.getRandomValues(new Uint8Array(5));
  const seed=Array.from(bytes,byte => inviteAlphabet[byte % inviteAlphabet.length]).join("");
  return parseInvite("F"+inviteLetters[option]+"-"+seed);
}
function parseChallenge(value) {
  const result=/^R1-([A-Z0-9-]+)-(\d{1,2})-(\d{1,10})$/i.exec(value.trim());
  if (result) {
    const match=parseInvite(result[1]);
    if (!match || Number(result[2])>match.size) return null;
    return {...match,opponent:{solved:Number(result[2]),seconds:Number(result[3])}};
  }
  return parseInvite(value) || parseBattleCode(value);
}
function challengeResultCode() {
  return "R1-"+state.battleInvite+"-"+state.solved+"-"+Math.ceil(state.battleTime/1000);
}
function compareResults(mine,opponent) {
  const delta=mine.solved-opponent.solved || opponent.seconds-mine.seconds;
  return "You: "+mine.solved+" in "+timeText(mine.seconds)+". Friend: "+opponent.solved+" in "+timeText(opponent.seconds)+". "+
    (delta===0 ? "It’s a tie." : delta>0 ? "You won." : "Your friend won.");
}
function matchComparison(opponent) {
  return compareResults({solved:state.solved,seconds:Math.ceil(state.battleTime/1000)},opponent);
}
function joinChallenge(match) {
  if (match.opponent && match.invite && state.mode === "battle" && state.phase === "finished" && state.battleInvite === match.invite) {
    state.opponent=match.opponent;
    writing(matchComparison(match.opponent),"good");
    showView("game");
    return;
  }
  const saved=match.opponent && records.challengeRuns?.find(run => run.invite === match.invite);
  if (saved) {
    const play=node("button","Replay challenge","primary");
    play.addEventListener("click",() => {
      $("dialog").close();
      setMode("battle",match);
      showView("game");
    });
    dialog("Compare scores",node("p",compareResults(saved,match.opponent)),play);
    return;
  }
  setMode("battle",match);
  showView("game");
}
function copyField(value,label,buttonLabel,feedback) {
  const field=node("input");
  field.value=value;
  field.readOnly=true;
  field.setAttribute("aria-label",label);
  const copy=node("button",buttonLabel);
  copy.addEventListener("click",() => copyTo(field,feedback));
  const pair=node("div",undefined,"dialog-row");
  pair.append(field,copy);
  return pair;
}
function shareLink(invite) {
  const href=routeHref("game",{join:invite});
  return offline ? invite
    : new URL(href,location.href).href;
}
function openChallengeTools() {
  const finished=state.phase === "finished";
  const invite=state.battleInvite;
  const feedback=node("p");
  feedback.setAttribute("role","status");
  const parts=[
    node("p",finished ? "Share your result code. Your friend can paste it on the Friends page to compare scores."
      : "Share the join code or link. Everyone gets the same boards in the same order."),
    copyField(finished ? challengeResultCode() : invite,finished ? "Your result code" : "Join code",finished ? "Copy result" : "Copy code",feedback)
  ];
  if(!offline)parts.push(copyField(shareLink(invite),"Online invite link","Copy link",feedback));
  if (finished && state.opponent) parts.push(node("p",matchComparison(state.opponent)));
  const lobby=node("button",finished ? "Compare a result" : "Open Friends");
  lobby.addEventListener("click",() => {
    $("dialog").close();
    showView("friends");
    if (finished) $("joinCode").focus({preventScroll:true});
  });
  parts.push(lobby,feedback);
  dialog(finished ? "Challenge result" : "Invite a friend",...parts);
}
function showInvite(match) {
  const summary=$("inviteSummary");
  const feedback=node("p",undefined,"form-status");
  feedback.setAttribute("role","status");
  const play=node("button","Play challenge","primary");
  play.addEventListener("click",() => joinChallenge(match));
  const children=[
    node("p",match.size+" boards · "+(match.range==="mega"?"1–1,000 tiles":match.range === "classic" ? "1–13 tiles" : "1–100 tiles")),
    copyField(match.invite,"Your join code","Copy code",feedback)
  ];
  if(!offline)children.push(copyField(shareLink(match.invite),"Online challenge link","Copy link",feedback));
  children.push(play,feedback);
  summary.replaceChildren(...children);
  summary.hidden=false;
}
function packResult(id) { return records.packBests?.[packCode(id)] || null; }
function recordChallengeFinish() {
  const latest={invite:state.battleInvite,solved:state.solved,seconds:Math.ceil(state.battleTime/1000)};
  records.challengeRuns=[latest,...(records.challengeRuns || []).filter(run => run.invite!==latest.invite)].slice(0,30);
  if (state.packId) recordPackResult(state.packId,state.solved,state.battleTime);
  saveRecords();
}
function recordPackResult(id,solved,milliseconds) {
  const previous=packResult(id);
  if (!previous || solved>previous.solved || solved===previous.solved && milliseconds<previous.milliseconds) {
    records.packBests ||= {};
    records.packBests[packCode(id)]={solved,milliseconds};
  }
}
const packs={page:0,size:12};
function matchingPacks() {
  const collection=$("packCategory").value;
  let query=$("packSearch").value.trim().toLowerCase();if(/^p?\d{1,4}$/.test(query))query=packCode(Number(query.replace("p",""))).toLowerCase();
  const first=collection === "" ? 1 : Number(collection)*packsPerGroup+1;
  const count=collection === "" ? packCount : packsPerGroup;
  return Array.from({length:count},(_,index) => first+index).filter(id =>
    (!query || packTitle(id).toLowerCase().includes(query)) && (!$("packUnplayed").checked || !packResult(id)));
}
function renderPacks() {
  const matches=matchingPacks();
  const totalPages=Math.max(1,Math.ceil(matches.length/packs.size));
  packs.page=Math.max(0,Math.min(packs.page,totalPages-1));
  const start=packs.page*packs.size;
  const visible=matches.slice(start,start+packs.size);
  const cards=visible.map(id => {
    const pack=packGroup(id);
    const best=packResult(id);
    const card=node("article",undefined,"pack-card");
    const play=node("button","Play "+packCode(id),"primary");
    play.addEventListener("click",() => joinChallenge(parseInvite(packCode(id))));
    const share=node("button","Share");
    share.setAttribute("aria-label","Share "+packCode(id));
    share.addEventListener("click",() => {
      const feedback=node("p");
      feedback.setAttribute("role","status");
      const parts=[node("p",pack.detail),copyField(packCode(id),"Pack code","Copy code",feedback)];
      if(!offline)parts.push(copyField(shareLink(packCode(id)),"Online pack link","Copy link",feedback));
      dialog(packTitle(id),...parts,feedback);
    });
    const actions=node("div",undefined,"page-actions");
    actions.append(play,share);
    card.append(node("h3",packTitle(id)),node("p",pack.detail),
      node("small",best ? "Best "+best.solved+"/5 · "+timeText(best.milliseconds/1000) : "5 boards"),actions);
    return card;
  });
  $("packResults").replaceChildren(...cards);
  $("packStatus").textContent=matches.length
    ? (start+1)+"–"+(start+visible.length)+" of "+matches.length.toLocaleString("en")+" packs"
    : "No packs match these filters.";
  $("packPages").textContent=matches.length ? "Page "+(packs.page+1)+" of "+totalPages : "";
  $("packPrev").disabled=packs.page<=0;
  $("packNext").disabled=packs.page>=totalPages-1;
  $("packShuffle").disabled=matches.length===0;
}
$("joinForm").addEventListener("submit",event => {
  event.preventDefault();
  const match=parseChallenge($("joinCode").value);
  if (!match) {
    $("joinStatus").textContent="Enter a complete challenge code, pack code from P0001 to P1024, or result code.";
    return;
  }
  $("joinStatus").textContent="";
  joinChallenge(match);
});
$("createChallenge").addEventListener("submit",event => {
  event.preventDefault();
  showInvite(createInvite($("friendRange").value,Number($("friendLength").value)));
});
packGroups.forEach(({name},index) => {
  const option=node("option",name);
  option.value=String(index);
  $("packCategory").append(option);
});
for (const id of ["packCategory","packSearch","packUnplayed"]) {
  $(id).addEventListener(id === "packSearch" ? "input" : "change",() => {
    packs.page=0;
    renderPacks();
  });
}
$("packPrev").addEventListener("click",() => { packs.page--; renderPacks(); });
$("packNext").addEventListener("click",() => { packs.page++; renderPacks(); });
$("packShuffle").addEventListener("click",() => {
  const matches=matchingPacks();
  if (matches.length) joinChallenge(parseInvite(packCode(matches[Math.floor(Math.random()*matches.length)])));
});

const comfortKey="twenty-four-lab-board-v1";
const comfortOptions={large:"comfortLarge",contrast:"comfortContrast",focus:"comfortFocus"};
let comfort={large:matchMedia("(max-width:500px) and (pointer:coarse)").matches,contrast:false,focus:false};
try { comfort={...comfort,...JSON.parse(window.OrbitStorage.getItem(comfortKey) || "{}")}; } catch {}
function applyComfort() {
  for (const [name,id] of Object.entries(comfortOptions)) {
    $("gamePage").toggleAttribute("data-"+name,!!comfort[name]);
    $(id).checked=!!comfort[name];
  }
}
for (const [name,id] of Object.entries(comfortOptions)) {
  $(id).addEventListener("change",() => {
    comfort[name]=$(id).checked;
    try { window.OrbitStorage.setItem(comfortKey,JSON.stringify(comfort)); } catch {}
    applyComfort();
  });
}
$("comfortOpen").addEventListener("click",() => {
  $("comfortPanel").hidden=!$("comfortPanel").hidden;
  $("comfortOpen").setAttribute("aria-expanded",!$("comfortPanel").hidden);
});
applyComfort();
