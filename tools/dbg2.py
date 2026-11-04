import asyncio
from playwright.async_api import async_playwright
from PIL import Image
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/walk/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('map')");await pg.wait_for_timeout(1200)
        fr=[]
        for key in ['a','d']:
            await pg.keyboard.down(key)
            for i in range(6):
                await pg.wait_for_timeout(70);fn=S+f'd2_{key}{i}.png';await pg.screenshot(path=fn,clip={'x':560,'y':360,'width':360,'height':180});fr.append(fn)
            await pg.keyboard.up(key)
        ims=[Image.open(f) for f in fr];sh=Image.new('RGB',(360*6,180*2))
        for k,im in enumerate(ims):sh.paste(im,((k%6)*360,(k//6)*180))
        sh.save(S+'d2.png')
        await b.close()
asyncio.run(main())
