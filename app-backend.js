// 이음진학 Supabase 이메일 인증 연결
(function(){
  const url=window.IEUM_SUPABASE_URL, key=window.IEUM_SUPABASE_ANON_KEY;
  if(!window.supabase || !url || !key || key.includes("여기에_")) return;
  const client=window.supabase.createClient(url,key);
  window.ieumAccount={
    async signup(email,password){
      if(!email||!password||password.length<6) throw new Error("이메일과 6자 이상의 비밀번호를 입력하세요.");
      const {error}=await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}});
      if(error) throw error;
      return {message:"회원가입 요청 완료. 이메일 인증이 필요할 수 있습니다."};
    },
    async login(email,password){
      const {data,error}=await client.auth.signInWithPassword({email,password});
      if(error) throw error;
      return {message:`로그인되었습니다: ${data.user.email}`};
    },
    async logout(){
      const {error}=await client.auth.signOut();if(error)throw error;
      return {message:"로그아웃되었습니다."};
    }
  };
})();
