export interface Category {
  id: string;
  number: string;
  name: string;
  english: string;
  question: string;
  tags: string[];
  cover: string;
}

export const categories: Category[] = [
  {
    id: 'cosmos',
    number: '01',
    name: '宇宙篇',
    english: 'Cosmos',
    question: '世界如何运行',
    tags: ['熵增', '概率', '周期', '演化', '复杂系统', '因果与不确定性'],
    cover: '/covers/cosmos.svg',
  },
  {
    id: 'humanity',
    number: '02',
    name: '人性篇',
    english: 'Humanity',
    question: '人为什么这样活着',
    tags: ['欲望', '恐惧', '认知偏差', '情绪', '社会比较', '权力与关系'],
    cover: '/covers/humanity.svg',
  },
  {
    id: 'practice',
    number: '03',
    name: '修行篇',
    english: 'Practice',
    question: '如何管理自己',
    tags: ['身体', '注意力', '精力', '习惯', '长期主义', '反脆弱'],
    cover: '/covers/practice.svg',
  },
  {
    id: 'future',
    number: '04',
    name: '未来篇',
    english: 'Future',
    question: 'AI时代如何保持人的价值',
    tags: ['肉身', '认知主权', '技术杠杆', '个人价值', '现实世界'],
    cover: '/covers/future.svg',
  },
  {
    id: 'freedom',
    number: '05',
    name: '自由篇',
    english: 'Freedom',
    question: '人生最终追求什么',
    tags: ['财富自由', '精神自由', '生命体验', '关系', '意义与死亡'],
    cover: '/covers/freedom.svg',
  },
  {
    id: 'internet',
    number: '06',
    name: '互联网理论',
    english: 'Internet',
    question: '网上流行的说法在讲什么',
    tags: ['健康', '效率', '财富', '学习', '消费', '网络文化'],
    cover: '/covers/internet.svg',
  },
];

export function getCategory(id: string | undefined | null): Category | undefined {
  return categories.find((c) => c.id === id);
}

export function categoryUrl(id: string): string {
  return `/${id}/`;
}

export function postUrl(category: string, slug: string): string {
  return `/${category}/${encodeURIComponent(slug)}/`;
}
