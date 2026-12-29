import { postUrl } from '../lib/categories';
import { postsRoot, readPost, type Post } from '../lib/posts';
import { createPost, deletePost, NotFoundError, updatePost, ValidationError, type PostInput } from '../lib/store';

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

const payload = (post: Post) => ({ ...post, url: postUrl(post.category, post.slug) });

async function body(request: Request): Promise<PostInput> {
  if (!request.headers.get('content-type')?.includes('application/json')) {
    throw new ValidationError('请求格式无效');
  }
  try {
    return (await request.json()) as PostInput;
  } catch {
    throw new ValidationError('请求格式无效');
  }
}

export async function handleApi(request: Request, root = postsRoot): Promise<Response> {
  const url = new URL(request.url);
  const category = url.searchParams.get('category') ?? '';
  const slug = url.searchParams.get('slug') ?? '';

  if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) {
    return json({ error: '只允许同源请求' }, 403);
  }

  try {
    switch (request.method) {
      case 'GET': {
        const post = readPost(category, slug, root);
        return post ? json(payload(post)) : json({ error: '找不到这篇文章' }, 404);
      }
      case 'POST':
        return json(payload(createPost(await body(request), root)), 201);
      case 'PUT':
        return json(payload(updatePost(category, slug, await body(request), root)));
      case 'DELETE':
        deletePost(category, slug, root);
        return new Response(null, { status: 204 });
      default:
        return json({ error: '不支持的请求方法' }, 405);
    }
  } catch (error) {
    if (error instanceof ValidationError) return json({ error: error.message }, 400);
    if (error instanceof NotFoundError) return json({ error: error.message }, 404);
    console.error(error);
    return json({ error: '保存失败，请查看终端日志' }, 500);
  }
}
