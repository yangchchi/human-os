import fs from 'node:fs';
import { parsePost, postPath } from './posts';

const prologueSlug = '人间操作系统';

export function readPrologue(): string {
  const file = postPath(prologueSlug);
  if (!fs.existsSync(file)) throw new Error(`找不到序章文件 ${file}`);
  const { body } = parsePost(prologueSlug, fs.readFileSync(file, 'utf8'));
  return body.replace(/^# [^\n]*\n*/, '');
}
