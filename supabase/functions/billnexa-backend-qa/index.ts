Deno.serve(()=>new Response(JSON.stringify({error:"Read-only QA completed; endpoint closed"}),{status:410,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}}));
