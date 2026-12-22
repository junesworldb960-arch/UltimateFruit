
"use strict";

// All hosted Google sign-in uses the server-verified Orbit account.
function syncGoogleSignInUI(){
 const host=$("googleSignInHost"),fallback=$("googleFallbackBtn"),label=$("googleFallbackLabel");
 if(!host||!fallback)return;
 host.replaceChildren();fallback.hidden=false;fallback.disabled=false;
 if(label)label.textContent="Continue with Google";
 if($("googleSetupDetails"))$("googleSetupDetails").hidden=true;
 const status=$("googleAuthStatus");if(status)status.textContent=location.protocol==="file:"?"Google cloud sign-in requires the deployed Orbit website. Local profiles work offline.":"Use the shared Orbit account across every game.";
}
function openOrbitGoogle(){
 if($("profileDialog").open)$("profileDialog").close();
 window.NexusAccount?.show();
}
let profileAction="login";
function refreshAccount() {
  if(window.NexusAccount?.identity.kind!=='guest'&&!Profiles.current()){
   $("logInOpen").hidden=true;$("accountOpen").hidden=false;$("accountOpen").textContent=window.NexusAccount.identity.name;
   $("accountOpen").closest(".account-actions").removeAttribute("data-pending");return
  }
  const account=Profiles.current();
  $("logInOpen").hidden=!!account;
  $("accountOpen").hidden=!account;
  $("accountOpen").textContent=account ? account.username : "";
  $("accountOpen").closest(".account-actions").removeAttribute("data-pending");
}
function openProfile(action) {
  if(window.NexusAccount?.identity.kind!=='guest'&&!Profiles.current()){window.NexusAccount.show();return}

  profileAction=action;
  const account=Profiles.current();
  const form=action !== "account";
  const signup=action === "signup";
  const isGoogle=!!account && account.provider === "google";
  $("profileTitle").textContent=form ? (signup ? "Create a profile" : "Log in") : account.username;
  if ($("googleAuthSection")) $("googleAuthSection").hidden=!form;
  $("accountTabs").hidden=!form;
  $("profileForm").hidden=!form;
  $("profileDetails").hidden=form;
  if ($("profileGoogleBadge")) $("profileGoogleBadge").hidden=!isGoogle;
  if (isGoogle && $("profileGoogleEmail")) {
    $("profileGoogleEmail").textContent=account.email || "Google account";
    const av=$("profileGoogleAvatar");
    if (av) { if (account.picture) { av.src=account.picture; av.hidden=false; } else { av.removeAttribute("src"); av.hidden=true; } }
  }
  $("profileSummary").textContent=account ? "Your favorites, records and achievements are saved under "+account.username+"." : "";
  $("profileSubmit").textContent=signup ? "Create profile" : "Log in";
  $("profileLogIn").setAttribute("aria-pressed",action === "login");
  $("profileSignUp").setAttribute("aria-pressed",signup);
  $("profilePass").autocomplete=signup ? "new-password" : "current-password";
  $("profilePass").value="";
  $("profileShowPass").checked=false;
  $("profilePass").type="password";
  $("profileMessage").textContent="";
  if (!$("profileDialog").open) $("profileDialog").showModal();
  if (form) { syncGoogleSignInUI(); $("profileName").focus(); }
}
function swapPlayer() {
  records=readRecords();
  $("numberRange").value=Object.hasOwn(catalogs,records.range) ? records.range : "wide";
  updateHuntCounts();
  setMode("practice");
  refreshAccount();
  showView("home");
  $("profileDialog").close();
  (Profiles.current() ? $("accountOpen") : $("logInOpen")).focus({preventScroll:true});
}
$("logInOpen").addEventListener("click",() => openProfile("login"));
$("accountOpen").addEventListener("click",() => openProfile("account"));
$("profileLogIn").addEventListener("click",() => openProfile("login"));
$("profileSignUp").addEventListener("click",() => openProfile("signup"));
$("profileClose").addEventListener("click",() => $("profileDialog").close());
$("profileProgress").addEventListener("click",() => {
  $("profileDialog").close();
  showView("progress");
});
$("profileLogOut").addEventListener("click",() => {
  Profiles.logOut();
  swapPlayer();
});
$("profileForm").addEventListener("submit",async event => {
  event.preventDefault();
  const submit=$("profileSubmit");
  if (submit.disabled) return;
  const register=profileAction === "signup";
  submit.disabled=true;
  $("profileLogIn").disabled=true;
  $("profileSignUp").disabled=true;
  $("profileMessage").textContent="";
  try {
    const args=[$("profileName").value,$("profilePass").value];
    if (register) await Profiles.signUp(...args);
    else await Profiles.logIn(...args);
    $("profileForm").reset();
    swapPlayer();
  } catch (error) {
    $("profileMessage").textContent=error.message;
  } finally {
    submit.disabled=false;
    $("profileLogIn").disabled=false;
    $("profileSignUp").disabled=false;
  }
});
$("profileShowPass").addEventListener("change",() => {
  $("profilePass").type=$("profileShowPass").checked ? "text" : "password";
});
if ($("googleFallbackBtn")) $("googleFallbackBtn").addEventListener("click",openOrbitGoogle);
$("copyBoard").addEventListener("click",() => showCode({goal:state.target,tiles:state.row.slice(0,4)}));
refreshAccount();

const vaultGoals=[12,18,24,36,48,60,72,100,120,144,200,256];
const styles={
  balance:"Balance two sums",multiply:"Multiply a difference",products:"Compare products",
  divide:"Divide a product",fraction:"Use a fraction",factor:"Multiply a sum",sum:"Add all four"
};
const vault={page:0,size:12,saved:false,byGoal:new Map(),pending:new Map(),visible:[],version:0};

function decodeVault(line) {
  const [goal,sequence,style,solution,first]=line.split("\t");
  return {goal:Number(goal),tiles:sequence.split(",").map(Number),style,solution,first};
}
function encodePuzzle(puzzle) {
  return "24P1."+puzzle.goal+"."+puzzle.tiles.join(".");
}
function decodePuzzle(code) {
  const match=/^24P1\.(\d{1,4})\.(\d{1,4})\.(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/i.exec(code.trim());
  if (!match) return null;
  const [goal,...tiles]=match.slice(1).map(Number);
  return goal >= 1 && goal <= 1000 && tiles.every(tile => tile >= 1 && tile <= 1000) ? {goal,tiles} : null;
}
function favoriteKey(puzzle) {
  return encodePuzzle({goal:puzzle.goal,tiles:puzzle.tiles.slice().sort((a,b)=>a-b)});
}
function isFavorite(puzzle) {
  return records.favorites.some(saved => favoriteKey(saved) === favoriteKey(puzzle));
}
function toggleFavorite(puzzle) {
  const code=favoriteKey(puzzle);
  if (isFavorite(puzzle)) records.favorites=records.favorites.filter(saved => favoriteKey(saved) !== code);
  else records.favorites.push(puzzle);
  saveRecords();
}
function toSymbols(expression) {
  return expression.replaceAll("*","×").replaceAll("/","÷").replaceAll("-","−");
}
function playStandalone(puzzle,mode) {
  setMode(mode);
  loadRound(puzzle.tiles,"ready",puzzle.goal);
  showView("game");
}
function showCode(puzzle) {
  const code=node("input");
  code.readOnly=true;
  code.value=encodePuzzle(puzzle);
  code.setAttribute("aria-label","Puzzle code");
  const copy=node("button","Copy code");
  const row=node("div",undefined,"dialog-row");
  row.append(code,copy);
  const feedback=node("p");
  feedback.setAttribute("role","status");
  copy.addEventListener("click",() => copyTo(code,feedback));
  if (!offline) {
    const link=node("input");
    link.readOnly=true;
    link.value=new URL(routeHref("game",{puzzle:code.value}),location.href).href;
    link.setAttribute("aria-label","Puzzle link");
    const copyLink=node("button","Copy link");
    copyLink.addEventListener("click",() => copyTo(link,feedback));
    const linkRow=node("div",undefined,"dialog-row");
    linkRow.append(link,copyLink);
    dialog("Share puzzle",node("p","Send the link to open this board directly, or import its code in Builder."),linkRow,row,feedback);
  } else {
    dialog("Puzzle code",node("p","Paste this code into Puzzle Builder to play the same board."),row,feedback);
  }
}
function showWorked(puzzle) {
  const share=node("button","Share code");
  share.addEventListener("click",() => showCode(puzzle));
  if (!puzzle.solution) {
    showSolutionList("Saved puzzle",Engine.solve(puzzle.tiles,puzzle.goal),share,puzzle.goal);
    return;
  }
  dialog("Worked solution",
    node("p","First move · "+toSymbols(puzzle.first)),
    node("p",toSymbols(puzzle.solution)+" = "+puzzle.goal,"expression"),
    share);
}
function vaultCard(puzzle) {
  const card=node("article",undefined,"vault-card");
  const tileStrip=node("div",undefined,"mini-tiles");
  tileStrip.append(...puzzle.tiles.map(tile => node("span",tile,"mini-tile")));
  const actions=node("div",undefined,"page-actions");
  const play=node("button","Play","primary");
  const review=node("button","Worked solution");
  const save=node("button",isFavorite(puzzle) ? "Remove favorite" : "Save");
  play.addEventListener("click",() => playStandalone(puzzle,"vaultPlay"));
  review.addEventListener("click",() => showWorked(puzzle));
  save.addEventListener("click",() => {
    toggleFavorite(puzzle);
    if (vault.saved) renderVault();
    else save.textContent=isFavorite(puzzle) ? "Remove favorite" : "Save";
  });
  actions.append(play,review,save);
  const label="Target "+puzzle.goal+(puzzle.style ? " · "+styles[puzzle.style] : " · Custom");
  card.append(tileStrip,node("small",label),actions);
  return card;
}
async function loadVault(goal) {
  if (vault.byGoal.has(goal)) return vault.byGoal.get(goal);
  if (!vault.pending.has(goal)) {
    vault.pending.set(goal,(async () => {
      if (offline || $("vaultData").textContent.length) {
        const index=new Map(vaultGoals.map(value => [value,[]]));
        for (const line of $("vaultData").textContent.trim().split("\n")) {
          const value=Number(line.slice(0,line.indexOf("\t")));
          index.get(value)?.push(line);
        }
        if (index.get(goal).length !== 5000) throw new Error("Incomplete puzzle bank");
        vault.byGoal=index;
      } else {
        const response=await fetch((typeof FOUR_BASE==="string"?FOUR_BASE:"/apps/four")+"/vault/"+goal+".tsv");
        if (!response.ok) throw new Error("Puzzle bank unavailable");
        const rows=(await response.text()).trimEnd().split("\n");
        if (rows.length !== 5000 || !rows[0].startsWith(goal+"\t")) throw new Error("Incomplete puzzle bank");
        vault.byGoal.set(goal,rows);
      }
      return vault.byGoal.get(goal);
    })());
  }
  try { return await vault.pending.get(goal); }
  finally { vault.pending.delete(goal); }
}
function hasTiles(tiles,query) {
  return query.every((tile,index) => tiles.filter(value => value === tile).length >=
    query.slice(0,index+1).filter(value => value === tile).length);
}
async function renderVault() {
  const version=++vault.version;
  $("vaultShuffle").disabled=true;
  $("vaultRetry").hidden=true;
  $("vaultResults").setAttribute("aria-busy","false");
  $("vaultSaved").setAttribute("aria-pressed",vault.saved);
  $("vaultGoal").disabled=vault.saved;
  $("vaultStyle").disabled=vault.saved;
  const tiles=$("vaultSearch").value.trim().split(/[\s,–-]+/).filter(Boolean).map(Number);
  let matches;
  if (vault.saved) {
    matches=records.favorites.filter(puzzle => hasTiles(puzzle.tiles,tiles));
  } else {
    const goal=Number($("vaultGoal").value);
    if (!vault.byGoal.has(goal)) {
      $("vaultStatus").textContent="Loading "+goal+"-target puzzles…";
      $("vaultPagination").hidden=true;
      $("vaultResults").setAttribute("aria-busy","true");
      const placeholders=Array.from({length:3},() => node("div",undefined,"vault-placeholder"));
      placeholders.forEach(placeholder => placeholder.setAttribute("aria-hidden","true"));
      $("vaultResults").replaceChildren(...placeholders);
    }
    try {
      const rows=await loadVault(goal);
      if (view !== "vault" || version !== vault.version) return;
      const style=$("vaultStyle").value;
      matches=rows.filter(line => {
        if (!tiles.length && !style) return true;
        const fields=line.split("\t",3);
        return (!style || fields[2] === style) && hasTiles(fields[1].split(",").map(Number),tiles);
      });
    } catch {
      if (view === "vault" && version === vault.version) {
        $("vaultStatus").textContent="Couldn’t load these puzzles.";
        $("vaultResults").setAttribute("aria-busy","false");
        $("vaultResults").replaceChildren();
        $("vaultRetry").hidden=false;
      }
      return;
    }
  }
  $("vaultResults").setAttribute("aria-busy","false");
  $("vaultPagination").hidden=matches.length <= vault.size;
  vault.visible=matches;
  const pages=Math.max(1,Math.ceil(matches.length/vault.size));
  vault.page=Math.min(vault.page,pages-1);
  const first=vault.page*vault.size;
  $("vaultResults").replaceChildren(...matches.slice(first,first+vault.size).map(item =>
    vaultCard(vault.saved ? item : decodeVault(item))));
  $("vaultStatus").textContent=matches.length ? matches.length.toLocaleString("en")+" matching puzzles"
    : vault.saved ? "No matching favorites." : "No puzzles match these filters.";
  $("vaultPageCount").textContent=matches.length ? "Page "+(vault.page+1)+" of "+pages : "";
  $("vaultPrev").disabled=vault.page === 0;
  $("vaultNext").disabled=vault.page+1 >= pages;
  $("vaultShuffle").disabled=!matches.length;
}
for (const goal of vaultGoals) $("vaultGoal").append(node("option",goal));
$("vaultGoal").value="24";
for (const id of ["vaultGoal","vaultStyle","vaultSearch"]) {
  $(id).addEventListener(id === "vaultSearch" ? "input" : "change",() => {
    vault.page=0;
    renderVault();
  });
}
$("vaultSaved").addEventListener("click",() => { vault.saved=!vault.saved; vault.page=0; renderVault(); });
$("vaultPrev").addEventListener("click",() => { vault.page--; renderVault(); });
$("vaultRetry").addEventListener("click",renderVault);
$("vaultNext").addEventListener("click",() => { vault.page++; renderVault(); });
$("vaultShuffle").addEventListener("click",() => {
  const item=vault.visible[Math.floor(Math.random()*vault.visible.length)];
  if (item) playStandalone(vault.saved ? item : decodeVault(item),"vaultPlay");
});

function inspectStudio(puzzle) {
  $("studioStatus").textContent="";
  const solutions=Engine.solve(puzzle.tiles,puzzle.goal);
  const summary=node("h2",solutions.length ? solutions.length+" "+(solutions.length === 1 ? "solution" : "solutions")+" found" : "This board has no solution");
  const result=$("studioResult");
  result.hidden=false;
  result.replaceChildren(summary);
  if (!solutions.length) {
    result.append(node("p","Change a tile or choose a different target.","subtitle"));
    return;
  }
  const actions=node("div",undefined,"page-actions");
  actions.style.marginTop="12px";
  const play=node("button","Play this puzzle","primary");
  const review=node("button","Show solutions");
  const share=node("button","Share puzzle");
  const solve=node("button","Open in Solver");
  solve.addEventListener("click",() => solver(puzzle));
  const save=node("button",isFavorite(puzzle) ? "Remove favorite" : "Save to favorites");
  play.addEventListener("click",() => playStandalone(puzzle,"studioPlay"));
  review.addEventListener("click",() => showSolutionList("Builder solutions",solutions,null,puzzle.goal));
  share.addEventListener("click",() => showCode(puzzle));
  save.addEventListener("click",() => {
    toggleFavorite(puzzle);
    save.textContent=isFavorite(puzzle) ? "Remove favorite" : "Save to favorites";
  });
  actions.append(play,review,solve,save,share);
  result.append(actions);
}
let studioTimer;
function updateStudio() {
  clearTimeout(studioTimer);
  const form=$("studioForm");
  if (![...form.querySelectorAll("input")].every(input => input.validity.valid)) {
    $("studioResult").hidden=true;
    $("studioStatus").textContent="Use four whole-number tiles (1–1,000) and a target from 1 to 1,000.";
    return;
  }
  const fields=new FormData(form);
  inspectStudio({goal:Number(fields.get("target")),tiles:fields.getAll("tile").map(Number).sort((a,b)=>a-b)});
}
function fillStudio(puzzle) {
  const form=$("studioForm");
  form.elements.target.value=puzzle.goal;
  [...form.querySelectorAll('[name="tile"]')].forEach((input,index) => { input.value=puzzle.tiles[index]; });
  updateStudio();
}
$("studioForm").addEventListener("input",() => {
  clearTimeout(studioTimer);
  $("studioResult").hidden=true;
  $("studioStatus").textContent="Checking puzzle…";
  studioTimer=setTimeout(updateStudio,180);
});
$("studioForm").addEventListener("submit",event => {
  event.preventDefault();
  updateStudio();
});
$("importPuzzle").addEventListener("click",() => {
  const field=node("input");
  field.placeholder="24P1.24.1.2.88.100";
  field.setAttribute("aria-label","Paste puzzle code");
  const feedback=node("p");
  feedback.setAttribute("role","status");
  const form=node("form",undefined,"dialog-row");
  form.append(field,node("button","Load code","primary"));
  form.addEventListener("submit",event => {
    event.preventDefault();
    const puzzle=decodePuzzle(field.value);
    if (!puzzle) {
      feedback.textContent="Enter a complete 24P1 puzzle code.";
      return;
    }
    $("dialog").close();
    fillStudio(puzzle);
    showView("studio",{puzzle:encodePuzzle(puzzle)});
  });
  dialog("Import a puzzle",form,feedback);
  field.focus();
});

$("aboutOpen").addEventListener("click",() => dialog("About Twenty Four Lab",
  node("p","Twenty Four Lab is a four-tile arithmetic game. Play for speed, practice at your own pace, or build puzzles with custom targets."),
  node("p","The Curated Archive groups make-24 boards by exact solution count. The Vault covers 12 targets and includes worked solutions.")));
$("privacyOpen").addEventListener("click",() => dialog("Privacy & use",
  node("p","The game saves progress and favorites in this browser. Local profiles store a username and a salted passphrase hash in browser storage. Clearing that storage removes those saved profiles and records."),
  node("p","Share links carry the four tiles and target. They do not carry profile details. Guest play is available without creating a profile.")));
$("feedbackOpen").addEventListener("click",() => {
  const note=node("textarea");
  note.id="feedbackText";
  note.setAttribute("aria-label","Describe the issue");
  note.placeholder="What happened, and what did you expect?";
  const report=node("textarea");
  report.id="feedbackReport";
  report.readOnly=true;
  report.hidden=true;
  report.setAttribute("aria-label","Bug report text");
  const copy=node("button","Copy bug report","primary");
  const feedback=node("p");
  feedback.setAttribute("role","status");
  copy.addEventListener("click",() => {
    if (!note.value.trim()) { feedback.textContent="Describe the issue first."; note.focus(); return; }
    report.value="Twenty Four Lab bug report\nPage: "+(offline ? location.hash || "#/" : location.pathname)+"\n\n"+note.value.trim();
    report.hidden=false;
    copyTo(report,feedback);
  });
  dialog("Report a bug",node("p","Describe what happened, then copy the report to share with the site owner."),note,copy,report,feedback);
});
restoreRoute();
if (view === "studio" && !$("studioResult").hasChildNodes()) updateStudio();
