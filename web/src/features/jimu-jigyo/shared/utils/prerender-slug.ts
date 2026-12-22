/**
 * ビルド時に事前生成（SSG）してよい slug かどうかを判定する。
 *
 * Next.js は事前生成したページを `<slug>.html` `<slug>.rsc` `<slug>.segments/`
 * などのファイル名でディスクに書き出す。Linux のファイル名上限は 255 バイトで、
 * 事業名をそのまま使う slug は日本語（UTF-8 で 1 文字 3 バイト）のため、
 * 長い事業名だと ENAMETOOLONG でビルド全体が失敗する。
 * 上限を超えうる slug は事前生成から外し、アクセス時の動的レンダリングに任せる。
 */
export const MAX_PRERENDER_SLUG_BYTES = 200;

export function isPrerenderableSlug(slug: string): boolean {
  return new TextEncoder().encode(slug).length <= MAX_PRERENDER_SLUG_BYTES;
}
