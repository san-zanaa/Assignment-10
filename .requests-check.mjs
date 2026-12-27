import { spawn } from "node:child_process"
import { createServer } from "node:http"
import { randomBytes, randomUUID } from "node:crypto"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { MongoClient } from "mongodb"

const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const check=(condition,label)=>{if(!condition)throw new Error(label)}
const suffix=randomBytes(6).toString("hex"),database=`ecocycle_requests_test_${suffix}`
const uri=process.env.MONGODB_URL.replace(/^(mongodb(?:\+srv)?:\/\/[^/]+)\/[^?]*/,`$1/${database}`)
const mongo=new MongoClient(uri,{serverSelectionTimeoutMS:5000})
const origin="http://localhost:3227",api="http://localhost:3228",proxyOrigin="http://localhost:3229",password=randomBytes(16).toString("hex")
let frontend,backend,browser,ws,proxy,connected=false,writes=false,mode="normal"
async function request(base,path,options={}) {return fetch(base+path,{...options,redirect:"manual",signal:AbortSignal.timeout(25000)})}
const cookieHeader=response=>{const jar=new Map();for(const cookie of response.headers.getSetCookie()){const pair=cookie.split(";")[0],name=pair.slice(0,pair.indexOf("="));if(/max-age=0(?:;|$)/i.test(cookie)||!pair.slice(pair.indexOf("=")+1))jar.delete(name);else jar.set(name,pair)}return [...jar.values()].join("; ")}
async function signup(name){const email=`${name.toLowerCase()}-${suffix}@example.test`;const response=await request(origin,"/api/auth/sign-up/email",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({name,email,password})});check(response.ok,`Signup HTTP ${response.status}`);return{id:(await response.json()).user.id,email,cookie:cookieHeader(response)}}
async function token(account){const response=await request(origin,"/api/auth/token",{headers:{cookie:account.cookie}});check(response.ok,`JWT HTTP ${response.status}`);return(await response.json()).token}
const authHeaders=jwt=>({Authorization:`Bearer ${jwt}`})
const requestsPath="/api/customer/requests"
const detailPath=id=>`${requestsPath}/${encodeURIComponent(id)}`
async function list(jwt,query=""){const response=await request(api,requestsPath+query,{headers:authHeaders(jwt)});check(response.ok,`List HTTP ${response.status}`);return(await response.json()).data}
async function detail(jwt,id){const response=await request(api,detailPath(id),{headers:authHeaders(jwt)});check(response.ok,`Detail HTTP ${response.status}`);return(await response.json()).data}
async function cancel(jwt,id,payload={}){return request(api,detailPath(id)+"/cancel",{method:"POST",headers:{...authHeaders(jwt),"content-type":"application/json"},body:JSON.stringify(payload)})}

try{
  check(mongo.db().databaseName===database,"Database isolation")
  await mongo.db().command({ping:1});connected=true
  const env={...process.env,MONGODB_URL:uri,MONGODB_URI:uri,BETTER_AUTH_SECRET:randomBytes(32).toString("hex"),BETTER_AUTH_URL:origin,CLIENT_URL:origin,JWT_ISSUER:origin,JWT_AUDIENCE:"ecocycle-api",API_URL:proxyOrigin,PORT:"3228"}
  backend=spawn(process.execPath,["index.js"],{cwd:"D:/assignment-10-server",env,windowsHide:true,stdio:"ignore"})
  frontend=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--port","3227"],{env,windowsHide:true,stdio:"ignore"})
  proxy=createServer(async(req,res)=>{
    if(mode==="error"&&req.url.includes(requestsPath)){res.writeHead(503,{"content-type":"application/json"});res.end(JSON.stringify({success:false,message:"Unavailable"}));return}
    if(mode==="cancel-error"&&req.url.endsWith("/cancel")){res.writeHead(503,{"content-type":"application/json"});res.end(JSON.stringify({success:false,message:"Unavailable"}));return}
    if(mode==="delay"&&req.url.includes(requestsPath))await sleep(2500)
    if(mode==="cancel-delay"&&req.url.endsWith("/cancel"))await sleep(2000)
    try{const chunks=[];for await(const chunk of req)chunks.push(chunk);const result=await fetch(api+req.url,{method:req.method,headers:{authorization:req.headers.authorization||"",...(req.method==="POST"?{"content-type":"application/json"}:{})},body:req.method==="POST"?Buffer.concat(chunks):undefined});res.writeHead(result.status,{"content-type":"application/json"});res.end(await result.text())}catch{res.writeHead(503);res.end()}
  });await new Promise(resolve=>proxy.listen(3229,resolve))
  for(let i=0;i<60;i++){try{if((await request(api,"/api/ready")).ok&&(await request(origin,"/login")).ok)break}catch{}await sleep(300)}
  check((await request(api,"/api/ready")).ok,"Backend ready")
  check((await request(origin,"/dashboard/my-requests")).status===307,"Anonymous page access")
  check((await request(api,requestsPath)).status===401,"Anonymous API access")
  check((await cancel("invalid","REQ-INVALID")).status===401,"Invalid JWT denied")
  writes=true
  const a=await signup("RequestsCustomer"),b=await signup("OtherCustomer"),privileged=await signup("Privileged")
  const jwtA=await token(a),jwtB=await token(b)
  for(const role of ["admin","operator"]){await mongo.db().collection("user").updateOne({email:privileged.email},{$set:{role}});const jwt=await token(privileged);check((await request(api,requestsPath,{headers:authHeaders(jwt)})).status===403,`${role} list denial`);check((await cancel(jwt,"REQ-PRIVATE")).status===403,`${role} cancellation denial`);const page=await request(origin,"/dashboard/my-requests",{headers:{cookie:privileged.cookie}});check((await page.text()).includes("This dashboard is not for your account"),`${role} page denial`)}
  const empty=await list(jwtA);check(empty.counts.total===0&&empty.requests.length===0,"Empty database")
  console.log("Unauthenticated and wrong-role denial, empty database passed")
  await mongo.db().collection("categories").insertOne({_id:"test-paper",name:"Paper fixture",pricePerKg:10,active:true})
  await mongo.db().collection("serviceAreas").insertOne({_id:"test-area",name:"Area fixture",active:true})
  const newPickup=await request(api,requestsPath,{method:"POST",headers:{...authHeaders(jwtA),"content-type":"application/json"},body:JSON.stringify({idempotencyKey:randomUUID(),categories:[{categoryId:"test-paper",estimatedWeight:2}],contactName:"RequestsCustomer",phone:"01700000000",serviceAreaId:"test-area",address:"Isolated test pickup address",preferredDate:new Date(Date.now()+3*86400000).toISOString().slice(0,10),preferredTime:"14:00"})})
  check(newPickup.status===201,"Existing POST pickup still works")
  const createdNumber=(await newPickup.json()).data.requestNumber
  const submitted=await detail(jwtA,createdNumber);check(submitted.estimatedFee===20&&submitted.pickup.address==="Isolated test pickup address"&&submitted.timeline[0].status==="REQUESTED","Real submission visible in detail")
  const statuses=["REQUESTED","APPROVED","SCHEDULED","COLLECTED","AWAITING_PAYMENT","PAID","COMPLETED","REJECTED","CANCELLED","REQUESTED","APPROVED"]
  const records=statuses.map((status,index)=>{const createdAt=new Date(Date.UTC(2026,0,15-index,9));const collected=["COLLECTED","AWAITING_PAYMENT","PAID","COMPLETED"].includes(status);return{customerId:a.id,requestNumber:`REQ-${status}-${index}`,status,paymentStatus:["PAID","COMPLETED"].includes(status)?"PAID":"UNPAID",estimatedFee:55, ...(collected?{finalFee:45}:{}),createdAt,updatedAt:createdAt,categories:[{categoryName:"Plastic fixture",estimatedWeight:5.5,unitPrice:10,notes:"Clean bottles",...(collected?{actualWeight:4.5}:{}),processingStatus:status==="COMPLETED"?"PROCESSED":"PENDING"}],pickup:{contactName:"RequestsCustomer",phone:"01700000000",serviceAreaName:"Area fixture",address:"House 11 test lane",preferredDate:"2026-01-20",preferredTime:"14:00",instructions:"Test-only instructions"},...(status==="APPROVED"?{statusHistory:[{status:"APPROVED",at:new Date(createdAt.getTime()+3600000)}],operator:{name:"Operator display",internalSecret:"DO-NOT-EXPOSE"}}:{}),...(status==="REJECTED"?{rejectionReason:"Fixture area temporarily closed"}:{}),...(status==="CANCELLED"?{cancelledAt:new Date(createdAt.getTime()+3600000)}:{})}})
  await mongo.db().collection("collectionRequests").insertMany(records)
  await mongo.db().collection("collectionRequests").insertOne({customerId:b.id,requestNumber:"REQ-PRIVATE",status:"REQUESTED",paymentStatus:"UNPAID",createdAt:new Date(),estimatedFee:99,categories:[{categoryName:"Other owner secret",estimatedWeight:9}],pickup:{address:"Private other owner"}})
  await mongo.db().collection("payments").insertMany([{customerId:a.id,requestNumber:"REQ-PAID-5",amount:45,status:"PAID",verifiedAt:new Date(),createdAt:new Date(),privateReference:"DO-NOT-EXPOSE"},{customerId:b.id,requestNumber:"REQ-PAID-5",amount:999,status:"PAID",createdAt:new Date()}])
  const all=await list(jwtA);check(all.counts.total===12&&all.counts.pending===9&&all.counts.completed===1&&all.counts.cancelledOrRejected===2&&all.requests.length===8,"True owner statistics and pagination")
  check(all.requests.every(record=>record.requestNumber!=="REQ-PRIVATE"),"List ownership")
  check((await list(jwtB)).counts.total===1,"Other owner sees only own request")
  check((await list(jwtA,"?status=APPROVED")).filteredTotal===2,"Status filter")
  check((await list(jwtA,"?search=req-approved-10")).filteredTotal===1,"Case-insensitive ID search")
  check((await list(jwtA,"?search=req-approved-1")).filteredTotal===2,"Partial ID search")
  check((await list(jwtA,"?search=%5B.*%5D")).filteredTotal===0,"Regex escaped")
  check((await list(jwtA,"?from=2026-01-14&to=2026-01-14")).filteredTotal===1,"Bangladesh inclusive date filter")
  check((await list(jwtA,"?sort=oldest")).requests[0].requestNumber==="REQ-APPROVED-10","Oldest sort")
  check((await list(jwtA,"?page=2")).requests.length===4,"Server second page")
  check((await request(api,requestsPath+"?customerId="+b.id,{headers:authHeaders(jwtA)})).status===400,"Owner query injection rejected")
  check((await request(api,requestsPath+"?from=2026-02-02&to=2026-01-01",{headers:authHeaders(jwtA)})).status===400,"Invalid date range rejected")
  check((await request(api,detailPath("REQ-PRIVATE"),{headers:authHeaders(jwtA)})).status===404,"Cross-owner detail denied")
  check((await cancel(jwtA,"REQ-PRIVATE")).status===404,"Cross-owner cancel denied")
  const approved=await detail(jwtA,"REQ-APPROVED-1");check(approved.operatorName==="Operator display"&&approved.timeline.some(event=>event.status==="APPROVED"&&event.at)&&!JSON.stringify(approved).includes("DO-NOT-EXPOSE"),"Actual timeline and safe operator display")
  const paid=await detail(jwtA,"REQ-PAID-5");check(paid.payments.length===1&&paid.payments[0].amount===45&&!JSON.stringify(paid).includes("DO-NOT-EXPOSE"),"Owner-scoped payment details")
  const rejected=await detail(jwtA,"REQ-REJECTED-7");check(rejected.rejectionReason==="Fixture area temporarily closed","Rejection reason")
  console.log("Existing pickup submission, owner metrics, search, date, sort, pagination, detail/timeline and safe payment fields passed")
  for(const status of ["COLLECTED","AWAITING_PAYMENT","PAID","COMPLETED","REJECTED"]){const index=statuses.indexOf(status);check((await cancel(jwtA,`REQ-${status}-${index}`)).status===409,`${status} cannot cancel`)}
  check((await cancel(jwtA,"REQ-REQUESTED-0",{status:"APPROVED",customerId:b.id})).status===400,"Body status/owner injection rejected")
  const race=await Promise.all([cancel(jwtA,"REQ-REQUESTED-0"),cancel(jwtA,"REQ-REQUESTED-0")]);check(race.every(response=>response.ok),"Concurrent idempotent cancel")
  const cancelled=await mongo.db().collection("collectionRequests").findOne({requestNumber:"REQ-REQUESTED-0"});check(cancelled.status==="CANCELLED"&&cancelled.statusHistory.filter(event=>event.status==="CANCELLED").length===1,"Single atomic cancellation event")
  for(const id of ["REQ-APPROVED-1","REQ-SCHEDULED-2"])check((await cancel(jwtA,id)).ok,`${id} cancellation permitted`)
  check((await detail(jwtA,"REQ-REQUESTED-0")).timeline.some(event=>event.status==="CANCELLED"&&event.at),"Cancellation timestamp recorded")
  console.log("Allowed/disallowed cancellation, injection, concurrent idempotency and recorded timeline passed")

  browser=spawn("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",["--headless=new","--disable-gpu","--no-first-run","--remote-debugging-port=9367",`--user-data-dir=${mkdtempSync(join(tmpdir(),"ecocycle-requests-"))}`,"about:blank"],{windowsHide:true,stdio:"ignore"})
  let targets;for(let i=0;i<40;i++){try{targets=await(await fetch("http://127.0.0.1:9367/json/list",{signal:AbortSignal.timeout(800)})).json();if(targets.length)break}catch{}await sleep(250)}
  check(targets?.length,"Browser unavailable")
  ws=new WebSocket(targets.find(target=>target.type==="page").webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject})
  let id=0;const pending=new Map();ws.onmessage=event=>{const message=JSON.parse(event.data);if(pending.has(message.id)){pending.get(message.id)(message.result);pending.delete(message.id)}}
  const call=(method,params={})=>new Promise(resolve=>{pending.set(++id,resolve);ws.send(JSON.stringify({id,method,params}))})
  const evaluate=async expression=>(await call("Runtime.evaluate",{expression,returnByValue:true}))?.result?.value
  async function until(expression,label,limit=80){for(let i=0;i<limit;i++){if(await evaluate(expression))return;await sleep(200)}throw new Error(label)}
  async function setAccountCookie(account){const cookie=account.cookie.split("; ").find(value=>value.startsWith("better-auth.session_token="));const equals=cookie.indexOf("=");await call("Network.setCookie",{name:cookie.slice(0,equals),value:cookie.slice(equals+1),url:origin,httpOnly:true,path:"/"})}
  await setAccountCookie(a)
  const navigate=async(path="/dashboard/my-requests")=>{await call("Page.navigate",{url:origin+path});await until(`location.pathname===${JSON.stringify(path.split("?")[0])} && !!document.querySelector('main')`,"Customer page loaded")}
  mode="delay";await navigate();await until("!!document.querySelector('[aria-label=\"Loading your requests\"]')","Loading state",10);await until("document.body.innerText.includes('Pickup history')","Loaded request list");mode="normal"
  for(const width of [320,768,1440]){await call("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:false});await navigate();await until("document.body.innerText.includes('Pickup history')","Loaded list");check(await evaluate("document.documentElement.scrollWidth<=innerWidth+1 && !document.body.innerText.includes('REQ-PRIVATE')"),`List layout ${width}`);console.log(`Request list ${width}px passed`)}
  await evaluate("document.getElementById('request-search').value='REQ-REQUESTED-9'; document.getElementById('request-status').value='REQUESTED'; document.querySelector('form[aria-label=\"Filter pickup requests\"] button[type=submit]').click()")
  await until("location.search.includes('REQ-REQUESTED-9') && document.body.innerText.includes('1 request found')","Search and status filter browser")
  await evaluate("document.querySelector('a[href=\"/dashboard/my-requests/REQ-REQUESTED-9\"]').click()")
  await until("location.pathname.endsWith('REQ-REQUESTED-9') && document.body.innerText.includes('Request timeline')","Detail navigation")
  for(const width of [320,768,1440]){await call("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:false});await sleep(150);check(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"),`Detail layout ${width}`)}
  await evaluate("document.querySelector('button[aria-label=\"Cancel request REQ-REQUESTED-9\"]').click()")
  await until("document.body.innerText.includes('Cancel this pickup request?')","Confirm dialog")
  mode="cancel-error";await evaluate("Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('Confirm cancellation')).click()")
  await until("document.body.innerText.includes('Cancellation unavailable')","Cancel error state")
  mode="cancel-delay";await evaluate("Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('Confirm cancellation')).click()")
  await until("document.body.innerText.includes('Cancelling…')","Cancel pending state",10)
  await until("document.body.innerText.includes('Cancellation confirmed') || document.body.innerText.includes('Request cancelled')","Cancel success state")
  mode="normal";await until("document.body.innerText.includes('Cancelled')","Refreshed cancelled status")
  const browserCancelled=await detail(jwtA,"REQ-REQUESTED-9");check(browserCancelled.status==="CANCELLED"&&!browserCancelled.canCancel,"Cancellation persisted from browser")
  console.log("Browser filtering, detail, mobile/tablet/desktop layouts, cancellation confirmation, error, pending and success passed")
  await navigate("/dashboard/my-requests/REQ-PRIVATE");await until("document.body.innerText.includes('Request not found')","Unauthorized detail page hidden")
  await navigate("/dashboard/my-requests?search=none-matching");await until("document.body.innerText.includes('No matching requests')","Filtered empty state")
  mode="error";await navigate();await until("document.body.innerText.includes('Your requests are temporarily unavailable')","API error state")
  mode="normal";await mongo.db().collection("collectionRequests").deleteMany({customerId:b.id});await setAccountCookie(b);await navigate();await until("document.body.innerText.includes('No pickup requests yet')","Genuine empty customer state")
  console.log("Browser unauthorized detail, filtered empty, error and genuine empty states passed")
}catch(error){console.log("Request management test failed:",error.message);process.exitCode=1}
finally{ws?.close();browser?.kill();frontend?.kill();backend?.kill();proxy?.close();if(connected&&writes&&mongo.db().databaseName===database){try{await mongo.db().dropDatabase();console.log("Isolated requests test database cleaned up")}catch(error){console.log("Test cleanup failed:",error.name);process.exitCode=1}}await mongo.close()}
