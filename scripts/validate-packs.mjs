#!/usr/bin/env node
/**
 * Validates public/content/manifest.json and every immutable subject pack
 * against spyll.pack.v1 schema rules, SHA-256 integrity, unique IDs, and
 * referential integrity.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const contentDir = path.resolve('public', 'content');
const manifestPath = path.join(contentDir, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

if (manifest.schemaVersion !== 'spyll.manifest.v1') {
  throw new Error(`Invalid manifest schemaVersion: ${manifest.schemaVersion}`);
}
if (!Array.isArray(manifest.subjects) || manifest.subjects.length === 0) {
  throw new Error('Manifest has no subjects.');
}

const seenSubjIds = new Set();
for (const entry of manifest.subjects) {
  if (seenSubjIds.has(entry.id)) throw new Error(`Duplicate subject id: ${entry.id}`);
  seenSubjIds.add(entry.id);

  const relPack = entry.url.replace(/^\/content\//, '');
  const packPath = path.join(contentDir, relPack);
  const rawBytes = fs.readFileSync(packPath);
  const actualSha = crypto.createHash('sha256').update(rawBytes).digest('hex');

  if (rawBytes.length !== entry.bytes) {
    throw new Error(`${entry.id}: byte size mismatch (manifest ${entry.bytes} vs disk ${rawBytes.length})`);
  }
  if (actualSha !== entry.sha256) {
    throw new Error(`${entry.id}: SHA-256 mismatch!`);
  }

  const pack = JSON.parse(rawBytes.toString('utf8'));
  if (pack.schemaVersion !== 'spyll.pack.v1') {
    throw new Error(`${entry.id}: invalid pack schemaVersion ${pack.schemaVersion}`);
  }
  if (pack.subject.id !== entry.id || pack.packVersion !== entry.packVersion) {
    throw new Error(`${entry.id}: pack metadata does not match manifest`);
  }

  const modIds = new Set();
  const topicIds = new Set();
  for (const m of pack.modules) {
    if (modIds.has(m.id)) throw new Error(`${entry.id}: duplicate moduleId ${m.id}`);
    modIds.add(m.id);
    for (const t of m.topics) {
      if (topicIds.has(t.id)) throw new Error(`${entry.id}: duplicate topicId ${t.id}`);
      topicIds.add(t.id);
    }
  }

  const qIds = new Set();
  for (const q of pack.questions) {
    if (qIds.has(q.id)) throw new Error(`${entry.id}: duplicate question id ${q.id}`);
    qIds.add(q.id);
    if (!modIds.has(q.moduleId)) throw new Error(`${entry.id}: question ${q.id} bad moduleId ${q.moduleId}`);
    if (!topicIds.has(q.topicId)) throw new Error(`${entry.id}: question ${q.id} bad topicId ${q.topicId}`);
    if (!q.question || !q.modelAnswer) throw new Error(`${entry.id}: question ${q.id} missing question or answer`);
    if (q.type === 'mcq' && (!Array.isArray(q.options) || q.options.length < 2 || new Set(q.options).size !== q.options.length || !Number.isInteger(q.correctOptionIndex) || q.correctOptionIndex < 0 || q.correctOptionIndex >= q.options.length)) throw new Error(`${entry.id}: invalid MCQ ${q.id}`);
    if (typeof q.marks !== 'number' || q.marks <= 0) throw new Error(`${entry.id}: question ${q.id} invalid marks`);
  }

  const fcIds = new Set();
  for (const fc of pack.flashcards) {
    if (fcIds.has(fc.id)) throw new Error(`${entry.id}: duplicate flashcard ${fc.id}`);
    fcIds.add(fc.id);
    if (!fc.front || !fc.back) throw new Error(`${entry.id}: flashcard ${fc.id} empty front/back`);
  }

  console.log(
    `VALID: ${entry.code} (${entry.id}@${entry.packVersion}) — ${pack.modules.length} mods, ${topicIds.size} topics, ${qIds.size} qs, ${fcIds.size} flashcards, sha256 verified`
  );
}

console.log('All subject packs and manifest passed validation!');
