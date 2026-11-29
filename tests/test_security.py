#!/usr/bin/env python3
"""Negative security regression tests in disposable Git repositories only."""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[1] / 'scripts'

class SecurityRegressions(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root / 'scripts').mkdir()
        (self.root / 'plugin/skills/demo').mkdir(parents=True)
        for name in ('package_plugin.py', 'audit_history.py'):
            (self.root / 'scripts' / name).write_bytes((SOURCE / name).read_bytes())
        manifest = {
            '$schema': 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
            'name': 'demo', 'version': '1.0.0',
            'extensions': {'com.openai': {'interface': {'displayName': 'Demo'}}},
        }
        (self.root / 'plugin/plugin.json').write_text(json.dumps(manifest))
        (self.root / 'plugin/skills/demo/SKILL.md').write_text(
            '---\nname: demo\ndescription: Basic demo.\n---\n\nHello!\n'
        )

    def run_command(self, *args):
        return subprocess.run(args, cwd=self.root, text=True, capture_output=True)

    def test_packages_only_valid_plugin(self):
        proc = self.run_command(sys.executable, 'scripts/package_plugin.py', '--slug', 'my-academy')
        self.assertEqual(proc.returncode, 0, proc.stderr)
        with zipfile.ZipFile(self.root / 'dist/my-academy.zip') as archive:
            self.assertEqual(sorted(archive.namelist()), ['plugin.json', 'skills/demo/SKILL.md'])
            self.assertEqual(json.loads(archive.read('plugin.json'))['name'], 'my-academy')

    def test_rejects_symlink(self):
        (self.root / 'plugin/skills/demo/unexpected.txt').symlink_to(
            self.root / 'scripts/package_plugin.py'
        )
        proc = self.run_command(sys.executable, 'scripts/package_plugin.py', '--slug', 'my-academy')
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn('symlink', proc.stderr)

    def test_rejects_token(self):
        (self.root / 'plugin/skills/demo/unexpected.txt').write_text('ghp_' + 'q'*32)
        proc = self.run_command(sys.executable, 'scripts/package_plugin.py', '--slug', 'my-academy')
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn('GitHub token', proc.stderr)

    def test_rejects_private_sheet(self):
        (self.root / 'plugin/skills/demo/unexpected.txt').write_text(
            'https://docs.google.com/spreadsheets/d/' + 'a'*42
        )
        proc = self.run_command(sys.executable, 'scripts/package_plugin.py', '--slug', 'my-academy')
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn('Google Sheet', proc.stderr)

    def test_detects_secret_in_deleted_commit(self):
        (self.root / '.gitignore').write_text('dist/\n')
        for args in (('init','-q'),('config','user.name','Fixture'),
                     ('config','user.email','fixture@example.com'),('add','.'),
                     ('commit','-qm','safe fixture')):
            p = self.run_command('git', *args)
            self.assertEqual(p.returncode, 0, p.stderr)
        clean = self.run_command(sys.executable, 'scripts/audit_history.py')
        self.assertEqual(clean.returncode, 0, clean.stdout+clean.stderr)
        leaked = self.root / 'old-file.txt'
        leaked.write_text('github_pat_' + 'z'*32)
        for args in (('add','old-file.txt'),('commit','-qm','test leaked blob')):
            p = self.run_command('git', *args)
            self.assertEqual(p.returncode, 0, p.stderr)
        leaked.unlink()
        for args in (('add','-u'),('commit','-qm','delete leaked blob')):
            p = self.run_command('git', *args)
            self.assertEqual(p.returncode, 0, p.stderr)
        detected = self.run_command(sys.executable, 'scripts/audit_history.py')
        self.assertNotEqual(detected.returncode, 0)
        self.assertIn('GitHub token', detected.stdout)
        self.assertNotIn('github_pat_' + 'z'*32, detected.stdout)

if __name__ == '__main__':
    unittest.main()
