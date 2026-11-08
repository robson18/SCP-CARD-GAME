# Aumenta a resolução das artes com Real-ESRGAN (ncnn, CPU), em blocos com margem.
import ncnn,numpy as np,sys,time
from PIL import Image
import os
M=os.environ.get('ESR_MODELS','/tmp/esr/x/models/')
def load(name):
    net=ncnn.Net();net.opt.use_vulkan_compute=False;net.opt.num_threads=int(os.environ.get('ESR_THREADS','4'))
    net.load_param(M+name+'.param');net.load_model(M+name+'.bin');return net
def run(net,rgb,scale,tile=200,pad=12):
    H,W=rgb.shape[:2];out=np.zeros((H*scale,W*scale,3),np.float32)
    for y in range(0,H,tile):
        for x in range(0,W,tile):
            y0,x0=max(0,y-pad),max(0,x-pad);y1,x1=min(H,y+tile+pad),min(W,x+tile+pad)
            t=np.ascontiguousarray(rgb[y0:y1,x0:x1].transpose(2,0,1).astype(np.float32)/255.)
            ex=net.create_extractor();ex.input('data',ncnn.Mat(t));_,o=ex.extract('output');o=np.array(o).transpose(1,2,0)
            oy,ox=(y-y0)*scale,(x-x0)*scale;h,w=min(tile,H-y)*scale,min(tile,W-x)*scale
            out[y*scale:y*scale+h,x*scale:x*scale+w]=o[oy:oy+h,ox:ox+w]
    return (out.clip(0,1)*255+.5).astype(np.uint8)
def upscale(src,dst,scale=2,model=None,quality=90,final=None):
    im=Image.open(src);has_a=im.mode in('RGBA','LA','P') and 'A' in im.convert('RGBA').getbands()
    rgba=np.array(im.convert('RGBA'));rgb=rgba[...,:3]
    model=model or ('realesr-animevideov3-x%d'%scale)
    t=time.time();o=run(load(model),rgb,scale)
    if final:o=np.array(Image.fromarray(o).resize(final,Image.LANCZOS))
    if has_a and (rgba[...,3]<255).any():
        a=np.array(Image.fromarray(rgba[...,3]).resize((o.shape[1],o.shape[0]),Image.LANCZOS))
        img=Image.fromarray(np.dstack([o,a]),'RGBA')
    else:img=Image.fromarray(o)
    if dst.endswith('.webp'):img.save(dst,'WEBP',quality=quality,method=6)
    else:img.save(dst)
    print(src,'->',dst,img.size,round(time.time()-t,1),'s')
if __name__=='__main__':upscale(sys.argv[1],sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 2)
