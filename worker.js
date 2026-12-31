// Deploy as a Cloudflare module Worker.
export default {
 async fetch(request, env) {
  if (!env.SITE_ORIGIN || request.headers.get('Origin') !== env.SITE_ORIGIN)
   return new Response(null, {status:403})
  const headers = {'Access-Control-Allow-Origin': env.SITE_ORIGIN,
   'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'}
  const reply = status => new Response(null,{status,headers})
  if (request.method==='OPTIONS') return reply(204)
  if (request.method!=='POST') return reply(405)
  const ip = request.headers.get('CF-Connecting-IP')
  if (!ip || !env.FEEDBACK_LIMITER) return reply(503)
  try {
   const {success} = await env.FEEDBACK_LIMITER.limit({key: ip})
   if (!success) return reply(429)
  } catch {
   return reply(503)
  }
  if (!request.headers.get('content-type')?.startsWith('application/json') ||
      !(Number(request.headers.get('content-length') ?? Infinity)<=8192)) return reply(400)
  const {subject,message} = await request.json().catch(()=>null) || {}
  if (typeof subject!=='string'||typeof message!=='string'||!message.trim()||
      subject.length>200||message.length>1200) return reply(400)
  const response = await fetch(env.DISCORD_WEBHOOK_URL,{method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({content:'Artist feedback • '+subject+'\n'+message,allowed_mentions:{parse:[]}})})
  return reply(response.ok?204:502)
 }
}
