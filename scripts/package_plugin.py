#!/usr/bin/env python3
"""Build a self-contained, learner-neutral private-plugin ZIP from plugin/."""
import argparse, json, re, zipfile
from pathlib import Path

def main():
    parser=argparse.ArgumentParser(description='Package an independent Academy plugin')
    parser.add_argument('--slug',required=True,help='kebab-case plugin name for your independent copy')
    parser.add_argument('--display-name',default='My Atlassian Academy')
    parser.add_argument('--output',default=None)
    args=parser.parse_args()
    if not re.fullmatch(r'[a-z0-9](?:[a-z0-9.-]{0,62}[a-z0-9])?',args.slug) or '--' in args.slug:
        parser.error('--slug must be a unique lower-case plugin identifier of <=64 characters')
    root=Path(__file__).resolve().parents[1]
    src=root/'plugin'
    dest=Path(args.output or root/'dist'/f'{args.slug}.zip')
    dest.parent.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as archive:
        for item in sorted(src.rglob('*')):
            if not item.is_file(): continue
            rel=item.relative_to(src).as_posix()
            if any(part in ('secrets','private','credentials','__pycache__') for part in item.parts): continue
            if item.suffix.lower() in ('.xlsx','.docx','.pem','.key','.p12','.pfx'): continue
            payload=item.read_bytes()
            if rel in ('plugin.json','.codex-plugin/plugin.json'):
                obj=json.loads(payload)
                obj['name']=args.slug
                obj['author']={'name':'Independent learner'}
                if rel=='plugin.json':
                    obj['extensions']['com.openai']['interface']['displayName']=args.display_name
                else:
                    obj['interface']['displayName']=args.display_name
                payload=(json.dumps(obj,indent=2)+'\n').encode()
            archive.writestr(rel,payload)
    print(f'Created {dest} ({dest.stat().st_size} bytes)')
    print('Important: this ZIP has NO personal ledger, Google connection or guaranteed storage.')

if __name__=='__main__': main()
