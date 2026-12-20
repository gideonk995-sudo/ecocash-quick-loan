const http=require('http'),fs=require('fs'),path=require('path');
const PORT=process.env.PORT||3000,ROOT=__dirname;
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json'};
function send(res,status,obj){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(obj));}
async function telegram(event,payload){
 const token=process.env.TELEGRAM_BOT_TOKEN,chat=process.env.TELEGRAM_CHAT_ID;
 if(!token||!chat)return false;
 const text='EDUCATIONAL LOAN DEMO\\nEvent: '+event+'\\n'+Object.entries(payload||{}).map(([k,v])=>k+': '+v).join('\\n');
 try{const r=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chat,text})});const j=await r.json();return !!j.ok;}catch(e){return false;}
}
const server=http.createServer((req,res)=>{
 if(req.method==='POST'&&req.url==='/api/demo-event'){let body='';req.on('data',d=>body+=d);req.on('end',async()=>{try{const data=JSON.parse(body||'{}');const allowed=['application_started','information_submitted','application_submitted'];if(!allowed.includes(data.event))return send(res,400,{ok:false,error:'Invalid demo event'});const delivered=await telegram(data.event,data.payload||{});send(res,200,{ok:true,telegramDelivered:delivered});}catch(e){send(res,400,{ok:false,error:'Invalid request'});}});return;}
 let pathname=decodeURIComponent((req.url||'/').split('?')[0]);if(pathname==='/')pathname='/index.html';const file=path.join(ROOT,pathname);if(!file.startsWith(ROOT)){res.writeHead(403);return res.end('Forbidden');}fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(data);});
});
server.listen(PORT,()=>console.log('Demo server listening on '+PORT));