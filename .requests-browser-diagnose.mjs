const targets=await(await fetch('http://127.0.0.1:9367/json/list',{signal:AbortSignal.timeout(3000)})).json()
const target=targets.find(page=>page.url.startsWith('http://localhost:3227/'))
if(!target)throw new Error('No isolated app tab')
const ws=new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;setTimeout(()=>reject(new Error('Socket timeout')),5000).unref()})
const expression=`(async()=>{const response=await fetch('/api/auth/get-session');const session=await response.json();const match=session?.user?.email?.match(/^requestscustomer-([a-f0-9]{12})@example[.]test$/);const tokenResponse=await fetch('/api/auth/token');const {token}=await tokenResponse.json();const api=await fetch('http://localhost:3228/api/customer/requests?status=ALL&sort=newest&page=1',{headers:{Authorization:'Bearer '+token}});const data=await api.json();return {database:match?'ecocycle_requests_test_'+match[1]:null,headings:[...document.querySelectorAll('h1,h2')].map(x=>x.textContent),tokenStatus:tokenResponse.status,apiStatus:api.status,success:data.success,count:data.data?.counts?.total,message:data.message}})()`
const inspect=await new Promise((resolve,reject)=>{ws.onmessage=event=>{const result=JSON.parse(event.data);if(result.id===1)resolve(result.result?.result?.value)};ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}));setTimeout(()=>reject(new Error('Evaluation timeout')),10000).unref()})
console.log(inspect);ws.close()
