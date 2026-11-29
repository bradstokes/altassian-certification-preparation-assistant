#!/usr/bin/env python3
"""Package an independent Academy plugin; fail closed on suspicious source files.

No network calls. Rejects symlinks, sensitive directories, unreviewed binary
files, real credential patterns and private Google Sheet IDs before creating ZIP.
"""
from __future__ import annotations

import argparse
import json
import re
import zipfile
from pathlib import Path

ALLOWED_SUFFIXES = {'.json', '.md', '.yaml', '.yml', '.txt', '.csv', '.py', '.js', '.ts'}
MAX_SOURCE_BYTES = 1024 * 1024
TOKEN_RULES = [
    ('GitHub token', re.compile(r'(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{20,}')),
    ('Google API credential', re.compile(r'AIza[A-Za-z0-9_-]{30,}')),
    ('AWS access key', re.compile(r'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b')),
    ('Slack token', re.compile(r'\bxox[baprs]-[A-Za-z0-9-]{16,}')),
    ('OpenAI key', re.compile(r'\bsk-(?:proj-)?[A-Za-z0-9_-]{28,}')),
    ('private key', re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----')),
    ('private Google Sheet URL', re.compile(r'docs\.google\.com/spreadsheets/d/[A-Za-z0-9_-]{20,}')),
    ('embedded personal email', re.compile(r'\b[A-Za-z0-9._%+-]+@(?!example\.(?:com|org|net)\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b')),
    ('suspicious credential assignment', re.compile(r'''(?i)\b(?:password|api[_-]?key|access[_-]?token|client[_-]?secret)\s*[:=]\s*['"][^'"\n]{12,}['"]''')),
]

def validate_slug(slug: str) -> str:
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug) or len(slug) > 64:
        raise ValueError('Use a unique lowercase kebab-case --slug (max 64 characters)')
    return slug

def collect_files(source: Path) -> dict[str, bytes]:
    source = source.resolve(strict=True)
    manifest = source / 'plugin.json'
    if not manifest.is_file():
        raise ValueError('Source plugin/plugin.json is missing')
    try:
        original = json.loads(manifest.read_text(encoding='utf-8'))
        if original.get('$schema') != 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json':
            raise ValueError('Unexpected plugin.json schema')
        if not isinstance(original.get('extensions', {}).get('com.openai', {}).get('interface', {}), dict):
            raise ValueError('Invalid display interface in plugin.json')
    except (json.JSONDecodeError, UnicodeDecodeError) as exc:
        raise ValueError('Invalid plugin.json') from exc

    safe: dict[str, bytes] = {}
    for item in sorted(source.rglob('*')):
        relative = item.relative_to(source)
        relpath = relative.as_posix()
        if item.is_symlink():
            raise ValueError('Refusing symlink inside plugin source: ' + relpath)
        if item.is_dir():
            continue
        if not item.is_file():
            raise ValueError('Refusing non-regular file: ' + relpath)
        if any(part in {'.git', '.env', 'secrets', 'credentials', 'private', '__pycache__'} for part in relative.parts):
            raise ValueError('Forbidden sensitive directory/file: ' + relpath)
        if item.suffix.lower() not in ALLOWED_SUFFIXES:
            raise ValueError('Unreviewed binary/file type in plugin: ' + relpath)
        if item.stat().st_size > MAX_SOURCE_BYTES:
            raise ValueError('File exceeds 1 MiB source limit: ' + relpath)
        try:
            text = item.read_text(encoding='utf-8')
        except UnicodeDecodeError as exc:
            raise ValueError('Refusing non-UTF-8 content: ' + relpath) from exc
        for label, pattern in TOKEN_RULES:
            if pattern.search(text):
                raise ValueError(f'{label} detected in {relpath}; remove it before packaging')
        safe[relpath] = text.encode('utf-8')
    if not any(k.startswith('skills/') and k.endswith('/SKILL.md') for k in safe):
        raise ValueError('At least one skills/<name>/SKILL.md is required')
    return safe

def build(source: Path, slug: str, display_name: str, destination: Path) -> None:
    safe = collect_files(source)
    for path in ('plugin.json', '.codex-plugin/plugin.json'):
        if path not in safe:
            continue
        obj = json.loads(safe[path].decode())
        obj['name'] = slug
        obj['author'] = {'name': 'Independent learner'}
        if path == 'plugin.json':
            obj['extensions']['com.openai']['interface']['displayName'] = display_name
            obj['extensions']['com.openai']['interface']['developerName'] = 'Independent learner'
        else:
            obj['interface']['displayName'] = display_name
            obj['interface']['developerName'] = 'Independent learner'
        safe[path] = (json.dumps(obj, indent=2, ensure_ascii=False) + '\n').encode()
    destination.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(destination, 'w', zipfile.ZIP_DEFLATED) as archive:
        for name, data in sorted(safe.items()):
            archive.writestr(name, data)
    with zipfile.ZipFile(destination) as archive:
        bad = archive.testzip()
        if bad:
            raise RuntimeError('Archive corruption at ' + bad)
        assert 'plugin.json' in archive.namelist()
    print(f'Created {destination} ({destination.stat().st_size:,} bytes)')
    print('No personal ledger, secrets or automatic storage connection is included.')

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--slug', required=True)
    parser.add_argument('--display-name', default='My Atlassian Academy')
    parser.add_argument('--output', default=None)
    args = parser.parse_args()
    try:
        slug = validate_slug(args.slug)
        root = Path(__file__).resolve().parents[1]
        destination = Path(args.output) if args.output else root / 'dist' / f'{slug}.zip'
        build(root / 'plugin', slug, args.display_name, destination)
    except (ValueError, OSError, RuntimeError) as exc:
        parser.exit(2, f'Package refused: {exc}\n')

if __name__ == '__main__':
    main()
