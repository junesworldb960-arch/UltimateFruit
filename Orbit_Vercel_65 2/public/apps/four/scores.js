"use strict";

const Scores=(() => {
  const countSolves=r=>Object.values(r.modeSolves || {}).reduce((sum,value)=>sum+(Number(value)||0),0);
  const perfectPacks=r=>Object.values(r.packBests || {}).filter(result=>result.solved===5).length;
  const skill=(r,name)=>r.skillStats?.[name] || 0;
  const formatNumber=n=>Number(n).toLocaleString("en-US");
  const formatTime=ms=>(ms/1000).toFixed(2)+" s";
  const daySize=86400000;
  const numberTiers=[1,5,10,25,50,100,250,500];

  function longestStreak(r) {
    const days=new Set([...Object.keys(r.daily || {}),...Object.keys(r.dailyWide || {})].map(day=>Date.parse(day+"T00:00:00Z")).filter(Number.isFinite));
    let best=0;
    for (const day of days) {
      if (days.has(day-daySize)) continue;
      let length=1;
      while (days.has(day+length*daySize)) length++;
      best=Math.max(best,length);
    }
    return best;
  }

  const tracks=[
    ["Solving","Puzzle solver","tracked solves",countSolves,[1,10,50,100,250,500,1000,2500]],
    ["Solving","Solo work","solves without hints",r=>skill(r,"unaided"),numberTiers],
    ["Solving","Explorer","different boards solved",r=>Object.keys(r.skillStats?.unique || {}).length,[1,10,25,50,100,250,500,1000]],
    ["Arithmetic","Fraction ace","solves using fractions",r=>skill(r,"fraction"),[1,3,5,10,25,50,100,250]],
    ["Arithmetic","Below zero","solves using negative intermediates",r=>skill(r,"negative"),[1,3,5,10,25,50,100,250]],
    ["Arithmetic","Big numbers","solves with at least one tile 75+",r=>skill(r,"large"),numberTiers],
    ["Speed","Clock climber","points in one clock run",r=>r.clock[0] || 0,[150,200,250,350,500,750,1000,1500]],
    ["Speed","Quick thinker","practice solves within 15 seconds",r=>skill(r,"quick"),numberTiers],
    ["Speed","Ladder climber","ladder runs completed",r=>r.ladderRuns || 0,[1,3,5,10,20,35,50,100]],
    ["Challenges","Pack collector","packs finished",r=>Object.keys(r.packBests || {}).length,[1,5,10,25,50,100,250,512]],
    ["Challenges","Perfect pack","different packs with all five boards solved",perfectPacks,[1,5,10,25,50,100,200,500]],
    ["Challenges","Solution hunter","solution hunts completed",r=>r.modeSolves.hunt || 0,[1,3,5,10,25,50,100,250]],
    ["Daily","Daily regular","different daily boards solved",r=>new Set([...Object.keys(r.daily),...Object.keys(r.dailyWide)]).size,[1,3,7,14,30,60,120,365]],
    ["Daily","Streak keeper","days in your longest streak",longestStreak,[2,3,5,7,14,21,30,60]],
    ["Lab","Vault specialist","Vault boards solved",r=>r.modeSolves.vaultPlay || 0,numberTiers],
    ["Lab","Notebook keeper","boards bookmarked",r=>r.favorites.length,[1,5,10,20,35,50,100,250]]
  ];
  const categories=[...new Set(tracks.map(track=>track[0]))];
  const awardCount=tracks.reduce((total,track)=>total+track[4].length,0);
  const rankings={
    clock:{label:"Score",value:r=>r.clock[0] || 0,display:formatNumber,asc:false,mode:"clock",action:"Play Beat the Clock"},
    solves:{label:"Solves",value:countSolves,display:formatNumber,asc:false,mode:"practice",action:"Play Practice"},
    ladder:{label:"Time",value:r=>r.ladderBest || 0,display:formatTime,asc:true,mode:"ladder",action:"Play Ladder"},
    practice:{label:"Time",value:r=>r.fastest || 0,display:formatTime,asc:true,mode:"practice",action:"Play Practice"},
    streak:{label:"Days",value:longestStreak,display:formatNumber,asc:false,mode:"daily",action:"Play Daily"},
    packs:{label:"Perfect packs",value:perfectPacks,display:formatNumber,asc:false,mode:null,action:"Browse packs"}
  };

  function recordSkills() {
    const stats=records.skillStats ||= {};
    const add=name=>{ stats[name]=(stats[name] || 0)+1; };
    if (!state.assisted) add("unaided");
    if (state.history.some(move=>move.slots.some(tile=>tile && tile.value.d!==1))) add("fraction");
    if (state.history.some(move=>move.slots.some(tile=>tile && tile.value.n<0))) add("negative");
    if (state.row.slice(0,4).some(tile=>tile>=75)) add("large");
    if (state.mode==="practice" && elapsedMs()<=15000) add("quick");
    const unique=stats.unique ||= {};
    if (Object.keys(unique).length<3000) {
      unique[state.target+"."+state.row.slice(0,4).sort((a,b)=>a-b).join(".")]=1;
    }
  }

  function achievements() {
    const category=$("awardCategory").value;
    const filter=$("awardFilter").value;
    let earned=0;
    const cards=[];
    for (const [group,title,unit,getValue,tiers] of tracks) {
      const value=getValue(records);
      let nextFound=false;
      tiers.forEach((target,index)=>{
        const done=value>=target;
        if (done) earned++;
        if (category && group!==category) return;
        if (filter==="earned" && !done || filter==="locked" && done || filter==="next" && (done || nextFound)) return;
        if (!done) nextFound=true;
        const card=node("article",undefined,done ? "award earned" : "award");
        const progress=node("progress");
        progress.max=target;
        progress.value=Math.min(value,target);
        progress.setAttribute("aria-label",title+" tier "+(index+1));
        card.append(node("strong",(done ? "✓ " : "")+title+" "+(index+1)),
          node("small",formatNumber(target)+" "+unit),progress,
          node("small",formatNumber(Math.min(value,target))+" / "+formatNumber(target)));
        cards.push(card);
      });
    }
    $("awardTotal").textContent=formatNumber(earned)+" of "+awardCount+" earned";
    $("profileBadges").replaceChildren(...(cards.length ? cards : [node("p","No achievements match this filter.")]));
  }

  function standings() {
    const rank=rankings[$("rankMode").value] || rankings.clock;
    const ownKey=Profiles.recordKey();
    const rows=Profiles.scoreProfiles().map(p=>({...p,value:rank.value(p.key===ownKey ? records : readRecords(p.key))}))
      .filter(row=>Number.isFinite(row.value)&&row.value>0)
      .sort((a,b)=>(rank.asc ? a.value-b.value : b.value-a.value)||a.name.localeCompare(b.name));
    let place=0;
    rows.forEach((row,index)=>{
      if (index===0 || row.value!==rows[index-1].value) place=index+1;
      row.place=place;
    });
    return {rank,rows,ownKey};
  }

  function render() {
    const {rank,rows,ownKey}=standings();
    $("rankValue").textContent=rank.label;
    $("rankPlay").textContent=rank.action;
    $("rankCsv").disabled=!rows.length;
    $("rankStatus").textContent=rows.length ? rows.length+(rows.length===1 ? " ranked player" : " ranked players")
      : "Play this mode to post the first local score.";
    $("rankRows").replaceChildren(...rows.map(row=>{
      const self=row.key===ownKey;
      const line=node("tr",undefined,self ? "rank-self" : "");
      line.append(node("td",row.place),node("td",row.name+(self ? " (you)" : "")),node("td",rank.display(row.value)));
      return line;
    }));
    list($("rankRuns"),records.clock.map((score,index)=>(index+1)+". "+formatNumber(score)+" points"),"Finish a clock run to set a high score.");
  }

  function resetDialog() {
    const ownKey=Profiles.recordKey();
    const field=node("input");
    field.autocomplete="off";
    field.setAttribute("aria-label","Type RESET to confirm");
    const keep=node("input");
    keep.type="checkbox";keep.checked=false;
    const label=node("label","Keep notebook and bookmarks","check-control");
    label.prepend(keep);
    const confirm=node("button","Reset my data","reset-danger");
    confirm.disabled=true;
    const feedback=node("p");
    feedback.setAttribute("role","status");
    field.addEventListener("input",()=>{confirm.disabled=field.value.trim()!=="RESET";});
    confirm.addEventListener("click",()=>{
      if (field.value.trim()!=="RESET" || Profiles.recordKey()!==ownKey) return;
      const next=freshRecords();
      next.range=records.range;
      next.resetAt=Date.now();
      if (keep.checked) Object.assign(next,{favorites:records.favorites,puzzleNotes:records.puzzleNotes,deskPad:records.deskPad});
      try { window.OrbitStorage.setItem(ownKey,JSON.stringify(next)); }
      catch { feedback.textContent="Couldn’t reset data on this browser.";return; }
      records=next;
      $("numberRange").value=next.range;
      updateHuntCounts();
      setMode("practice");
      showView("progress");
      dialog("Progress reset",node("p",(Profiles.current()?.username || "Guest")+" scores and run history have been reset."));
    });
    dialog("Reset my data",node("p","Clear scores, achievements, and run history for "+(Profiles.current()?.username || "Guest")+". Select the checkbox to retain notebook entries, bookmarks, and their associated milestones."),
      node("p","Type RESET to confirm."),label,field,confirm,feedback);
    field.focus();
  }

  for(const category of categories) $("awardCategory").append(node("option",category));
  $("awardCategory").addEventListener("change",achievements);
  $("awardFilter").addEventListener("change",achievements);
  $("rankMode").addEventListener("change",render);
  $("rankPlay").addEventListener("click",()=>{
    const rank=rankings[$("rankMode").value] || rankings.clock;
    if (rank.mode) playMode(rank.mode);
    else showView("friends");
  });
  $("rankCsv").addEventListener("click",()=>{
    const {rank,rows}=standings();
    const csv="Rank,Player,"+rank.label+"\n"+rows.map(row=>[row.place,
      /^[=+\-@]/.test(row.name) ? "'"+row.name : row.name,rank.display(row.value).replaceAll(",","")].join(",")).join("\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const link=node("a");link.href=url;link.download="twenty-four-high-scores.csv";link.click();
    setTimeout(()=>URL.revokeObjectURL(url),3000);
  });
  $("openReset").addEventListener("click",resetDialog);
  window.addEventListener("storage",event=>{
    if (event.key!==NexusAccount.scope(Profiles.recordKey())) return;
    const fresh=readRecords();
    if ((fresh.resetAt || 0)>(records.resetAt || 0)) {
      records=fresh;
      $("numberRange").value=records.range;
      updateHuntCounts();
      setMode("practice");
      showView(view==="game" ? "game" : view);
    } else if (view==="leaderboard") render();
  });
  return {render,achievements,recordSkills};
})();
