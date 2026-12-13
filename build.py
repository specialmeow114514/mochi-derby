# -*- coding: utf-8 -*-
"""赛麻薯 · 打包：把 src/ 里的引擎、画面、游戏逻辑 + 缩小后的素材合并成单文件 赛麻薯.html（不联网，双击就能开）。
用法：python build.py [v1|v2|v3|v4|v5]
素材自动识别（没有的就退回默认）：
  素材/地面版/NN_名字_{地面,跑步,趴,倒下,回头,飘起来}.png
  素材/地面版/NN_名字_抱起.png               入场用的「被手拎起来」
  素材/地面版/跑步/NN_名字_跑步2|3|4.png      额外的跑步差分（见 素材/差分需求清单.md）
  素材/地面版/技能/*.png                     技能差分（同名的主文件夹文件优先）
"""
import base64, glob, io, json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
ASSET = os.path.join(ROOT, '素材', '地面版')
VER = sys.argv[1] if len(sys.argv) > 1 else 'v1'
V2 = VER in ('v2', 'v3', 'v4')
OUT = os.path.join(ROOT, {'v1': '赛麻薯.html', 'v2': '赛麻薯_v2.html', 'v3': '赛麻薯_v3.html', 'v4': '赛麻薯_v4.html', 'v5': '赛麻薯_v5.html'}[VER])
NAMES = ['Opus', 'DS', 'Fable', 'GLM', 'Neon', 'Sol', 'Sonnet', 'Carbon', 'Hydrogen']


def enc(im, size, q):
    im = im.convert('RGBA').resize(size, Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=q, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode('ascii')


def sprite(path):          # 地面版精灵：统一缩成 800 宽（渲染端按 1600 宽的坐标系缩放）
    im = Image.open(path)
    w, h = im.size
    return enc(im, (800, round(800 * h / w)), 86)


def main():
    sprites, skipped = {}, []
    # 1) 主文件夹
    for p in sorted(glob.glob(os.path.join(ASSET, '*.png'))):
        stem = os.path.splitext(os.path.basename(p))[0]
        if stem.startswith('00_'):
            continue
        if stem.endswith('_抱起'):
            im = Image.open(p)
            sprites[stem] = enc(im, (540, 720), 88)
            idx = int(stem[:2]) - 1
            sprites['av_%d' % idx] = enc(im.convert('RGBA').crop((170, 30, 770, 630)), (128, 128), 90)   # 排名栏用的头像
        else:
            sprites[stem] = sprite(p)
    # 2) 额外差分（跑步 / 技能），已有同名的不覆盖
    for sub in ('跑步', '技能'):
        for p in sorted(glob.glob(os.path.join(ASSET, sub, '*.png'))):
            stem = os.path.splitext(os.path.basename(p))[0]
            if stem in sprites:
                skipped.append(stem + '（主文件夹已有，跳过）')
                continue
            sprites[stem] = sprite(p)
    for p in sorted(glob.glob(os.path.join(ROOT, '素材', '道具', '*.png'))):   # 道具：度假车 / 霓虹剑等，保持原比例
        stem = os.path.splitext(os.path.basename(p))[0]
        im = Image.open(p); w, h = im.size; sc = min(1, 800 / w)
        sprites[stem] = enc(im, (round(w * sc), round(h * sc)), 88)
    missing = []
    for i, n in enumerate(NAMES):
        for suf in ('地面', '跑步', '抱起'):
            k = '%02d_%s_%s' % (i + 1, n, suf)
            if k not in sprites:
                missing.append(k)
    if missing:
        print('⚠ 缺少素材：', missing)

    pack(sprites, skipped)


def pack(sprites, skipped):
    read = lambda name: open(os.path.join(SRC, name), encoding='utf8').read()
    html = read('template.html')
    html = html.replace('/*__ENGINE__*/', read('engine.js'))
    html = html.replace('/*__ASSETS__*/', 'window.ASSETS=' + json.dumps({'sprites': sprites}, ensure_ascii=False) + ';')
    if VER == 'v5':
        html = html.replace('🍡 赛麻薯', '赛麻薯 v5 · 暮光杯').replace('</style>', read('style5.css') + '</style>')
        parts = ['draw5.js', 'game.js', 'stadium5.js', 'runners5.js', 'broadcast5.js', 'shows5.js', 'music5.js', 'audio5.js']
        html = html.replace('/*__APP__*/', '\n'.join(map(read, parts)))
    else:
        html = html.replace('/*__APP__*/', read('draw.js') + '\n' + read('game.js') + ('\n' + read('draw2.js') if V2 else '') + ('\n' + read('draw3.js') if VER in ('v3', 'v4') else '') + ('\n' + read('draw4.js') if VER == 'v4' else ''))
    with open(OUT, 'w', encoding='utf8') as f:
        f.write(html)
    print('已生成', OUT, '%.1f MB' % (os.path.getsize(OUT) / 1048576), '；素材', len(sprites), '张')
    extra = [k for k in sprites if k.count('_') >= 2 and not k.endswith(('_地面', '_跑步', '_抱起')) and not k.startswith('av_')]
    print('额外/技能素材：', ', '.join(extra))
    for s in skipped:
        print('  ·', s)


if __name__ == '__main__':
    if VER == 'v5' and '--reuse-sprites' in sys.argv[2:]:
        # 仅改 v5 转播脚本/CSS 时可跳过较慢的 WebP 编码。默认始终从 PNG 全量重建。
        with open(OUT, encoding='utf8') as f:
            data = f.read().split('window.ASSETS=', 1)[1]
        previous, _ = json.JSONDecoder().raw_decode(data)
        pack(previous['sprites'], [])
    else:
        main()
