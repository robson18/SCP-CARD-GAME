import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/eng/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';document.body.classList.add('nocrt');go('eng')");await pg.wait_for_timeout(900)
        await pg.evaluate("(()=>{const d=SC.eng._dbg();d.L.x=760;d.L.y=470;})()")
        # força posição válida perto do topo para câmera alta
        await pg.evaluate("(()=>{const d=SC.eng._dbg();d.L.x=760;d.L.y=330})()");await pg.wait_for_timeout(1500)
        for i in range(4):
            await pg.screenshot(path=S+f'fx{i}.png');await pg.wait_for_timeout(1700)
        # tenta atravessar um funcionário
        print(await pg.evaluate("ENGW.map(w=>[Math.round(w.x),Math.round(w.y),w.face])"))
        print(errs);await b.close()
asyncio.run(main())
