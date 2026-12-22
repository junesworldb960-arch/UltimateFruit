export function connectTopicEditor(dbLib, db, auth, owner) {
  const byId=id=>document.getElementById(id);
  const topic=byId('editTopic'), text=byId('editNote'), source=byId('editSource'), status=byId('editStatus');
  const publish=byId('publishTopicNote'), remove=byId('removeTopicNote');
  let notes=new Map(), ready=false, dirty=false, busy=false, baseRevision=0;
  const isOwner=()=>auth.currentUser?.emailVerified && auth.currentUser.email?.toLowerCase()===owner;
  function fill() {
    const n=notes.get(topic.value);
    text.value=n?.text || '';source.value=n?.url || '';
    baseRevision=n?.revision || 0;dirty=false;
    remove.disabled=!ready || !n;publish.disabled=!ready;
    status.textContent=ready ? n ? 'Published note loaded.' : 'No published note for this topic.' : 'Loading published notes…';
  }
  topic.addEventListener('change',fill);
  [text,source].forEach(input=>input.addEventListener('input',()=>{dirty=true;status.textContent='Unpublished changes.'}));
  dbLib.onSnapshot(dbLib.collection(db,'topicNotes'),{includeMetadataChanges:true},snapshot=>{
    notes=new Map(snapshot.docs.map(d=>[d.id,d.data()]));
    ready=!snapshot.metadata.fromCache;
    document.dispatchEvent(new CustomEvent('atlas-editor-snapshot',{detail:[...notes].map(([id,n])=>({...n,id}))}));
    if(!busy && !dirty)fill();
  },()=>{ready=false;publish.disabled=true;remove.disabled=true;status.textContent='Topic notes could not load. Check the database rules and connection.'});
  async function write(deleting) {
    if(busy || !ready || !isOwner())return;
    const id=topic.value, message=text.value.trim(), url=source.value.trim();
    if(!deleting) {
      let valid=false;
      try{const u=new URL(url);valid=u.protocol==='https:' && !u.username && !u.password && url.length<=1500}catch{}
      if(!valid || !message || message.length>1800){status.textContent='Enter a note (up to 1,800 characters) and an HTTPS source link.';return}
    } else if(!confirm('Remove the published note for this topic?'))return;
    const expected=baseRevision;
    const ref=dbLib.doc(db,'topicNotes',id);
    busy=true;
    [topic,text,source,publish,remove].forEach(el=>el.disabled=true);
    let changed=false;
    try {
      await dbLib.runTransaction(db,async tx=>{
        const existing=await tx.get(ref);
        if((existing.data()?.revision || 0)!==expected)throw Error('Another edit was published. Copy your draft, then reload the saved note before publishing.');
        if(deleting)tx.delete(ref);
        else tx.set(ref,{text:message,url,revision:expected+1,updatedAt:dbLib.serverTimestamp()});
      });
      if(deleting)notes.delete(id);
      else notes.set(id,{text:message,url,revision:expected+1});
      changed=true;fill();
      status.textContent=deleting?'Topic note removed.':'Topic note published.';
    } catch(e) {status.textContent=e.message || 'Could not publish. Your draft is still here.'}
    finally {
      busy=false;[topic,text,source].forEach(el=>el.disabled=false);
      publish.disabled=!ready;remove.disabled=!ready||!notes.has(id);
      if(changed)dirty=false;
    }
  }
  byId('reloadTopicNote').onclick=()=>{if(!busy && (!dirty || confirm('Replace your draft with the published version?')))fill()};
  publish.onclick=()=>write(false);
  remove.onclick=()=>write(true);
}
