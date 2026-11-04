import re,base64,sys,os,json
SRC='/mnt/user-data/attachments/88112ec5-7ccd-5166-abee-922828468ee4/e030e64a-scp_card_game.html'
s=open(SRC,encoding='utf8').read()
print('tamanho',len(s))
# 1) tirar todos os data-URIs para arquivos, deixando marcadores @@A:nome@@
pat=re.compile(r"data:(font/ttf|image/png|image/webp|image/jpeg);base64,([A-Za-z0-9+/=]+)")
names={}
cnt=[0]
def sub(m):
    mime,b=m.group(1),m.group(2)
    ext={'font/ttf':'ttf','image/png':'png','image/webp':'webp','image/jpeg':'jpg'}[mime]
    key=b[:80]
    if key in names: return names[key][1]
    cnt[0]+=1
    nm=f'asset{cnt[0]:02d}.{ext}'
    open('assets/'+nm,'wb').write(base64.b64decode(b))
    tok=f'@@A:{nm}@@'
    names[key]=(nm,tok)
    return tok
t=pat.sub(sub,s)
# 2) JSON do grafo de caminhos (const NAV={...};)
m=re.search(r"const NAV=(\{.*?\});\n",t,re.S)
open('assets/nav.json','w').write(m.group(1))
t=t.replace(m.group(0),"const NAV=@@NAV@@;\n")
open('src/merged.src.html','w',encoding='utf8').write(t)
print('fonte sem assets:',len(t),'bytes; assets:',cnt[0])
for k,(nm,tok) in names.items(): print(nm,os.path.getsize('assets/'+nm))
