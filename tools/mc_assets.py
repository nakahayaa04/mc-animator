#!/usr/bin/env python3
"""Extract engine-ready textures + sounds from a Minecraft client jar and asset objects.
usage: mc_assets.py <client.jar> <assets-dir with 30.json + objects/> <out-dir>   -> out/tex, out/audio/mc"""
import sys, os, json, zipfile, shutil, io
from PIL import Image
jar, adir, out = sys.argv[1:4]
tex = os.path.join(out, 'tex'); snd = os.path.join(out, 'audio', 'mc')
os.makedirs(os.path.join(tex, 'villager'), exist_ok=True); os.makedirs(snd, exist_ok=True)
z = zipfile.ZipFile(jar); T = 'assets/minecraft/textures/'
def put(src, dst):
    with z.open(T + src) as f, open(os.path.join(tex, dst), 'wb') as o: o.write(f.read())
names = [n[len(T):] for n in z.namelist() if n.startswith(T) and n.endswith('.png')]
# flat block/ and item/ (block wins on a name clash)
for n in sorted(names, key=lambda n: not n.startswith('block/')):
    d, b = n.split('/', 1)[0], os.path.basename(n)
    if d in ('block', 'item') and '/' not in n.split('/', 1)[1] and not os.path.exists(os.path.join(tex, b)): put(n, b)
alias = {'chicken.png': 'entity/chicken/chicken_temperate.png', 'cod.png': 'entity/fish/cod.png', 'iron_golem.png': 'entity/iron_golem/iron_golem.png',
         'wandering_trader.png': 'entity/wandering_trader/wandering_trader.png', 'parrot.png': 'entity/parrot/parrot_red_blue.png', 'string_item.png': 'item/string.png',
         'villager/villager.png': 'entity/villager/villager.png', 'villager/type_plains.png': 'entity/villager/type/plains.png'}
for p in [n for n in names if n.startswith('entity/villager/profession/')]: alias['villager/profession_' + os.path.basename(p)] = p
for k, v in alias.items():
    if v in names: put(v, k)
    else: print('missing alias source', v)
# particle atlas: generic_0..7 side by side
fr = [Image.open(io.BytesIO(z.read(T + f'particle/generic_{i}.png'))).convert('RGBA') for i in range(8)]
at = Image.new('RGBA', (8 * fr[0].width, fr[0].height)); [at.paste(f, (i * f.width, 0)) for i, f in enumerate(fr)]; at.save(os.path.join(tex, 'poof_atlas.png'))
# sounds: minecraft/sounds/a/b.ogg -> a_b.ogg
ob = json.load(open(os.path.join(adir, '30.json')))['objects']; n = 0
for k, v in ob.items():
    if k.startswith('minecraft/sounds/') and k.endswith('.ogg'):
        shutil.copyfile(os.path.join(adir, 'objects', v['hash'][:2], v['hash']), os.path.join(snd, k[17:].replace('/', '_'))); n += 1
shutil.copyfile(os.path.join(adir, '26.1.json'), os.path.join(out, 'version.json'))
print(len(os.listdir(tex)), 'textures,', n, 'sounds ->', out)
