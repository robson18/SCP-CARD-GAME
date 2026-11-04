import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-card-save',JSON.stringify({scp001:{unlocked:true,usedOp:true,test:false}}))");await pg.reload();await pg.wait_for_timeout(700)
        await pg.evaluate("document.querySelector('#boot').style.display='none'")
        print('antes',await pg.evaluate("JSON.stringify(SAVE.scp001)"))
        await pg.keyboard.press('Enter');await pg.wait_for_timeout(600)
        print('nova operação',await pg.evaluate("JSON.stringify(SAVE.scp001)"))
        await b.close()
asyncio.run(main())
