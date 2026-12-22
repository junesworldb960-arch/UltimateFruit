"use strict";

const Desk = (() => {
  const page={index:0,size:9};
  const settingsKey="twenty-four-lab-desk-settings-v1";
  let preferences={accent:"lime",hideTimer:false,shortcuts:true};
  try { preferences={...preferences,...JSON.parse(window.OrbitStorage.getItem(settingsKey) || "{}")}; } catch {}
  let stopReplay=()=>{};

  function action(text,run,style) {
    const button=node("button",text,style);
    button.type="button";
    button.addEventListener("click",run);
    return button;
  }

  function update(fields) {
    const next={...records,...fields};
    try {
      window.OrbitStorage.setItem(Profiles.recordKey(),JSON.stringify(next));
      records=next;
      return true;
    } catch {
      return false;
    }
  }

  function notes() { return records.puzzleNotes || {}; }
  function puzzleKey(puzzle) { return favoriteKey(puzzle); }
  function formatPuzzle(puzzle) { return puzzle.tiles.join(" · ")+"  →  "+puzzle.goal; }

  function editNote(puzzle) {
    const field=node("textarea",undefined,"desk-note");
    field.rows=5;
    field.maxLength=2000;
    field.setAttribute("aria-label","Puzzle note");
    const key=puzzleKey(puzzle);
    field.value=notes()[key] || "";
    const status=node("p");
    status.setAttribute("role","status");
    const save=action("Save puzzle note",() => {
      const entries={...notes()};
      const content=field.value.trim();
      if (content) entries[key]=content;
      else delete entries[key];
      const success=update({puzzleNotes:entries});
      status.textContent=success ? "Saved." : "Storage is full or disabled.";
      if (success && view === "desk") renderBoards();
    },"primary");
    dialog("Puzzle note",node("p",formatPuzzle(puzzle)),field,save,status);
    field.focus();
  }

  function openSaved(puzzle) {
    if ($("dialog").open) $("dialog").close();
    playStandalone(puzzle,"studioPlay");
  }

  function toggleBookmark(puzzle) {
    const key=puzzleKey(puzzle);
    const favorites=isFavorite(puzzle)
      ? records.favorites.filter(item => puzzleKey(item) !== key)
      : [...records.favorites,puzzle];
    return update({favorites});
  }

  function savedBoards() {
    const saved=new Map();
    for (const item of records.favorites) saved.set(puzzleKey(item),{puzzle:item,favorite:true});
    for (const [code,value] of Object.entries(notes())) {
      const puzzle=decodePuzzle(code);
      if (puzzle && typeof value==="string") {
        const entry=saved.get(code) || {puzzle,favorite:false};
        entry.note=value;
        saved.set(code,entry);
      }
    }
    return [...saved.values()].reverse();
  }

  function renderBoards() {
    const filter=$("deskFilter").value;
    const search=$("deskSearch").value.trim().toLowerCase();
    const entries=savedBoards().filter(entry => {
      if (filter==="favorites" && !entry.favorite || filter==="notes" && !entry.note) return false;
      const text=entry.puzzle.tiles.join(" ")+" "+entry.puzzle.goal+" "+(entry.note || "");
      return text.toLowerCase().includes(search);
    });
    const pages=Math.max(1,Math.ceil(entries.length/page.size));
    page.index=Math.max(0,Math.min(page.index,pages-1));
    const offset=page.index*page.size;
    const visible=entries.slice(offset,offset+page.size);
    $("deskCount").textContent=entries.length ? (offset+1)+"–"+(offset+visible.length)+" of "+entries.length+" saved boards."
      : "No saved boards match. Bookmark a board or add a note from Round tools.";
    $("deskPages").hidden=pages<=1;
    $("deskPrev").disabled=page.index===0;
    $("deskNext").disabled=page.index>=pages-1;
    $("deskBoards").replaceChildren(...visible.map(({puzzle,note,favorite}) => {
      const card=node("article",undefined,"pack-card");
      card.append(node("h3",formatPuzzle(puzzle)));
      if (note) card.append(node("p",note,"desk-note-preview"));
      const buttons=node("div",undefined,"page-actions");
      buttons.append(action("Play",() => openSaved(puzzle),"primary"),action("Note",() => editNote(puzzle)),
        action("Share",() => showCode(puzzle)),action("Edit in Builder",() => {
          fillStudio(puzzle);
          showView("studio",{puzzle:encodePuzzle(puzzle)});
        }),action(favorite ? "Remove bookmark" : "Bookmark",() => {
          const saved=toggleBookmark(puzzle);
          $("deskMessage").textContent=saved ? "Bookmarks updated." : "Couldn’t update bookmarks.";
          renderBoards();
        }));
      card.append(buttons);
      return card;
    }));
  }

  function render() {
    $("deskPad").value=records.deskPad || "";
    $("deskPadStatus").textContent="";
    renderBoards();
  }

  function downloadText(filename,body,type) {
    const href=URL.createObjectURL(new Blob([body],{type}));
    const link=node("a");
    link.href=href;
    link.download=filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href),3000);
  }

  function notebookExport() {
    downloadText("twenty-four-notebook.json",JSON.stringify({
      format:"twenty-four-notebook-v1",
      favorites:records.favorites.map(puzzleKey),
      notes:notes(),
      scratchpad:records.deskPad || ""
    },null,2),"application/json");
    $("deskMessage").textContent="Notebook exported.";
  }

  function mergeNotebook(raw) {
    if (raw?.format !== "twenty-four-notebook-v1" || !Array.isArray(raw.favorites)
        || !raw.notes || typeof raw.notes!=="object" || Array.isArray(raw.notes)) throw new Error("Invalid notebook backup");
    const favorites=new Map(records.favorites.map(item => [puzzleKey(item),item]));
    const mergedNotes={...notes()};
    for (const code of raw.favorites.slice(0,3000)) {
      const puzzle=typeof code==="string" ? decodePuzzle(code) : null;
      if (puzzle && !favorites.has(puzzleKey(puzzle))) favorites.set(puzzleKey(puzzle),puzzle);
    }
    for (const [code,text] of Object.entries(raw.notes).slice(0,3000)) {
      const puzzle=decodePuzzle(code);
      if (puzzle && typeof text==="string" && text.trim()) {
        const key=puzzleKey(puzzle);
        if (!mergedNotes[key]) mergedNotes[key]=text.slice(0,2000);
        else if (mergedNotes[key]!==text && !mergedNotes[key].includes(text.slice(0,2000))) {
          mergedNotes[key]=(mergedNotes[key]+"\n\n"+text).slice(0,2000);
        }
      }
    }
    const existing=records.deskPad || "";
    const incoming=typeof raw.scratchpad==="string" ? raw.scratchpad.slice(0,12000) : "";
    const scratchpad=incoming && !existing.includes(incoming) ? [existing,incoming].filter(Boolean).join("\n\n").slice(0,12000) : existing;
    return update({favorites:[...favorites.values()],puzzleNotes:mergedNotes,deskPad:scratchpad});
  }

  function printNotebook() {
    if (!records.favorites.length) {
      $("deskMessage").textContent="Bookmark a board first.";
      return;
    }
    const count=node("input");
    Object.assign(count,{type:"number",min:1,max:Math.min(24,records.favorites.length),value:Math.min(8,records.favorites.length)});
    count.setAttribute("aria-label","Number of bookmarked boards");
    const answers=node("input");
    answers.type="checkbox";
    const label=node("label","Include an answer key ","check-control");
    label.prepend(answers);
    const print=action("Print or save as PDF",() => {
      if (!count.checkValidity() || !count.value) { count.reportValidity(); return; }
      const boards=records.favorites.slice(-Number(count.value)).reverse();
      const sheet=$("printSheet");
      const items=node("ol");
      for (const board of boards) items.append(node("li",formatPuzzle(board)));
      sheet.replaceChildren(node("h1","Twenty Four Lab worksheet"),items);
      if (answers.checked) {
        const key=node("section",undefined,"answer-key");
        const solutions=node("ol");
        for (const {tiles,goal} of boards) {
          const solution=Engine.solve(tiles,goal)[0];
          solutions.append(node("li",solution ? Engine.format(solution)+" = "+goal : "No solution found"));
        }
        key.append(node("h2","Answer key"),solutions);
        sheet.append(key);
      }
      sheet.hidden=false;
      document.body.classList.add("desk-print");
      window.addEventListener("afterprint",() => {
        document.body.classList.remove("desk-print");
        sheet.hidden=true;
        sheet.replaceChildren();
      },{once:true});
      window.print();
    },"primary");
    dialog("Print bookmarks",node("p","Choose how many recent bookmarks to print. This worksheet uses your existing boards."),count,label,print);
  }

  function values(slots) { return slots.map(tile => tile ? Engine.valueText(tile.value) : ""); }

  function replayFrames() {
    const frames=[{tiles:state.row.slice(0,4).map(String),text:"Starting board"}];
    for (const move of state.history) {
      const after=move.slots.slice();
      after[move.a]=Engine.combine(after[move.a],move.op,after[move.b]);
      after[move.b]=null;
      frames.push({tiles:values(after),text:move.move});
    }
    return frames;
  }

  function solutionFrames(solution,numbers) {
    const slots=numbers.map(Engine.leaf),claimed=new Set();
    const frames=[{tiles:values(slots),text:"Starting board"}];
    function visit(piece) {
      if (!piece.op) {
        const index=numbers.findIndex((n,i)=>n===piece.n&&!claimed.has(i));
        claimed.add(index);
        return index;
      }
      const a=visit(piece.a),b=visit(piece.b);
      const move=Engine.valueText(slots[a].value)+" "+Engine.signs[piece.op]+" "+
        Engine.valueText(slots[b].value)+" = "+Engine.valueText(piece.value);
      slots[a]=piece;
      slots[b]=null;
      frames.push({tiles:values(slots),text:move});
      return a;
    }
    visit(solution);
    return frames;
  }

  function showReplay(title,frames) {
    stopReplay();
    let index=0,timer;
    const tiles=node("div",undefined,"replay-tiles");
    const status=node("p",undefined,"replay-caption");
    status.setAttribute("role","status");
    const slider=node("input",undefined,"replay-slider");
    Object.assign(slider,{type:"range",min:0,max:frames.length-1,value:0});
    slider.setAttribute("aria-label","Replay step");
    const buttons=node("div",undefined,"page-actions");
    const prev=action("Previous move",() => { index--; draw(); });
    const next=action("Next move",() => { index++; draw(); });
    const play=action("Autoplay",() => {
      if (timer) { stop(); return; }
      if (index===frames.length-1) { index=0; draw(); }
      play.textContent="Pause replay";
      timer=setInterval(() => {
        if (index>=frames.length-1) { stop(); return; }
        index++; draw();
      },850);
    });
    function stop() { clearInterval(timer); timer=null; play.textContent="Autoplay"; }
    function draw() {
      const frame=frames[index];
      tiles.replaceChildren(...frame.tiles.map(tile=>node("span",tile || "·",tile ? "" : "empty-slot")));
      status.textContent="Step "+index+" of "+(frames.length-1)+" · "+frame.text;
      slider.value=index;
      prev.disabled=index===0;
      next.disabled=index===frames.length-1;
    }
    slider.addEventListener("input",() => { index=Number(slider.value); draw(); });
    buttons.append(prev,next,play);
    stopReplay=stop;
    draw();
    dialog(title,tiles,status,slider,buttons);
  }

  function pausePractice() {
    const row=state.row;
    const spent=elapsedMs();
    state.started=null;
    state.retained=spent;
    const popup=$("dialog");
    popup.addEventListener("close",() => {
      if (state.row===row && state.phase==="active") state.started=Date.now()-spent;
      renderTimer();
    },{once:true});
    renderTimer();
    dialog("Practice paused",node("p","Your timer will resume when you close this panel."),
      action("Resume puzzle",() => popup.close(),"primary"));
  }

  function showMoveSummary(puzzle) {
    const report=node("textarea",undefined,"desk-note");
    report.rows=7;
    report.readOnly=true;
    report.setAttribute("aria-label","Round recap text");
    const result=state.phase==="solved" ? "Solved" : "In progress";
    report.value=[
      "Twenty Four Lab · "+formatPuzzle(puzzle),
      ...state.history.map((move,index) => (index+1)+". "+move.move),
      result+" · "+timeText(elapsedMs()/1000)
    ].join("\n");
    const feedback=node("p");
    feedback.setAttribute("role","status");
    dialog("Round recap",report,action("Copy recap",() => copyTo(report,feedback),"primary"),feedback);
  }

  function retryBoard() {
    const revealed=state.revealed,custom=state.custom;
    $("dialog").close();
    loadRound(state.row,"ready",state.target);
    state.revealed=revealed;
    state.custom=custom;
    render();
    $("tiles").querySelector("button").focus({preventScroll:true});
  }

  function roundTools() {
    const puzzle=boardPuzzle();
    const actions=node("div",undefined,"desk-dialog-grid");
    const feedback=node("p");
    feedback.setAttribute("role","status");
    const favorite=action(isFavorite(puzzle) ? "Remove bookmark" : "Bookmark puzzle",() => {
      if (toggleBookmark(puzzle)) {
        favorite.textContent=isFavorite(puzzle) ? "Remove bookmark" : "Bookmark puzzle";
        feedback.textContent=isFavorite(puzzle) ? "Added to My notebook." : "Bookmark removed.";
      } else feedback.textContent="Couldn’t save the bookmark.";
    });
    actions.append(favorite,action("Puzzle note",() => editNote(puzzle)));
    if (state.history.length) {
      actions.append(action("Replay my moves",() => showReplay("Your moves",replayFrames())),
        action("Copy round recap",() => showMoveSummary(puzzle)));
    }
    if (["practice","target","studioPlay","vaultPlay","hunt"].includes(state.mode) && state.phase==="solved") {
      actions.append(action("Retry this board",retryBoard));
    }
    const restricted=challengeModes.has(state.mode) && ["ready","active","waiting"].includes(state.phase);
    if (!restricted && state.solutions.length) {
      actions.append(action("Walk through a solution",() => {
        state.revealed=true;
        showReplay("Solution walkthrough",solutionFrames(state.solutions[0],puzzle.tiles));
      }));
    }
    if (!challengeModes.has(state.mode) && ["ready","active"].includes(state.phase) && state.slots.filter(Boolean).length>1) {
      actions.append(action("Add remaining tiles",() => { $("dialog").close(); combineAll("+"); }),
        action("Multiply remaining tiles",() => { $("dialog").close(); combineAll("*"); }));
    }
    if (["practice","target","studioPlay","vaultPlay"].includes(state.mode) && state.phase==="active" && state.started!==null) {
      actions.append(action("Pause practice timer",pausePractice));
    }
    const notebook=action("Open My notebook",() => { $("dialog").close(); showView("desk"); });
    dialog("Round tools",node("p",formatPuzzle(puzzle)),actions,notebook,feedback);
  }

  function applySettings() {
    document.documentElement.dataset.accent=preferences.accent;
    document.documentElement.toggleAttribute("data-hide-practice-timer",!!preferences.hideTimer);
    document.documentElement.toggleAttribute("data-disable-shortcuts",!preferences.shortcuts);
    $("gamePage").toggleAttribute("data-disable-shortcuts",!preferences.shortcuts);
    $("accentChoice").value=preferences.accent;
    $("hidePracticeTimer").checked=!!preferences.hideTimer;
    $("disableShortcuts").checked=!preferences.shortcuts;
    render();
  }

  for (const id of ["accentChoice","hidePracticeTimer","disableShortcuts"]) {
    $(id).addEventListener("change",() => {
      preferences={accent:$("accentChoice").value,hideTimer:$("hidePracticeTimer").checked,shortcuts:!$("disableShortcuts").checked};
      try { window.OrbitStorage.setItem(settingsKey,JSON.stringify(preferences)); } catch {}
      applySettings();
    });
  }
  $("deskRoundTools").addEventListener("click",roundTools);
  $("dialog").addEventListener("close",() => stopReplay());
  $("saveDeskPad").addEventListener("click",() => {
    $("deskPadStatus").textContent=update({deskPad:$("deskPad").value}) ? "Saved." : "Storage is full or disabled.";
  });
  for (const [id,event] of [["deskSearch","input"],["deskFilter","change"]]) {
    $(id).addEventListener(event,() => { page.index=0; renderBoards(); });
  }
  $("deskPrev").addEventListener("click",() => { page.index--; renderBoards(); });
  $("deskNext").addEventListener("click",() => { page.index++; renderBoards(); });
  $("exportNotebook").addEventListener("click",notebookExport);
  $("importNotebook").addEventListener("click",() => $("notebookFile").click());
  $("notebookFile").addEventListener("change",async event => {
    const file=event.target.files[0];
    const owner=Profiles.recordKey();
    if (!file) return;
    event.target.value="";
    try {
      if (file.size>8_000_000) throw new Error("Backup is too large");
      const raw=JSON.parse(await file.text());
      if (Profiles.recordKey()!==owner) return;
      const merged=mergeNotebook(raw);
      $("deskMessage").textContent=merged ? "Backup merged." : "Couldn’t save the merged notebook.";
      if (merged) render();
    } catch { $("deskMessage").textContent="Couldn’t read this notebook backup."; }
  });
  $("exportSolves").addEventListener("click",() => {
    const rows=records.recent.map(({mode,tiles,target,elapsed}) =>
      [String(mode).replace(/[^a-z]/gi,""),tiles.join(" "),target,elapsed].join(","));
    downloadText("twenty-four-recent-solves.csv","Mode,Tiles,Target,Time_ms\n"+rows.join("\n"),"text/csv;charset=utf-8");
    $("deskMessage").textContent=rows.length+" recent solves exported.";
  });
  $("printNotebook").addEventListener("click",printNotebook);
  applySettings();
  return {render,solutionFrames};
})();
