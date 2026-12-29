export const site = {
  title: '人间操作系统',
  english: 'The Human Operating System',
  subtitle: '在不确定的世界里，如何经营有限的一生',
  description: '一个收录人生哲学思考的博客，分为宇宙篇、人性篇、修行篇、未来篇、自由篇与互联网理论。',
};

export const canWrite = import.meta.env.DEV;

export function formatDate(date: string): string {
  const [y, m, d] = date.split('-');
  return `${y}年${Number(m)}月${Number(d)}日`;
}
