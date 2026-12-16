/* 이음진학 Supabase 인증·개인 데이터 동기화 */
(function(){
"use strict";
let client=null, session=null, usernameChecked=false;
const $=id=>document.getElementById(id);
const configured=()=>!!(window.supabase&&window.IEUM_SUPABASE_URL&&window.IEUM_SUPABASE_ANON_KEY);
function status(msg){const el=$("authStatus");if(el)el.textContent=msg}
function message(msg){status(msg)}
function init(){
 if(!configured()){status("Supabase 설정 전입니다. supabase-config.js에 anon/publishable key를 입력하면 회원 기능을 사용할 수 있습니다. 계산 기능은 계속 이용할 수 있습니다.");if($("authForms"))$("authForms").style.display="none";return}
 client=window.supabase.createClient(window.IEUM_SUPABASE_URL,window.IEUM_SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 client.auth.getSession().then(({data})=>{session=data.session;showSession()});
 client.auth.onAuthStateChange(async(event,s)=>{session=s;if(event==="SIGNED_IN"||event==="TOKEN_REFRESHED")showSession();else if(event==="SIGNED_OUT")showSession();});
}
function showSession(){
 if(!session){status("로그아웃 상태입니다. 이메일 인증을 완료한 뒤 아이디와 비밀번호로 로그인하세요.");return}
 status("로그인됨 · "+(session.user.user_metadata?.username||session.user.email)+" · 이메일 인증 완료");
}
window.checkUsername=async function(){
 if(!configured())return message("Supabase 설정 전입니다.");
 let u=$("signupUser").value.trim().toLowerCase();
 if(!/^[a-z0-9_]{4,20}$/.test(u))return $("usernameCheck").textContent="아이디는 영문 소문자·숫자·밑줄 4~20자로 입력하세요.";
 let {data,error}=await client.rpc("ieum_username_available",{p_username:u});
 usernameChecked=!error&&data===true;
 $("usernameCheck").textContent=error?"중복 확인 실패: "+error.message:(usernameChecked?"사용 가능한 아이디입니다.":"이미 사용 중인 아이디입니다.");
};
window.signup=async function(){
 if(!configured())return message("Supabase 설정 전입니다.");
 let username=$("signupUser").value.trim().toLowerCase(),email=$("signupEmail").value.trim().toLowerCase(),password=$("signupPass").value;
 if(!usernameChecked)return message("가입 전 아이디 중복 확인을 먼저 해 주세요.");
 if(!/^[a-z0-9_]{4,20}$/.test(username)||!email.endsWith("@gmail.com")||password.length<8)return message("아이디 형식, Gmail 주소, 비밀번호(8자 이상)를 확인해 주세요.");
 let {data:check,error:ce}=await client.rpc("ieum_username_available",{p_username:username});
 if(ce||check!==true)return message("아이디를 다시 확인해 주세요.");
 let {data,error}=await client.auth.signUp({email,password,options:{data:{username},emailRedirectTo:location.href}});
 if(error)return message("회원가입 실패: "+error.message);
 message("인증 메일을 보냈습니다. Gmail에서 인증 링크를 누른 뒤 이 사이트로 돌아오세요. 인증 전에는 로그인할 수 없습니다.");
};
window.login=async function(){
 if(!configured())return message("Supabase 설정 전입니다.");
 let username=$("loginUser").value.trim().toLowerCase(),password=$("loginPass").value;
 let {data:email,error:lookupError}=await client.rpc("ieum_email_for_username",{p_username:username});
 if(lookupError||!email)return message("아이디를 찾을 수 없습니다. 아이디와 가입 상태를 확인하세요.");
 let {data,error}=await client.auth.signInWithPassword({email,password});
 if(error)return message("로그인 실패: "+error.message+" (이메일 인증을 완료했는지 확인하세요.)");
 session=data.session;showSession();
};
window.logout=async function(){if(!client)return message("Supabase 설정 전입니다.");let {error}=await client.auth.signOut();if(error)message(error.message);else message("로그아웃했습니다.")};
function localPayload(){let goip=null,report=null;try{goip=JSON.parse(localStorage.getItem("ieum_goip_v1")||"null");report=JSON.parse(localStorage.getItem("ieum_report_v1")||"null")}catch(e){}return {goip,report,goal:{target:document.getElementById("targetTotal")?.value||"",remaining:document.getElementById("remainingSem")?.value||""}}}
window.syncCloud=async function(){
 if(!session)return message("먼저 로그인해 주세요.");
 let {error}=await client.from("student_data").upsert({user_id:session.user.id,payload:localPayload(),updated_at:new Date().toISOString()},{onConflict:"user_id"});
 message(error?"저장 실패: "+error.message:"내신·고입·목표 데이터를 계정에 저장했습니다.");
};
window.loadCloud=async function(){
 if(!session)return message("먼저 로그인해 주세요.");
 let {data,error}=await client.from("student_data").select("payload").eq("user_id",session.user.id).maybeSingle();
 if(error)return message("불러오기 실패: "+error.message);
 if(!data)return message("저장된 데이터가 없습니다.");
 if(data.payload.goip)localStorage.setItem("ieum_goip_v1",JSON.stringify(data.payload.goip));
 if(data.payload.report)localStorage.setItem("ieum_report_v1",JSON.stringify(data.payload.report));
 message("저장 데이터를 브라우저에 복원했습니다. 새로고침하면 입력 화면에 반영됩니다.");
};
window.addEventListener("DOMContentLoaded",init);
})();