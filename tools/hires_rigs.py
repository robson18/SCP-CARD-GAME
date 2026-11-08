# Passa as mesas de duelo, os bonecos dos oponentes (atlas) e os baralhos pelo Real-ESRGAN em 2×.
# Os originais em 1× ficam em raw/rig_1x/ (rodar de novo não amplia duas vezes). O jogo lê o "k" do JSON do boneco
# e desenha a tela interna em 2× (veja mkRig em src/duel.js). Rodar depois de pes_rig.py / eng_rig.py / adm_rig.py.
# Uso: ESR_MODELS=<pasta dos modelos> python3 tools/hires_rigs.py
import os, sys, json, shutil
sys.path.insert(0, 'tools')
from upscale import upscale
from PIL import Image
os.makedirs('raw/rig_1x', exist_ok=True)
def src1x(f):
    keep = 'raw/rig_1x/' + f
    if not os.path.exists(keep): shutil.copy('assets/' + f, keep)
    return keep
for f in ['board6_lab.webp', 'board7_eng.webp', 'board8_adm.webp', 'deck_e.webp', 'deck_p.webp', 'deck_e7.webp', 'deck_p7.webp', 'deck_e8.webp', 'deck_p8.webp']:
    upscale(src1x(f), 'assets/' + f, 2, quality=92)
for n in ['pes', 'eng', 'adm']:
    jf = 'assets/%s_rig.json' % n; J = json.load(open(jf))
    if J.get('k', 1) == 1:
        upscale(src1x('%s_rig.webp' % n), 'assets/%s_rig.webp' % n, 2, quality=96)
        J['k'] = 2; J['rects'] = {k: [v * 2 for v in r] for k, r in J['rects'].items()}
        json.dump(J, open(jf, 'w'))
print('fim')
