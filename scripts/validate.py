#!/usr/bin/env python3
"""Dependency-free public-source, ledger and packaged-plugin security checks.

This validator cannot guarantee that unreachable GitHub-hosted objects or caches
are purged. See docs/SECURITY_AUDIT.md for the separately required response.
"""
from __future__ import annotations

import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLUGIN = ROOT / 'plugin'
ERRORS: list[str] = []
SECRETS = [
    ('GitHub token', re.compile(r'(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{20,}')),
    ('Google API credential', re.compile(r'AIza[A-Za-z0-9_-]{30,}')),
    ('AWS access key', re.compile(r'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b')),
    ('Slack token', re.compile(r'\bxox[baprs]-[A-Za-z0-9-]{16,}')),
    ('OpenAI key', re.compile(r'\bsk-(?:proj-)?[A-Za-z0-9_-]{28,}')),
    ('Private key', re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----')),
    ('Private Google Sheet link', re.compile(r'docs\.google\.com/spreadsheets/d/[A-Za-z0-9_-]{20,}')),
    ('Personal email', re.compile(r'\b[A-Za-z0-9._%+-]+@(?!example\.(?:com|org|net)\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b')),
]

def check_manifest() -> None:
    try:
        obj=json.loads((PLUGIN / 'plugin.json').read_text(encoding='utf-8'))
        assert obj.get('$schema') == 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json'
        assert re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', obj.get('name', ''))
        assert obj.get('author', {}).get('name') == 'Atlassian Academy Contributors'
        ui=obj['extensions']['com.openai']['interface']
        assert ui.get('developerName') == 'Atlassian Academy Contributors'
        assert ui.get('displayName')
        other=json.loads((PLUGIN / '.codex-plugin/plugin.json').read_text(encoding='utf-8'))
        assert other['name']==obj['name'] and other['version']==obj['version']
        assert other['interface']['developerName'] == ui['developerName']
    except (OSError, ValueError, KeyError, AssertionError) as exc:
        ERRORS.append(f'Manifests inconsistent or not learner-neutral: {exc}')

def check_ledger() -> None:
    try:
        data=json.loads((ROOT/'templates/ledger/ledger-schema.json').read_text())
        assert len(data['tabs']) == 10
        for tab, headers in data['tabs'].items():
            assert headers and len(headers) == len(set(headers))
            file=ROOT/'templates/ledger/csv'/(tab.lower().replace(' & ', '-').replace(' ', '-')+'.csv')
            with file.open(newline='', encoding='utf-8') as fh:
                assert next(csv.reader(fh)) == headers
        gs=(ROOT/'templates/ledger/Code.gs').read_text()
        assert 'SpreadsheetApp.create(' in gs
        assert 'createAcademyLedger()' in gs
        for danger in ('UrlFetchApp', '.setSharing(', '.addEditor(', '.addEditors(', 'MailApp', 'GmailApp'):
            assert danger not in gs, 'Unexpected external/sharing operation: '+danger
    except (OSError, ValueError, AssertionError, StopIteration, IndexError) as exc:
        ERRORS.append(f'Ledger template mismatch or unsafe generator: {exc}')

def check_skills() -> int:
    skills=list((PLUGIN/'skills').glob('*/SKILL.md'))
    if not skills: ERRORS.append('No plugin skills found')
    seen=set()
    for p in skills:
        try:
            text=p.read_text(encoding='utf-8')
            match=re.match(r'^---\nname:\s*([^\n]+)\ndescription:\s*(.+?)\n---\n', text)
            if not match: raise ValueError('Missing name/description frontmatter')
            name=match.group(1).strip()
            if name in seen: raise ValueError('Duplicate skill name: '+name)
            seen.add(name)
        except (OSError, UnicodeDecodeError, ValueError) as exc:
            ERRORS.append(f'{p.relative_to(ROOT)}: {exc}')
    return len(skills)

def scan_files() -> None:
    for p in ROOT.rglob('*'):
        if p.is_symlink():
            ERRORS.append('Symlink in public source: '+str(p.relative_to(ROOT)))
            continue
        if not p.is_file() or '.git' in p.parts or '__pycache__' in p.parts or p.suffix == '.pyc':
            continue
        if p.stat().st_size > 1_048_576:
            ERRORS.append('Oversized file requires manual review: '+str(p.relative_to(ROOT)))
            continue
        try:
            content=p.read_text(encoding='utf-8')
        except UnicodeDecodeError:
            ERRORS.append('Non-text asset requires review: '+str(p.relative_to(ROOT)))
            continue
        for name, expression in SECRETS:
            if expression.search(content):
                ERRORS.append(f'{name} in {p.relative_to(ROOT)}; value suppressed')
        if PLUGIN in p.parents:
            for historical in ('24/45','140/144','25/25'):
                if historical in content:
                    ERRORS.append('Author-specific achievement seed in '+str(p.relative_to(ROOT)))

def check_workflow() -> None:
    p=ROOT/'.github/workflows/validate.yml'
    try:
        text=p.read_text()
        if 'permissions:\n  contents: read' not in text: ERRORS.append('Workflow must use read-only GITHUB_TOKEN')
        if 'persist-credentials: false' not in text: ERRORS.append('Checkout must not persist credentials')
        if 'fetch-depth: 0' not in text: ERRORS.append('History audit requires fetch-depth: 0')
        if 'pull_request_target:' in text: ERRORS.append('Do not run untrusted PR code with pull_request_target')
        for line in text.splitlines():
            if 'uses:' in line and not re.search(r'uses:\s*[^@\s]+@[0-9a-f]{40}\b', line):
                ERRORS.append('Action is not pinned to full SHA; check workflow file')
    except OSError:
        ERRORS.append('No GitHub Actions workflow found')

def main() -> None:
    check_manifest()
    check_ledger()
    count=check_skills()
    scan_files()
    check_workflow()
    if ERRORS:
        for error in ERRORS:
            print('Validation failed:', error)
        sys.exit(1)
    print(f'Validation passed: {count} skills, 10 ledger tables, source privacy checks.')

if __name__ == '__main__':
    main()
