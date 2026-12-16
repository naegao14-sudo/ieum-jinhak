/* 이음진학 Supabase 로그인 · Gmail 인증 링크 가입 · 자동 저장 */
(function(){
"use strict";
let client=null, session=null, usernameChecked=false, linkError="", pendingAuthReturn=false, welcomeMsg="";
const KEEP_KEY="ieum_keep_login";
const remember={on:(function(){try{return localStorage.getItem(KEEP_KEY)!=="0"}catch(e){return true}})()};
const authKey=function(){try{return "sb-"+(new URL(window.IEUM_SUPABASE_URL).hostname.split(".")[0])+"-auth-token"}catch(e){return "sb-auth-token"}};
const authStore={
 getItem(k){try{return (remember.on?localStorage:sessionStorage).getItem(k)}catch(e){return null}},
 setItem(k,v){try{(remember.on?localStorage:sessionStorage).setItem(k,v)}catch(e){}},
 removeItem(k){try{(remember.on?localStorage:sessionStorage).removeItem(k)}catch(e){}}
};
window.ieumSetRemember=function(on){
 remember.on=!!on;
 try{localStorage.setItem(KEEP_KEY,remember.on?"1":"0")}catch(e){}
 try{
  const key=authKey(), from=remember.on?sessionStorage:localStorage, to=remember.on?localStorage:sessionStorage;
  const v=from.getItem(key);
  if(v){to.setItem(key,v);from.removeItem(key);}
 }catch(e){}
 if(client)client.auth.getSession().then(function(r){session=(r&&r.data&&r.data.session)||null;showSession();if(session)pullCloud();});
};
let saveTimer=null, saveInFlight=null, saveQueued=false, pulling=false;
const $=id=>document.getElementById(id);
const configured=()=>!!(window.supabase&&window.IEUM_SUPABASE_URL&&window.IEUM_SUPABASE_ANON_KEY);

function status(msg,kind){const el=$("authStatus");if(el){el.textContent=msg;el.className="auth-status"+(kind?" "+kind:"")}}
function saveStatus(msg){const el=$("saveStatus");if(el)el.textContent=msg}
function fmtTime(d){return d.toLocaleTimeString("ko-KR",{hour12:false})}

function errMsg(e){
 const code=(e&&e.code)||"", m=((e&&e.message)||"")+"";
 if(code==="over_email_send_rate_limit"||/rate limit/i.test(m)){
  let wait="잠시 후(최대 1시간 이내)";
  try{const t=Number(localStorage.getItem("ieum_last_mail_at")||0);if(t){const left=Math.ceil((t+3600000-Date.now())/60000);if(left>0)wait="약 "+left+"분 뒤에";}}catch(err){}
  return "인증 메일 발송 한도를 초과했어요. 무료 기본 메일 서버는 시간당 2통까지만 보낼 수 있어요. "+wait+" 다시 시도해 주세요.";
 }
 if(/already registered|already exists|email exists/i.test(m))return "이미 가입된 Gmail 주소예요. 로그인 탭에서 아이디와 비밀번호로 로그인해 주세요.";
 if(/invalid.*email|unable to validate email/i.test(m))return "Gmail 주소를 확인해 주세요.";
 if(/signups? not allowed|signup is disabled/i.test(m))return "지금은 회원가입을 받지 않고 있어요.";
 if(/error sending.*email|smtp|confirmation email/i.test(m))return "인증 메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요. 계속 안 되면 운영자(naegao14@gmail.com)에게 알려주세요.";
 return "인증 메일 발송 실패: "+m;
}
function markMailSent(){try{localStorage.setItem("ieum_last_mail_at",String(Date.now()));}catch(e){}}

function init(){
 if(!configured()){status("지금은 로그인 기능을 사용할 수 없습니다.");return}
 client=window.supabase.createClient(window.IEUM_SUPABASE_URL,window.IEUM_SUPABASE_ANON_KEY,{auth:{flowType:"pkce",persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:authStore}});
 const keepBox=$("loginKeep");if(keepBox)keepBox.checked=remember.on;
 const url=window.location, hasCode=/[?&]code=/.test(url.search);
 let hasVerifier=false;
 try{for(let i=0;i<localStorage.length;i++){if((localStorage.key(i)||"").indexOf("code-verifier")>=0)hasVerifier=true;}for(let i=0;i<sessionStorage.length;i++){if((sessionStorage.key(i)||"").indexOf("code-verifier")>=0)hasVerifier=true;}}catch(e){}
 const authLinkReturn=hasCode&&hasVerifier;
 pendingAuthReturn=authLinkReturn;
 if(hasCode&&!hasVerifier){
  linkError="이 인증 링크는 가입을 요청한 기기(브라우저)에서만 열 수 있어요. 같은 기기에서 다시 인증해 주세요.";
  status(linkError,"err");
  goAccountTab();
  try{history.replaceState(null,"",url.pathname);}catch(e){}
 }
 client.auth.getSession().then(({data})=>{
  session=data.session;
  if(session){
   linkError="";
   if(pendingAuthReturn)completeAuthReturn(session);else showSession();
   pullCloud();
  }else{
   showSession();
   if(authLinkReturn){
    linkError="인증 링크가 만료되었거나 이미 사용되었습니다. 다시 시도해 주세요.";
    status(linkError,"err");
    goAccountTab();
   }
  }
 });
 client.auth.onAuthStateChange((event,s)=>{
  const prev=session; session=s;
  if(event==="SIGNED_OUT"){welcomeMsg="";pendingAuthReturn=false;showSession();showAuthPane("login");}
  else if(event==="SIGNED_IN"&&(!prev||prev.user.id!==(s&&s.user.id))){showSession();hideResend();if(pendingAuthReturn&&s)completeAuthReturn(s);pullCloud();}
  else {showSession();if(pendingAuthReturn&&s)completeAuthReturn(s);}
 });
 document.addEventListener("input",()=>window.ieumScheduleSave&&window.ieumScheduleSave());
 document.addEventListener("change",()=>window.ieumScheduleSave&&window.ieumScheduleSave());
 const enter=(id,fn)=>{const el=$(id);if(el)el.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();fn();}})};
 enter("loginPass",()=>login());
 enter("loginUser",()=>login());
 enter("signupEmail",()=>signup());
 enter("signupPass",()=>signup());
 enter("signupPass2",()=>signup());
 const p1=$("signupPass"),p2=$("signupPass2"),pm=$("passMatch");
 const checkMatch=function(){
  if(!pm)return true;
  const a=p1?p1.value:"",b=p2?p2.value:"";
  if(!b){pm.textContent="";pm.className="field-msg";return false}
  if(a!==b){pm.textContent="비밀번호가 일치하지 않습니다.";pm.className="field-msg err";return false}
  pm.textContent="비밀번호가 일치합니다.";pm.className="field-msg ok";return true;
 };
 if(p1)p1.addEventListener("input",checkMatch);
 if(p2)p2.addEventListener("input",checkMatch);
 const su=$("signupUser");
 if(su)su.addEventListener("input",()=>{usernameChecked=false;const m=$("usernameCheck");if(m){m.textContent="";m.className="field-msg";}});
}

function hideResend(){const b=$("resendBtn");if(b)b.hidden=true;}

function goAccountTab(){try{if(typeof window.go==="function")window.go("account");}catch(e){}}

function completeAuthReturn(s){
 pendingAuthReturn=false;
 const name=(s.user.user_metadata&&s.user.user_metadata.username)||s.user.email;
 welcomeMsg="회원가입이 완료되었습니다! ("+name+"님 로그인됨)";
 try{history.replaceState(null,"",window.location.pathname);}catch(e){}
 goAccountTab();
 showSession();
}

window.showAuthPane=function(name){
 const login=name!=="signup";
 const lp=$("loginPane"),sp=$("signupPane"),sl=$("subLogin"),ss=$("subSignup");
 if(lp)lp.hidden=!login; if(sp)sp.hidden=login;
 if(sl)sl.classList.toggle("active",login); if(ss)ss.classList.toggle("active",!login);
 if(!session)status(linkError||(login?"아이디와 비밀번호로 로그인하세요.":"가입 후 Gmail로 받은 인증 링크를 클릭해 주세요."),linkError?"err":"");
};

function showSession(){
 const panes=$("authPanes"), acc=$("authAccount");
 if(!session){
  if(panes)panes.hidden=false;
  if(acc)acc.hidden=true;
  status(linkError||"아이디와 비밀번호로 로그인하세요.",linkError?"err":"");
  return;
 }
 const name=(session.user.user_metadata&&session.user.user_metadata.username)||session.user.email;
 if(panes)panes.hidden=true;
 if(acc)acc.hidden=false;
 const nm=$("accountName"); if(nm)nm.textContent=name+"님 로그인됨";
 status(welcomeMsg||name+"님 로그인되었습니다.","ok");
 saveStatus(saveInFlight?"저장 중…":"자동 저장 켜짐");
}

window.checkUsername=async function(){
 if(!configured())return;
 const el=$("usernameCheck"), u=$("signupUser").value.trim().toLowerCase();
 usernameChecked=false;
 if(!/^[a-z0-9_]{4,20}$/.test(u)){el.className="field-msg err";el.textContent="영문 소문자·숫자·밑줄 4~20자로 입력하세요.";return}
 el.className="field-msg";el.textContent="확인 중…";
 let {data,error}=await client.rpc("ieum_username_available",{p_username:u});
 usernameChecked=!error&&data===true;
 el.className="field-msg "+(usernameChecked?"ok":"err");
 el.textContent=error?"중복 확인에 실패했습니다.":(usernameChecked?"사용 가능한 아이디입니다.":"이미 사용 중인 아이디입니다.");
};

window.signup=async function(){
 if(!configured())return;
 linkError="";
 const username=$("signupUser").value.trim().toLowerCase(), email=$("signupEmail").value.trim().toLowerCase(), password=$("signupPass").value;
 if(!/^[a-z0-9_]{4,20}$/.test(username))return status("아이디를 확인해 주세요. (영문 소문자·숫자·밑줄 4~20자)","err");
 if(!usernameChecked)return status("아이디 중복 확인을 먼저 해 주세요.","err");
 if(!/^[^@\s]+@gmail\.com$/i.test(email))return status("Gmail 주소를 입력해 주세요.","err");
 if(password.length<8)return status("비밀번호는 8자 이상이어야 합니다.","err");
 const password2=$("signupPass2")?$("signupPass2").value:"";
 if(password!==password2){
  const pm=$("passMatch");if(pm){pm.textContent="비밀번호가 일치하지 않습니다.";pm.className="field-msg err"}
  return status("비밀번호가 일치하지 않습니다. 비밀번호 확인 칸을 다시 입력해 주세요.","err");
 }
 status("인증 메일을 보내는 중…");
 let {data:ok,error:ce}=await client.rpc("ieum_username_available",{p_username:username});
 if(ce||ok!==true)return status("아이디를 다시 확인해 주세요.","err");
 const {data,error}=await client.auth.signUp({email,password,options:{data:{username},emailRedirectTo:location.origin+location.pathname}});
 if(error)return status(errMsg(error),"err");
 if(data.session){session=data.session;showSession();return}
 if(data.user&&Array.isArray(data.user.identities)&&data.user.identities.length===0){
  return status("이미 가입된 Gmail 주소입니다. 로그인하거나 다른 Gmail을 사용해 주세요.","err");
 }
 markMailSent();
 status(email+"로 인증 메일을 보냈습니다. Gmail의 인증 링크를 클릭한 뒤 이 사이트로 돌아오세요.","ok");
 const rb=$("resendBtn");if(rb)rb.hidden=false;
};

window.resend=async function(){
 if(!configured())return;
 linkError="";
 const email=$("signupEmail").value.trim().toLowerCase();
 if(!/^[^@\s]+@gmail\.com$/i.test(email))return status("Gmail 주소를 먼저 입력해 주세요.","err");
 const {error}=await client.auth.resend({type:"signup",email});
 if(error)return status(errMsg(error),"err");
 markMailSent();
 status(email+"로 인증 메일을 다시 보냈습니다. Gmail의 인증 링크를 클릭해 주세요.","ok");
};

window.login=async function(){
 if(!configured())return;
 linkError="";
 const username=$("loginUser").value.trim().toLowerCase(), password=$("loginPass").value;
 if(!username||!password)return status("아이디와 비밀번호를 입력해 주세요.","err");
 status("로그인 중…");
 const {data:email,error:le}=await client.rpc("ieum_email_for_username",{p_username:username});
 if(le||!email)return status("아이디 또는 비밀번호가 올바르지 않습니다.","err");
 const {data,error}=await client.auth.signInWithPassword({email,password});
 if(error)return status("아이디 또는 비밀번호가 올바르지 않습니다.","err");
 session=data.session;
 $("loginPass").value="";
 showSession();
 await pullCloud();
};

window.logout=async function(){
 if(!client)return;
 clearTimeout(saveTimer);
 const {error}=await client.auth.signOut();
 if(error)return status("로그아웃 실패: "+error.message,"err");
 session=null;
 welcomeMsg="";pendingAuthReturn=false;
 showSession();
 showAuthPane("login");
};

function payloadNow(){try{return window.ieumCollectData?window.ieumCollectData():null}catch(e){return null}}

window.ieumScheduleSave=function(){
 if(!session)return;
 clearTimeout(saveTimer);
 saveStatus("저장 중…");
 saveTimer=setTimeout(pushCloud,900);
};

async function pushCloud(){
 if(!session)return;
 if(saveInFlight){saveQueued=true;return}
 const payload=payloadNow(); if(!payload)return;
 const uid=session.user.id;
 saveInFlight=(async()=>{
  const {error}=await client.from("student_data").upsert({user_id:uid,payload,updated_at:new Date().toISOString()},{onConflict:"user_id"});
  if(error)saveStatus("저장 실패: "+error.message);
  else saveStatus("자동 저장됨 · "+fmtTime(new Date()));
 })();
 await saveInFlight; saveInFlight=null;
 if(saveQueued){saveQueued=false;pushCloud();}
}

async function pullCloud(){
 if(!session||pulling)return;
 pulling=true;
 try{
  const {data,error}=await client.from("student_data").select("payload").eq("user_id",session.user.id).maybeSingle();
  if(error){saveStatus("불러오기 실패: "+error.message);return}
  if(!data||!data.payload){saveStatus("자동 저장 켜짐 · 입력하면 자동으로 저장됩니다.");return}
  try{if(window.ieumApplyData)window.ieumApplyData(data.payload);}catch(e){}
  saveStatus("저장된 내용을 불러왔습니다 · 자동 저장됨");
 }finally{pulling=false}
}

window.addEventListener("DOMContentLoaded",init);
})();
