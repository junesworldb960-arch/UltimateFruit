"use strict";

const LabCoach=(()=>{
  const email="juneworldb960@gmail.com";
  const ownerKey="twenty-four-lab-owner-lock-v1";
  const settingsKey="twenty-four-lab-coach-v1";
  const defaults={enabled:true,firstHint:"strategy",allowApply:true};
  let unlocked=false,signature="",tier=0;
  const operationNames={"+":"addition","-":"subtraction","*":"multiplication","/":"division"};

  function read(key,fallback) {
    try { return JSON.parse(window.OrbitStorage.getItem(key) || "null") ?? fallback; }
    catch { return fallback; }
  }
  function preferences() { return {...defaults,...read(settingsKey,{})}; }
  function button(label,handler,style) {
    const item=node("button",label,style);
    item.type="button";item.addEventListener("click",handler);
    return item;
  }
  function allowed() {
    return view==="game" && ["ready","active"].includes(state.phase) && state.slots.filter(Boolean).length>0;
  }
  function lookback() {
    for (let i=state.history.length-1;i>=0;i--) {
      if (Engine.hint(state.history[i].slots,new Set(state.found.keys()),state.target)) return state.history.length-i;
    }
    return 0;
  }

  function openCoach() {
    if (!allowed()) {
      playMode("practice");
    }
    if (!state.slots.filter(Boolean).length) {
      dialog("Four Numbers AI Coach",node("p","Start any board to get instant offline hints and step-by-step solutions."));
      return;
    }
    const config=preferences();
    // Always allow the built-in offline AI Tutor in every mode — no API key or owner lock required.
    const key=state.row.join(",")+"|"+state.target+"|"+state.history.map(move=>move.move).join(";")+"|"+[...state.found.keys()].join(";");
    if (signature!==key) {
      signature=key;
      tier=config.firstHint==="operation" ? 1 : 0;
    }
    const excluded=new Set(state.found.keys());
    const move=state.slots.filter(Boolean).length>1 ? Engine.hint(state.slots,excluded,state.target) : null;
    const board=node("p",state.slots.filter(Boolean).map(tile=>Engine.valueText(tile.value)).join("  ·  ")+" → "+state.target);
    const card=node("div",undefined,"coach-card");
    const actions=node("div",undefined,"page-actions coach-controls");
    if (!move) {
      const back=lookback();
      card.append(node("strong","This path is blocked"),node("p",back
        ? "Undo "+back+" "+(back===1 ? "move" : "moves")+" to return to a position with a solution."
        : "Reset the tiles and try a different first operation."));
    } else {
      state.assisted=true;
      const a=Engine.valueText(state.slots[move.a].value),b=Engine.valueText(state.slots[move.b].value);
      const result=Engine.combine(state.slots[move.a],move.op,state.slots[move.b]);
      const intermediate=Engine.valueText(result.value);
      const strategy=result.value.d!==1 ? "A fraction is useful here. Keep it exact and see what it can cancel later."
        : result.value.n<0 ? "A negative intermediate is useful here. Keep it for a later operation."
        : move.op==="*" ? "Build a useful product from two tiles. That will give the remaining tiles room to adjust it."
        : move.op==="/" ? "Look for a division that shrinks a tile to a more useful value."
        : move.op==="-" ? "Try making a useful difference before combining the remaining tiles."
        : "Combine two tiles into a useful sum, then work with the remaining numbers.";
      card.append(node("strong",["Strategy nudge","Operation hint","Exact next move"][tier]),
        node("p",tier===0 ? strategy : tier===1 ? "Try "+operationNames[move.op]+". Begin with "+a+"." :
          a+" "+Engine.signs[move.op]+" "+b+" = "+intermediate+"."));
      if(tier<2) actions.append(button("Stronger hint",()=>{tier++;openCoach();},"primary"));
      if(tier===2 && config.allowApply) actions.append(button("Apply this move",()=>{
        if (!allowed()) return;
        $("dialog").close();
        begin();
        combine(move.a,move.op,move.b);
        signature="";
        render();
      },"primary"));
      actions.append(button("Reveal full solution",()=>{
        const vals=state.slots.filter(Boolean).map(t=>t.value.d===1?t.value.n:null);
        const sols=(vals.every(v=>v!==null)&&Engine.solve)?Engine.solve(vals,state.target):[];
        const box=node("div",undefined,"coach-card");
        if(sols.length){
          box.append(node("strong","Full Solution ("+sols.length+" found)"),node("p",sols.slice(0,4).map(s=>s.text||s).join("\n")));
        } else {
          box.append(node("strong","Next Exact Step"),node("p",a+" "+Engine.signs[move.op]+" "+b+" = "+intermediate+" (apply step-by-step to finish)."));
        }
        const backBtn=button("Back to board",()=>$("dialog").close());
        const stepBtn=button("Apply next move",()=>{$("dialog").close();begin();combine(move.a,move.op,move.b);signature="";render();},"primary");
        dialog("Four Numbers AI Coach · Solution",board,box,node("div",undefined,"page-actions coach-controls"));
        document.querySelector(".coach-controls")?.append(stepBtn,backBtn);
      }));
    }
    actions.append(button("Back to board",()=>$("dialog").close()));
    dialog("Four Numbers AI Coach",board,card,actions,node("p","Hints are calculated offline from the current tiles. Using a hint counts as assisted play."));
  }

  async function digest(passphrase,salt) {
    const secret=await crypto.subtle.importKey("raw",new TextEncoder().encode(passphrase),"PBKDF2",false,["deriveBits"]);
    const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:new Uint8Array(salt),iterations:210000,hash:"SHA-256"},secret,256);
    return [...new Uint8Array(bits)].map(byte=>byte.toString(16).padStart(2,"0")).join("");
  }

  function panel() {
    const existing=read(ownerKey,null);
    if (!unlocked) {
      const field=node("input");field.type="password";field.minLength=10;field.maxLength=128;
      field.required=true;field.autocomplete=existing ? "current-password" : "new-password";
      field.setAttribute("aria-label","Owner panel passphrase");
      const form=node("form",undefined,"owner-form");
      const submit=node("button",existing ? "Unlock owner panel" : "Set local owner passphrase","primary");
      const status=node("p");status.setAttribute("role","status");
      form.append(field,submit,status);
      form.addEventListener("submit",async event=>{
        event.preventDefault();
        submit.disabled=true;
        try {
          const passphrase=field.value;
          if (passphrase.length<10 || passphrase.length>128) throw new Error("Use 10–128 characters.");
          const salt=existing?.salt || [...crypto.getRandomValues(new Uint8Array(16))];
          const hash=await digest(passphrase,salt);
          if (existing && hash!==existing.hash) throw new Error("Incorrect passphrase.");
          if (!existing) {
            if (read(ownerKey,null)) throw new Error("The panel was set up in another tab. Reopen it to unlock.");
            window.OrbitStorage.setItem(ownerKey,JSON.stringify({salt,hash}));
          }
          field.value="";
          unlocked=true;panel();
        } catch(error) { status.textContent=error.message || "Couldn’t unlock this panel."; }
        finally { submit.disabled=false; }
      });
      dialog("Owner panel",node("p","Owner contact: "+email,"owner-contact"),
        node("p","This passphrase protects settings in this browser. The contact email is a label, and setup does not verify email ownership."),form);
      field.focus();
      return;
    }
    const current=preferences();
    const enabled=node("input");enabled.type="checkbox";enabled.checked=current.enabled;
    const enabledLabel=node("label","Enable practice coach","check-control");enabledLabel.prepend(enabled);
    const apply=node("input");apply.type="checkbox";apply.checked=current.allowApply;
    const applyLabel=node("label","Allow one-click coach moves","check-control");applyLabel.prepend(apply);
    const starting=node("select");starting.setAttribute("aria-label","First coach hint");
    for (const [value,title] of [["strategy","Strategy first"],["operation","Operation first"]]) {
      const option=node("option",title);option.value=value;starting.append(option);
    }
    starting.value=current.firstHint;
    const status=node("p");status.setAttribute("role","status");
    const actions=node("div",undefined,"page-actions");
    actions.append(button("Save coach settings",()=>{
      try {
        window.OrbitStorage.setItem(settingsKey,JSON.stringify({enabled:enabled.checked,allowApply:apply.checked,firstHint:starting.value}));
        signature="";status.textContent="Saved on this browser.";
      } catch { status.textContent="Couldn’t save the settings."; }
    },"primary"),button("Lock panel",()=>{unlocked=false;panel();}));
    dialog("Owner settings",node("p","Owner contact: "+email,"owner-contact"),enabledLabel,applyLabel,starting,actions,status);
  }
  $("coachHome").addEventListener("click",()=>{playMode("practice");openCoach();});
  $("coachOpen").addEventListener("click",openCoach);
  $("ownerTools").addEventListener("click",()=>{$("toolsMenu").open=false;panel();});
  return {openCoach};
})();
