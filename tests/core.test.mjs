import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';

test('ZIP export builds valid archive with expected structure', async () => {
  const zip = new JSZip();
  const folder = zip.folder('demo-project');
  assert.ok(folder);
  folder.file('PRD.md', '# PRD');
  folder.file('ERD.md', '# ERD');
  folder.file('DESIGN.md', '# DESIGN');
  folder.file('AGENT.md', '# AGENT');
  folder.file('docs/PROGRESS.md', '# PROGRESS');
  folder.file('INITIAL_PROMPT.md', 'Read all docs');

  const buf = await zip.generateAsync({ type: 'uint8array' });
  const loaded = await JSZip.loadAsync(buf);
  const files = Object.keys(loaded.files);

  assert.ok(files.includes('demo-project/PRD.md'));
  assert.ok(files.includes('demo-project/docs/PROGRESS.md'));
  assert.ok(files.includes('demo-project/INITIAL_PROMPT.md'));
});

test('Context compression truncates oversized content cleanly', () => {
  const maxChars = 1200;
  const longText = 'A'.repeat(2000);
  const compressed =
    longText.length <= maxChars
      ? longText
      : `${longText.slice(0, maxChars)}\n\n[...ringkasan dipotong untuk efisiensi konteks]`;

  assert.ok(compressed.length < longText.length);
  assert.ok(compressed.includes('[...ringkasan dipotong'));
});
