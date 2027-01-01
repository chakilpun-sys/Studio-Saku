#!/usr/bin/env python3
"""Bundle the offline mobile studio from pinned local source files."""
from __future__ import annotations
import argparse, json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def inline(path:Path)->str:
    return path.read_text(encoding='utf-8').replace('</script','<\\/script')
def main()->None:
    ap=argparse.ArgumentParser();ap.add_argument('--scene',default='fixtures/contract-example.json');ap.add_argument('--out',default='dist/scene-studio.html');ap.add_argument('--lip',default=None);a=ap.parse_args()
    scene=json.loads((ROOT/a.scene).read_text(encoding='utf-8'))
    source=(ROOT/'src/mobile-studio.template.html').read_text(encoding='utf-8')
    payload=json.dumps(scene,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    lip=json.dumps(json.loads(Path(a.lip).read_text(encoding='utf-8')),separators=(',',':')).replace('</','<\\/') if a.lip else 'null'
    values={'__CSS__':inline(ROOT/'src/styles/mobile-studio.css'),'__THREE__':inline(ROOT/'vendor/three.min.js'),'__STYLE__':inline(ROOT/'src/styles/romance-toon-v1.js'),'__DIRECTOR__':inline(ROOT/'src/machine/director.js'),'__ENGINE__':inline(ROOT/'src/machine/scene-engine.js'),'__SCENE__':payload,'__LIPSYNC__':lip}
    for key,value in values.items():source=source.replace(key,value)
    out=ROOT/a.out;out.parent.mkdir(parents=True,exist_ok=True);out.write_text(source,encoding='utf-8')
    if any(token in source for token in ['__CSS__','__STYLE__','__DIRECTOR__','__ENGINE__','__SCENE__','__LIPSYNC__','<script>__THREE__</script>']):raise SystemExit('bundle masih mengandung token template')
    try: display=str(out.relative_to(ROOT))
    except ValueError: display=str(out)
    print(json.dumps({'ok':True,'output':display,'bytes':out.stat().st_size,'scene_id':scene['scene_id'],'contract':'script-v0 0.1','offline':True},ensure_ascii=False))
if __name__=='__main__':main()
