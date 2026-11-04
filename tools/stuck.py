import asyncio,json
from playwright.async_api import async_playwright
from PIL import Image,ImageDraw
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
JS="""(()=>{const d=SC.map._dbg(),P=d.P,out=[];const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 for(let k=0;k<d.PTS.length;k+=3){const q=d.PTS[k];
  for(const[ix,iy]of dirs){
   // existe estrada nessa direção? (amostra 40px à frente, ±50°)
   let exists=false;for(const a of[-.9,-.45,0,.45,.9]){const c=Math.cos(a),s=Math.sin(a),vx=ix*c-iy*s,vy=ix*s+iy*c;if(d.okPos(q[0]+vx*40,q[1]+vy*40)){exists=true;break}}
   if(!exists)continue;
   P.x=q[0];P.y=q[1];P.free=true;for(let i=0;i<30;i++)d.freeStep(ix,iy,190,1/60);
   const dist=Math.hypot(P.x-q[0],P.y-q[1]);if(dist<12)out.push([q[0],q[1],ix,iy,dist])}}
 return {n:d.PTS.length,stuck:out}})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(800)
        r=await pg.evaluate(JS);await b.close()
    print('pontos',r['n'],'travadas',len(r['stuck']))
    im=Image.open('assets/asset05.png').convert('RGB');d=ImageDraw.Draw(im)
    for x,y,ix,iy,dist in r['stuck']:
        d.line([(x,y),(x+ix*14,y+iy*14)],fill=(255,0,255),width=3);d.ellipse([x-3,y-3,x+3,y+3],fill=(255,255,0))
    im.save(S+'stuck_map.png')
asyncio.run(main())
