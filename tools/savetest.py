import asyncio,json
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1672,'height':941},accept_downloads=True);pg=await ctx.new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        ev=pg.evaluate;R={}
        await pg.goto('file:///home/claude/game/scp_card_game.html')
        # save antigo (antes desta versão) deve virar o Espaço 1
        await ev("localStorage.clear();localStorage.setItem('scp-card-save',JSON.stringify({tutDone:true,vol:30,progress:{done:[1]},coll:{owned:{'127':5,'049':2},deck:[],packs:4}}))");await pg.reload();await pg.wait_for_timeout(1200)
        await ev("document.querySelector('#boot').style.display='none'")
        R['migrou']=await ev("[SaveSys.active(),!!localStorage.getItem('scp-card-slot-1')]")
        await ev("document.querySelectorAll('#menu .btn')[0].click()");await pg.wait_for_timeout(600);await pg.screenshot(path=S+'save1.png')
        R['tela']=await ev("[UI.cur,document.querySelectorAll('#win .sv').length,document.querySelectorAll('#win .sv.empty').length]")
        # novo jogo no espaço 2
        await ev("document.querySelector('#win [data-a=new][data-i=\"2\"]').click()");await pg.wait_for_timeout(1500)
        R['novo']=await ev("[scene,SaveSys.active(),SAVE.vol,!!SAVE.coll,SAVE.tutDone||false]")
        await ev("SC.intro._dbg&&0");await pg.keyboard.press('Escape');await pg.wait_for_timeout(3500)
        for _ in range(10):
            if await ev("scene")=='adm':break
            await ev("go('adm')");await pg.wait_for_timeout(700)
        await pg.wait_for_timeout(2500);await ev("Inv&&0")
        await ev("COLL();SAVE.coll.packs=7;persist()");await pg.wait_for_timeout(300)
        R['indicador']=await ev("document.querySelector('#saveInd').classList.contains('on')")
        await pg.reload();await pg.wait_for_timeout(1200);await ev("document.querySelector('#boot').style.display='none'")
        await ev("document.querySelectorAll('#menu .btn')[0].click()");await pg.wait_for_timeout(600);await pg.screenshot(path=S+'save2.png')
        R['textos']=await ev("[...document.querySelectorAll('#win .sv .sd b')].map(x=>x.textContent)")
        # continuar o espaço 2: deve voltar para a Administração
        await ev("document.querySelector('#win [data-a=go][data-i=\"2\"]').click()");await pg.wait_for_timeout(500);await pg.keyboard.press('Enter');await pg.wait_for_timeout(2500)
        R['continuou']=await ev("[scene,SaveSys.active(),SAVE.coll.packs]")
        # trocar para o espaço 1: coleção do 1, volume mantido
        await ev("go('menu')");await pg.wait_for_timeout(900);await ev("SAVE.vol=55;persist();document.querySelectorAll('#menu .btn')[0].click()");await pg.wait_for_timeout(500)
        await ev("document.querySelector('#win [data-a=go][data-i=\"1\"]').click()");await pg.wait_for_timeout(500);await pg.keyboard.press('Enter');await pg.wait_for_timeout(2500)
        R['espaco1']=await ev("[scene,SaveSys.active(),SAVE.coll.packs,SAVE.vol,SAVE.progress.done]")
        # salvar agora na pausa
        for _ in range(10):
            if await ev("scene")=='map':break
            await ev("go('map')");await pg.wait_for_timeout(700)
        await pg.wait_for_timeout(500);await ev("document.querySelector('.hit[data-k=p]').click()");await pg.wait_for_timeout(300)
        await ev("document.querySelector('#svn').click()");await pg.wait_for_timeout(300);R['salvarAgora']=await ev("document.querySelector('#saveInd b').textContent")
        # exportar e importar no espaço 3
        await ev("go('menu')");await pg.wait_for_timeout(900);await ev("document.querySelectorAll('#menu .btn')[0].click()");await pg.wait_for_timeout(500)
        async with pg.expect_download() as d:await ev("document.querySelector('#win [data-a=exp][data-i=\"1\"]').click()")
        dl=await d.value;path='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/save_export.json';await dl.save_as(path)
        R['export']=json.load(open(path))['save']['coll']['packs']
        async with pg.expect_file_chooser() as fc:await ev("document.querySelector('#win [data-a=imp][data-i=\"3\"]').click()")
        f=await fc.value;await f.set_files(path);await pg.wait_for_timeout(600)
        R['import']=await ev("JSON.parse(localStorage.getItem('scp-card-slot-3')).coll.packs")
        # apagar exige confirmação
        await ev("document.querySelector('#win [data-a=del][data-i=\"3\"]').click()");a1=await ev("!!localStorage.getItem('scp-card-slot-3')")
        await ev("document.querySelector('#win [data-a=del][data-i=\"3\"]').click()");a2=await ev("!!localStorage.getItem('scp-card-slot-3')")
        R['apagar']=[a1,a2];await pg.screenshot(path=S+'save3.png')
        print(json.dumps(R,ensure_ascii=False));print('errs',errs);await b.close()
asyncio.run(main())
