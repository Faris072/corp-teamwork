import fs from 'node:fs';
import path from 'node:path';

const PAUSED_PHASE_RE = /^(paused|awaiting[-_\s]?user|blocked|hold)$/i;

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parseIndexTable(indexContent) {
  const lines = indexContent.split(/\r?\n/);
  let headers = null;
  const rows = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line.startsWith('|')) {
      if (headers) break;
      continue;
    }

    const parts = line.split('|');
    const cells = parts
      .slice(1, line.endsWith('|') ? -1 : undefined)
      .map((c) => c.trim());

    if (!headers) {
      headers = cells;
      continue;
    }

    if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
    if (cells.every((c) => !c)) continue;
    rows.push(cells);
  }

  return { headers: headers ?? [], rows };
}

function parseLockedPaths(indexContent) {
  const { headers, rows } = parseIndexTable(indexContent);
  const idx = headers.findIndex((c) => /locked\s*paths?/i.test(c));
  const lockedColIdx = idx !== -1 ? idx : 2;
  const locked = [];

  for (const cells of rows) {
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

function areAllTasksPaused(indexContent) {
  const { headers, rows } = parseIndexTable(indexContent);
  if (rows.length === 0) return false;

  const idx = headers.findIndex((c) => /phase/i.test(c));
  const phaseColIdx = idx !== -1 ? idx : 1;

  return rows.every((cells) => {
    const phase = (cells[phaseColIdx] ?? '').replace(/[`'"*]/g, '').trim();
    return PAUSED_PHASE_RE.test(phase);
  });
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

  const indexPath = path.join(cwd, '.corp-teamwork', 'INDEX.md');
  try {
    const indexContent = fs.readFileSync(indexPath, 'utf8');
    if (areAllTasksPaused(indexContent)) return {};
  } catch {
    // Missing or unreadable INDEX.md with orphan task files falls through to continue.
  }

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
