import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-card-save',JSON.stringify({tutDone:true,met:{eng:1}}))");await pg.reload();await pg.wait_for_timeout(700)
        for npc in ['pes','eng']:
            await pg.evaluate(f"document.querySelector('#boot').style.display='none';CUR_NPC='{npc}';go('duel')");await pg.wait_for_timeout(700)
            await pg.screenshot(path=S+f'bonus_{npc}.png')
            print(npc,await pg.evaluate("(()=>{const S=SC.duel._dbg().S;return [S.sides.p.hp,S.sides.e.hp,S.profiles.e]})()"))
            await pg.evaluate("go('map')");await pg.wait_for_timeout(800)
        print(errs);await b.close()
asyncio.run(main())
