#!/usr/bin/env python3
"""Disposable real-codec regressions. No repository content or network writes."""
import base64,hashlib,io,json,subprocess,tempfile
from pathlib import Path
from PIL import Image,ImageDraw
import pillow_heif
pillow_heif.register_heif_opener()
ROOT=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix='tg-profile-codecs-') as tmp:
    tmp=Path(tmp);im=Image.new('RGB',(96,120),'#175f49');ImageDraw.Draw(im).rectangle((24,24,72,96),fill='#b4e9cb')
    pairs=[('jpg','JPEG'),('jpeg','JPEG'),('png','PNG'),('webp','WEBP'),('gif','GIF'),('avif','AVIF'),('heic','HEIF'),('heif','HEIF'),('tiff','TIFF'),('bmp','BMP'),('ico','ICO')]
    for ext,fmt in pairs:im.save(tmp/('input.'+ext),fmt)
    subprocess.run(['ffmpeg','-v','error','-y','-loop','1','-i',str(tmp/'input.jpg'),'-t','0.1','-c:v','mpeg2video','-pix_fmt','yuv420p','-f','mpeg',str(tmp/'input.mpeg')],check=True,timeout=30)
    for ext in [p[0] for p in pairs]+['mpeg']:
        source=tmp/('input.'+ext);output=tmp/('output-'+ext+'.jpg')
        encoded=base64.b64encode(source.read_bytes()).decode()
        # Run the exact Worker intake against real format bytes, without a server.
        js="import {originalProfileUpload} from './cloudflare-admin/src/profile-upload.mjs';let s='';for await(const c of process.stdin)s+=c;console.log(originalProfileUpload({kind:'original',data:s}).extension)"
        intake=subprocess.run(['node','--input-type=module','-e',js],cwd=ROOT,input=encoded,text=True,capture_output=True,check=True)
        assert intake.stdout.strip()
        subprocess.run(['python3',str(ROOT/'automation/convert-profile.py'),str(source),str(output)],check=True,capture_output=True,timeout=65)
        check=Image.open(output);assert check.format=='JPEG' and check.width<=1800 and check.height<=1800;check.verify();assert output.stat().st_size<=245760
        print('PASS:',ext,'→ JPEG; magic-byte intake and actual decoder')
    bad=tmp/'invalid.heic';bad.write_bytes(b'not a valid image');output=tmp/'bad-output.jpg'
    assert subprocess.run(['python3',str(ROOT/'automation/convert-profile.py'),str(bad),str(output)],capture_output=True).returncode!=0
    assert not output.exists()
print('PASS: 12 real-codec conversions, invalid-file rejection; no source files modified. SVG is covered by the browser rasterizer test.')
