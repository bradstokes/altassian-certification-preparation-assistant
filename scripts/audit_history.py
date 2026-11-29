#!/usr/bin/env python3
"""Scan all REACHABLE Git refs/commits for accidental credential disclosure.

No network calls; never prints credential values. This scanner cannot see old
unreachable GitHub-hosted objects, forks, cached views or Actions logs.
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

RULES = [
    ('GitHub token', re.compile(r'(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{20,}')),
    ('Google API key', re.compile(r'AIza[A-Za-z0-9_-]{30,}')),
    ('AWS access key', re.compile(r'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b')),
    ('Slack token', re.compile(r'\bxox[baprs]-[A-Za-z0-9-]{16,}')),
    ('OpenAI key', re.compile(r'\bsk-(?:proj-)?[A-Za-z0-9_-]{28,}')),
    ('Private key block', re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----')),
    ('Private Sheet ID', re.compile(r'docs\.google\.com/spreadsheets/d/[A-Za-z0-9_-]{20,}')),
    ('Non-example email in source', re.compile(r'\b[A-Za-z0-9._%+-]+@(?!example\.(?:com|org|net)\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b')),
]

def git(*args: str, cwd: Path) -> bytes:
    return subprocess.check_output(['git', *args], cwd=cwd, stderr=subprocess.PIPE)

def scan(root: Path, max_blob: int) -> tuple[list[str], int]:
    try:
        entries = git('rev-list', '--objects', '--all', cwd=root).decode().splitlines()
    except (subprocess.CalledProcessError, UnicodeDecodeError) as exc:
        raise RuntimeError('Not a Git repository or Git is unavailable') from exc
    problems: list[str] = []
    visited = set()
    for item in entries:
        sha = item.split(' ', 1)[0]
        if sha in visited:
            continue
        visited.add(sha)
        try:
            if git('cat-file', '-t', sha, cwd=root).strip() != b'blob':
                continue
            size = int(git('cat-file', '-s', sha, cwd=root).strip())
            if size > max_blob:
                problems.append(f'UNSCANNED OVERSIZE BLOB: {sha[:12]} ({size} bytes)')
                continue
            data = git('cat-file', 'blob', sha, cwd=root).decode('utf-8', errors='replace')
        except subprocess.CalledProcessError:
            problems.append(f'UNREADABLE Git blob: {sha[:12]}')
            continue
        for name, pattern in RULES:
            if pattern.search(data):
                problems.append(f'{name} in blob {sha[:12]}')
    return problems, len(visited)

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', default='.')
    parser.add_argument('--max-blob', type=int, default=1_048_576)
    args = parser.parse_args()
    try:
        problems, objects = scan(Path(args.repo), args.max_blob)
    except RuntimeError as exc:
        parser.exit(2, str(exc) + '\n')
    if problems:
        for issue in sorted(set(problems)):
            print('SECURITY CHECK FAILED:', issue)
        print('Secret values are deliberately not shown.')
        sys.exit(1)
    print(f'History scan passed: {objects} reachable Git objects checked (no known credentials found).')
    print('Unreachable GitHub objects, caches, forks and workflow logs are not covered.')

if __name__ == '__main__':
    main()
