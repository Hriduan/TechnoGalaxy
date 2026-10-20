#!/usr/bin/env python3
"""Normalize an owner-uploaded profile image to a bounded static JPEG. No network."""
import io,json,subprocess,sys,warnings
from pathlib import Path
from PIL import Image,ImageOps
import pillow_heif
pillow_heif.register_heif_opener()
Image.MAX_IMAGE_PIXELS=40_000_000
warnings.simplefilter('error',Image.DecompressionBombWarning)
source=Path(sys.argv[1]);target=Path(sys.argv[2])
if source.stat().st_size>12*1024*1024:raise ValueError('Profile input exceeds 12 MB')
if source.suffix.lower() in ['.mpeg','.mpg']:
    probe=subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','json',str(source)],check=True,capture_output=True,timeout=20)
    streams=json.loads(probe.stdout).get('streams',[])
    if not streams:raise ValueError('MPEG contains no video frame')
    w,h=streams[0].get('width',0),streams[0].get('height',0)
    if not (w>0 and h>0 and w*h<=40_000_000):raise ValueError('Profile frame exceeds 40 megapixels')
    frame=subprocess.run(['ffmpeg','-v','error','-nostdin','-threads','1','-protocol_whitelist','file,pipe','-i',str(source),'-frames:v','1','-vf','scale=1800:1800:force_original_aspect_ratio=decrease','-f','image2pipe','-c:v','png','pipe:1'],check=True,capture_output=True,timeout=30)
    im=Image.open(io.BytesIO(frame.stdout))
else:im=Image.open(source)
if im.width*im.height>40_000_000:raise ValueError('Profile image exceeds 40 megapixels')
im.seek(0);im=ImageOps.exif_transpose(im)
im.thumbnail((1800,1800),Image.Resampling.LANCZOS)
rgba=im.convert('RGBA');rgb=Image.new('RGB',rgba.size,'white');rgb.paste(rgba,mask=rgba.getchannel('A'))
for quality in [88,82,76,68,60,52]:
    buf=io.BytesIO();rgb.save(buf,'JPEG',quality=quality,optimize=True)
    if len(buf.getvalue())<=245760:break
else:
    while len(buf.getvalue())>245760:
        rgb.thumbnail((max(1,int(rgb.width*.8)),max(1,int(rgb.height*.8))),Image.Resampling.LANCZOS)
        buf=io.BytesIO();rgb.save(buf,'JPEG',quality=75,optimize=True)
target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(buf.getvalue())
print(json.dumps({'width':rgb.width,'height':rgb.height,'bytes':len(buf.getvalue())}))
