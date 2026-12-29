export default async({p,P,send,d})=>{
 let st={status:'needs_auth',message:'Claude Code is not logged in. Run `claude auth login` in a terminal.'},mod=[],modFalha=false;
 P.comandosExtras.casca_tutor_http=async a=>{
  if(a.rota.startsWith('/api/integration')&&a.metodo==='GET'&&!a.rota.includes('/api/integration/'))return{status:200,payload:{data:[{id:'claude-agent',name:'Claude Agent',methods:[{id:'claude-login',type:'external',label:'Claude Agent'}],connections:[{type:'credential',id:'c1',label:'Claude Agent',method:'external',...(st?{status:st}:{})}]}]}};
  if(a.rota.startsWith('/api/model')&&a.metodo==='GET'){if(modFalha)return{status:500,payload:null};return{status:200,payload:{data:[{id:'modelo-um',providerID:'opencode',name:'Modelo Um',capabilities:{input:['text']},variants:[],cost:[{input:0,output:0}],limit:{context:200000}},...mod]}}}
  const r=await fetch(P.serve.url+a.rota,{method:a.metodo,headers:a.corpo==null?{}:{'content-type':'application/json'},body:a.corpo??undefined});return{status:r.status,payload:await r.json().catch(()=>null)}};
 await p.click('#settings-trigger');await p.waitForTimeout(1500);
 const alvo=p.locator('#cfg-opencode-providers');
 if(!await alvo.isVisible()){console.log('abas',JSON.stringify(await p.$$eval('#settings-dialog [role=tab], #settings-dialog nav button',x=>x.map(e=>e.innerText))));await p.locator('#settings-dialog').getByText(/^Tutor$|Contas/).first().click();await p.waitForTimeout(1500)}
 const ver=async l=>{const o=alvo.locator('details.op-others');if(!await o.evaluate(e=>e.open))await o.locator('summary').click();await alvo.locator('select').selectOption('claude-agent');await p.waitForTimeout(400);console.log(l,JSON.stringify((await alvo.locator('.op-provider-generic').innerText()).replace(/\s+/g,' ')),JSON.stringify(await alvo.locator('select option').allInnerTexts()));await alvo.scrollIntoViewIfNeeded()};
 const rever=async()=>{await alvo.getByRole('button',{name:'Verificar de novo'}).first().click();await p.waitForTimeout(2500)};
 await p.waitForTimeout(1500);await ver('deslogado');await p.screenshot({path:d+'/claude.png'});
 st={status:'needs_auth',message:'Claude Code is not installed.'};await rever();await ver('sem instalar');
 st=null;await rever();await ver('sem modelo');
 modFalha=true;await rever();await ver('modelos 500');modFalha=false;
 mod=[{id:'m',providerID:'claude-agent',name:'Claude',capabilities:{input:['text']},variants:[],cost:[],limit:{context:1}}];await rever();await ver('ok');
}
