#!/usr/bin/env python3
"""Dependency-free source, ledger-schema and privacy validation."""
import json, re, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
errors=[]
plugin=root/'plugin'
try:
  manifest=json.loads((plugin/'plugin.json').read_text())
  assert manifest.get('$schema')=='https://agent-plugins.org/schemas/1.0.0/plugin.schema.json'
  assert manifest.get('name')
except Exception as exc: errors.append('Bad plugin manifest: '+str(exc))
try:
  ledger=json.loads((root/'templates/ledger/ledger-schema.json').read_text())
  assert len(ledger['tabs'])==10
  for name,columns in ledger['tabs'].items():
    assert columns and len(columns)==len(set(columns))
    assert (root/'templates/ledger/csv'/(name.lower().replace(' & ','-').replace(' ','-')+'.csv')).exists()
  assert (root/'templates/ledger/Code.gs').exists()
except Exception as exc: errors.append('Bad ledger template: '+str(exc))
for file in (plugin/'skills').glob('*/SKILL.md'):
  txt=file.read_text()
  if not txt.startswith('---\nname:'): errors.append('Bad skill frontmatter: '+str(file.relative_to(root)))
patterns=[
 ('GitHub token',r'(?:ghp_|github_pat_)[A-Za-z0-9_]{20,}'),
 ('Private key',r'-----BEGIN [A-Z ]*PRIVATE KEY-----'),
 ('Google Sheets ID',r'docs\.google\.com/spreadsheets/d/[A-Za-z0-9_-]{24,}'),
 ('Account email',r'[A-Za-z0-9._%+-]+@(?!example\.com|example\.org)[A-Za-z0-9.-]+\.[A-Za-z]{2,}'),
]
for file in root.rglob('*'):
  if not file.is_file() or '.git' in file.parts or file.suffix.lower() not in {'.md','.json','.py','.yml','.yaml','.gs','.csv','.txt','.example'}:continue
  text=file.read_text(errors='replace')
  for label,pattern in patterns:
    if re.search(pattern,text): errors.append(f'{label}: {file.relative_to(root)}')
if errors:
  print('\n'.join(errors));sys.exit(1)
print('Validation passed:',len(list((plugin/'skills').glob('*/SKILL.md'))),'skills;',len(ledger['tabs']),'ledger tables.')
