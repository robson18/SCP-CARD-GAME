import asyncio
from playwright.async_api import async_playwright
from PIL import Image
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/walk/'
import os;os.makedirs(S,exist_ok=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941},device_scale_factor=2)
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';document.body.classList.add('nocrt');go('lab')");await pg.wait_for_timeout(1200)
        await pg.keyboard.down('w');await pg.wait_for_timeout(900);await pg.keyboard.up('w')
        # lab: anda para a esquerda e direita capturando quadros
        frames=[]
        for key,shift in [('a',False),('d',False),('a',True),('d',True)]:
            if shift:await pg.keyboard.down('Shift')
            await pg.keyboard.down(key)
            for i in range(10):
                await pg.wait_for_timeout(55)
                r=await pg.evaluate("(()=>{const r=document.querySelector('#lpl').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
                fn=S+f'lab_{key}{int(shift)}_{i}.png';await pg.screenshot(path=fn,clip={'x':r[0]-15,'y':r[1]-10,'width':r[2]+30,'height':r[3]+20});frames.append(fn)
            await pg.keyboard.up(key)
            if shift:await pg.keyboard.up('Shift')
            await pg.wait_for_timeout(250)
            r=await pg.evaluate("(()=>{const r=document.querySelector('#lpl').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
            fn=S+f'lab_{key}{int(shift)}_stop.png';await pg.screenshot(path=fn,clip={'x':r[0]-15,'y':r[1]-10,'width':r[2]+30,'height':r[3]+20});frames.append(fn)
        ims=[Image.open(f) for f in frames];w=max(i.width for i in ims);h=max(i.height for i in ims)
        sheet=Image.new('RGB',(w*11,h*4),(255,255,255))
        for k,im in enumerate(ims):sheet.paste(im,((k%11)*w,(k//11)*h))
        sheet.save(S+'lab_walk.png')
        # mapa
        await pg.evaluate("go('map')");await pg.wait_for_timeout(1200);frames=[]
        for key,shift in [('a',False),('d',False),('d',True),('a',True)]:
            if shift:await pg.keyboard.down('Shift')
            await pg.keyboard.down(key)
            for i in range(10):
                await pg.wait_for_timeout(55)
                r=await pg.evaluate("(()=>{const r=document.querySelector('#pl').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
                fn=S+f'map_{key}{int(shift)}_{i}.png';await pg.screenshot(path=fn,clip={'x':r[0]-10,'y':r[1]-6,'width':r[2]+20,'height':r[3]+12});frames.append(fn)
            await pg.keyboard.up(key)
            if shift:await pg.keyboard.up('Shift')
            await pg.wait_for_timeout(250)
            fn=S+f'map_{key}{int(shift)}_stop.png';await pg.screenshot(path=fn,clip={'x':r[0]-10,'y':r[1]-6,'width':r[2]+20,'height':r[3]+12});frames.append(fn)
        ims=[Image.open(f) for f in frames];w=max(i.width for i in ims);h=max(i.height for i in ims)
        sheet=Image.new('RGB',(w*11,h*4),(255,255,255))
        for k,im in enumerate(ims):sheet.paste(im,((k%11)*w,(k//11)*h))
        sheet.save(S+'map_walk.png')
        await b.close()
asyncio.run(main())
