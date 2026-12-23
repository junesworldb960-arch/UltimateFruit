import {connectTopicEditor} from './curation.js';
import {firebaseConfig} from './firebase-config.js';
const $=id=>document.getElementById(id), status=$('authStatus');
const orbitButton=document.createElement('button');orbitButton.type='button';orbitButton.textContent='Orbit / Google account';orbitButton.onclick=()=>window.NexusAccount?.show();status.before(orbitButton);
$('googleLogin').textContent='Google (Firebase access)';
const owner='junesworldb960@gmail.com';
function message(e){status.textContent=(e&&e.message?e.message:String(e)).replace(/^Firebase: /,'')}
function disableAuth(reason){status.textContent=reason;['login','signup','googleLogin','resetPassword'].forEach(id=>$(id).disabled=true)}
if(!firebaseConfig.apiKey || !firebaseConfig.authDomain || !firebaseConfig.projectId || !firebaseConfig.appId){
 document.getElementById('signedOut').hidden=true;document.getElementById('signedIn').hidden=true;status.textContent=window.NexusAccount?.identity?.kind==='cloud'?'Your Nexus account is already available. Study progress is saved to your selected profile.':'Use the shared Nexus account for your study profile.';
}else{
 try{
  const [appLib,authLib,dbLib]=await Promise.all([
   import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
   import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),
   import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js')]);
  const app=appLib.initializeApp(firebaseConfig),auth=authLib.getAuth(app),db=dbLib.getFirestore(app),ref=dbLib.doc(db,'site','announcement');
  ['login','signup','googleLogin','resetPassword'].forEach(id=>$(id).disabled=false);let current=null;const action=fn=>async()=>{try{await fn()}catch(e){message(e)}};
  $('login').onclick=action(async()=>{await authLib.signInWithEmailAndPassword(auth,$('authEmail').value.trim(),$('authPassword').value);$('authPassword').value=''});
  $('signup').onclick=action(async()=>{const c=await authLib.createUserWithEmailAndPassword(auth,$('authEmail').value.trim(),$('authPassword').value);$('authPassword').value='';await authLib.sendEmailVerification(c.user);status.textContent='Account created. Check your email for a verification link.'});
  $('googleLogin').onclick=action(async()=>{await authLib.signInWithPopup(auth,new authLib.GoogleAuthProvider())});
  $('resetPassword').onclick=action(async()=>{const email=$('authEmail').value.trim();if(!email){status.textContent='Enter your email first.';return}await authLib.sendPasswordResetEmail(auth,email);status.textContent='If an account exists, check your email for reset instructions.'});
  $('logout').onclick=action(()=>authLib.signOut(auth));
  $('verifyEmail').onclick=action(async()=>{if(auth.currentUser){await authLib.sendEmailVerification(auth.currentUser);status.textContent='Verification email sent.'}});
  async function updateUser(user){current=user;$('signedOut').hidden=!!user;$('signedIn').hidden=!user;$('adminPanel').hidden=!(user&&user.email?.toLowerCase()===owner&&user.emailVerified);$('verifyEmail').hidden=!user||user.emailVerified;$('userInfo').textContent=user?`${user.email} · ${user.emailVerified?'Verified':'Email not verified'}`:'';status.textContent=user?'Signed in.':'Sign in or create an account.'}
  $('refreshIdentity').onclick=action(async()=>{if(auth.currentUser){await auth.currentUser.reload();await auth.currentUser.getIdToken(true);await updateUser(auth.currentUser)}});
  connectTopicEditor(dbLib,db,auth,owner);
  authLib.onAuthStateChanged(auth,updateUser,e=>message(e));
  dbLib.onSnapshot(ref,snap=>{const text=snap.exists()&&typeof snap.data().text==='string'?snap.data().text:'';$('announcementText').textContent=text;$('publicAnnouncement').hidden=!text;if(document.activeElement!==$('adminMessage'))$('adminMessage').value=text},e=>{$('adminStatus').textContent='Announcement service unavailable: '+e.message});
  $('saveAnnouncement').onclick=action(async()=>{if(!current||current.email?.toLowerCase()!==owner||!current.emailVerified)throw Error('A verified owner sign-in is required.');await dbLib.setDoc(ref,{text:$('adminMessage').value.trim(),updatedAt:dbLib.serverTimestamp()});$('adminStatus').textContent='Announcement published.'});
  $('clearAnnouncement').onclick=action(async()=>{if(!current||current.email?.toLowerCase()!==owner||!current.emailVerified)throw Error('A verified owner sign-in is required.');await dbLib.setDoc(ref,{text:'',updatedAt:dbLib.serverTimestamp()});$('adminStatus').textContent='Announcement cleared.'});
 }catch(e){disableAuth('Sign-in could not load. Check your internet connection and Firebase configuration.');console.error(e)}
}
