/* Shared front-end helpers. Data now lives in MongoDB; this file talks to the server API. */
var HMS=(function(){
  var SKEY="meridian_hms_session", memSess=null, toastT, H={db:{docs:[],slots:[],users:[]}};

  H.iso=function(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};

  /* session = {role, id, name, token}, kept for this browser tab only */
  H.session=function(){try{var r=sessionStorage.getItem(SKEY);if(r)return JSON.parse(r)}catch(e){}return memSess};
  H.setSession=function(s){memSess=s;try{if(s)sessionStorage.setItem(SKEY,JSON.stringify(s));else sessionStorage.removeItem(SKEY)}catch(e){}};
  H.guard=function(role){var s=H.session();if(!s||s.role!==role){H.setSession(null);location.href="login.html";return null}return s};
  H.logout=function(){H.setSession(null);location.href="login.html"};

  /* talk to the server */
  H.api=async function(method,url,body){
    var s=H.session(), headers={"Content-Type":"application/json"}; if(s&&s.token)headers.Authorization="Bearer "+s.token;
    var r, j={};
    try{r=await fetch(url,{method:method,headers:headers,body:body?JSON.stringify(body):undefined})}
    catch(e){throw new Error("Can't reach the server. Check that it is running and try again.")}
    try{j=await r.json()}catch(e){}
    if(r.status===401&&s){H.setSession(null);location.href="login.html"}
    if(!r.ok)throw new Error(j.error||"Something went wrong. Please try again.");
    return j;
  };
  H.refresh=async function(){H.db=await H.api("GET","/api/data");return H.db};
  H.load=function(){return H.db};

  H.docOf=function(id){return H.db.docs.filter(function(d){return d.id===id})[0]};
  H.userOf=function(id){return H.db.users.filter(function(u){return u.id===id})[0]};
  H.myAppt=function(uid){return H.db.slots.filter(function(s){return s.by===uid})[0]};
  H.cmp=function(a,b){var x=a.date+a.time,y=b.date+b.time;return x<y?-1:x>y?1:0};
  H.isPast=function(s){return new Date(s.date+"T"+s.time+":00")<new Date()};
  H.esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  H.fmtDate=function(s){var p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})};
  H.toast=function(m){var t=document.getElementById("toast");
    if(!t){t=document.createElement("div");t.id="toast";t.className="toast";t.setAttribute("role","status");document.body.appendChild(t)}
    t.textContent=m;t.style.display="block";clearTimeout(toastT);toastT=setTimeout(function(){t.style.display="none"},2600)};

  /* confirmation prompt: o = {title, rows:[[label,value],...], ok, danger} */
  H.confirm=function(o,onOk){
    var d=document.createElement("dialog"); d.className="dlg";
    d.innerHTML='<h3>'+H.esc(o.title)+'</h3><div class="dlg-body">'+o.rows.map(function(r){return '<div><span>'+H.esc(r[0])+'</span><strong>'+H.esc(r[1])+'</strong></div>'}).join("")+'</div>'
      +'<div class="dlg-actions"><button class="btn ghost" data-x>Go back</button><button class="btn'+(o.danger?' danger-solid':'')+'" data-ok>'+H.esc(o.ok)+'</button></div>';
    document.body.appendChild(d);
    d.addEventListener("click",function(e){
      if(e.target.hasAttribute("data-ok")){d.close();onOk()}
      else if(e.target.hasAttribute("data-x"))d.close();
      else if(e.target===d){var b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()}});
    d.addEventListener("close",function(){d.remove()});
    d.showModal();
  };
  H.color=function(s){var p=["#0a8a4f","#0e9e8e","#2f7fd1","#e07a2f","#7a62d1","#d1496b"],h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%p.length;return p[h]};
  H.initials=function(n){return n.replace(/^Dr\.?\s*/i,"").split(/\s+/).map(function(w){return w[0]}).slice(0,2).join("").toUpperCase()};
  return H;
})();
