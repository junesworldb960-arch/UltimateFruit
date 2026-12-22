
"use strict";
const Profiles = (() => {
  const directoryKey = "twenty-four-lab-profiles-v1";
  const sessionKey = "twenty-four-lab-session-v1";
  const guestRecords = "twenty-four-lab-v1";
  const encoder = new TextEncoder();
  let session = "";
  try { session = window.OrbitStorage.getItem(sessionKey) || window.OrbitSession.getItem(sessionKey) || ""; } catch {}
  try { if (session) window.OrbitStorage.setItem(sessionKey, session); } catch {}

  function directory() {
    try { return JSON.parse(window.OrbitStorage.getItem(directoryKey) || "{}"); }
    catch { return {}; }
  }
  function current() {
    const names = directory();
    return session && Object.hasOwn(names,session) ? names[session] : null;
  }
  function setSession(name) {
    session = name;
    try {
      if (name) { window.OrbitStorage.setItem(sessionKey,name); window.OrbitSession.setItem(sessionKey,name); }
      else { window.OrbitStorage.removeItem(sessionKey); window.OrbitSession.removeItem(sessionKey); }
    } catch {}
  }
  function recordKey() {
    const account = current();
    return account ? guestRecords+"-profile-"+account.key : guestRecords;
  }
  async function passwordHash(passphrase,salt) {
    if (!crypto.subtle) throw new Error("Local profiles require a browser with Web Crypto.");
    const secret = await crypto.subtle.importKey("raw",encoder.encode(passphrase),"PBKDF2",false,["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({name:"PBKDF2",salt:new Uint8Array(salt),iterations:210000,hash:"SHA-256"},secret,256);
    return Array.from(new Uint8Array(bits),byte => byte.toString(16).padStart(2,"0")).join("");
  }
  async function signUp(name,passphrase) {
    const username = name.trim();
    const key = username.toLowerCase();
    if (!/^[a-z0-9_-]{3,20}$/i.test(username)) throw new Error("Use 3 to 20 letters, numbers, underscores, or hyphens.");
    if (passphrase.length<8 || passphrase.length>128) throw new Error("Use a passphrase between 8 and 128 characters.");
    const salt = [...crypto.getRandomValues(new Uint8Array(16))];
    const hash = await passwordHash(passphrase,salt);
    const accounts = directory();
    if (Object.hasOwn(accounts,key)) throw new Error("That username already has a profile on this browser.");
    const account = {key,username,salt,hash};
    accounts[key] = account;
    try { window.OrbitStorage.setItem(directoryKey,JSON.stringify(accounts)); }
    catch { throw new Error("This browser is blocking local storage. Enable it to save a profile."); }
    setSession(key);
    return account;
  }
  async function logIn(name,passphrase) {
    const key = name.trim().toLowerCase();
    const accounts = directory();
    const account = Object.hasOwn(accounts,key) ? accounts[key] : null;
    if (!account || await passwordHash(passphrase,account.salt) !== account.hash) throw new Error("The username or passphrase is incorrect.");
    setSession(key);
    return account;
  }
  function scoreProfiles() {
    const result=[{key:guestRecords,name:"Guest"}];
    for (const profile of Object.values(directory())) {
      if (profile?.key && profile?.username) result.push({key:guestRecords+"-profile-"+profile.key,name:profile.username});
    }
    return result;
  }
  function logOut() {
    setSession("");
    try { window.google?.accounts?.id?.disableAutoSelect?.(); } catch {}
  }
  return {current,recordKey,scoreProfiles,signUp,logIn,logOut};
})();
