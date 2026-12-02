import fs from 'node:fs';
import path from 'node:path';

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parseLockedPaths(indexContent) {
  const lines = indexContent.split(/\r?\n/);
  let lockedColIdx = 2;
  let inTable = false;
  const locked = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line.startsWith('|')) {
      if (inTable) break;
      continue;
    }

    const cells = line
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());

    if (!inTable) {
      inTable = true;
      const idx = cells.findIndex((c) => /locked\s*paths?/i.test(c));
      if (idx !== -1) lockedColIdx = idx;
      continue;
    }

    if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;

    const cell = cells[lockedColIdx] ?? '';
    for (const part of cell.split(/[,;]/)) {
      const cleaned = part.replace(/[`'"]/g, '').trim();
      if (cleaned && !/^(-|none|n\/a)$/i.test(cleaned)) {
        locked.push(cleaned);
      }
    }
  }

  return locked;
}

function handlePreToolUse(payload) {
  const cwd = payload.cwd;
  const targetPath = payload.toolCall?.args?.Path;
  if (!cwd || !targetPath) return { decision: 'allow' };

  const indexPath = path.join(cwd, '.corp-teamwork', 'INDEX.md');
  let content;
  try {
    content = fs.readFileSync(indexPath, 'utf8');
  } catch {
    return { decision: 'allow' };
  }

  const resolvedTarget = path.resolve(cwd, targetPath);
  for (const locked of parseLockedPaths(content)) {
    const resolvedLocked = path.resolve(cwd, locked);
    if (
      resolvedTarget === resolvedLocked ||
      resolvedTarget.startsWith(resolvedLocked + path.sep)
    ) {
      return {
        decision: 'ask',
        reason: `Path "${targetPath}" matches locked path "${locked}" in .corp-teamwork/INDEX.md.`,
      };
    }
  }

  return { decision: 'allow' };
}

function handleStop(payload) {
  if (payload.continuationActive) return {};

  const cwd = payload.cwd;
  if (!cwd) return {};

  const tasksDir = path.join(cwd, '.corp-teamwork', 'tasks');
  let entries;
  try {
    entries = fs.readdirSync(tasksDir);
  } catch {
    return {};
  }

  const hasTaskMd = entries.some((name) => name.endsWith('.md'));
  if (!hasTaskMd) return {};

  return {
    decision: 'continue',
    reason:
      'Active task files remain in .corp-teamwork/tasks/. Prune completed task files and unlock paths in .corp-teamwork/INDEX.md before finishing.',
  };
}

async function main() {
  let payload;
  try {
    const raw = await readStdin();
    payload = JSON.parse(raw);
  } catch {
    process.stdout.write(JSON.stringify({ decision: 'allow' }));
    return;
  }

  const event = payload?.hookEventName;
  const result =
    event === 'Stop' ? handleStop(payload) : handlePreToolUse(payload);

  process.stdout.write(JSON.stringify(result));
}

main();
