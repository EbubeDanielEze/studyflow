import type { CmsBlock, CmsBlockTone, CmsBlockType, CustomPage, CustomPageDraft } from '@/types/database';

const DEFAULT_BLOCK_TONE: CmsBlockTone = 'default';

function createBlockId(): string {
  return `block_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function slugifyPageTitle(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function createCmsBlock(type: CmsBlockType = 'paragraph'): CmsBlock {
  return {
    id: createBlockId(),
    type,
    title: '',
    body: '',
    items: [],
    action_label: type === 'banner' ? 'Open update' : null,
    action_route: type === 'banner' ? '/about' : null,
    tone: type === 'banner' ? 'info' : DEFAULT_BLOCK_TONE,
  };
}

export function createEmptyCustomPageDraft(): CustomPageDraft {
  return {
    title: '',
    slug: '',
    summary: '',
    icon: 'sparkles',
    placement: 'more',
    published: false,
    show_in_navigation: true,
    blocks: [createCmsBlock('heading'), createCmsBlock('paragraph')],
  };
}

export function customPageToDraft(page: CustomPage): CustomPageDraft {
  return {
    title: page.title,
    slug: page.slug,
    summary: page.summary,
    icon: page.icon,
    placement: page.placement,
    published: page.published,
    show_in_navigation: page.show_in_navigation,
    blocks: page.blocks.map((block) => ({
      ...block,
      items: block.items ? [...block.items] : [],
      action_label: block.action_label ?? null,
      action_route: block.action_route ?? null,
      tone: block.tone ?? DEFAULT_BLOCK_TONE,
    })),
  };
}

export function normalizeCmsBlock(block: CmsBlock): CmsBlock {
  return {
    id: block.id || createBlockId(),
    type: block.type,
    title: block.title ?? '',
    body: block.body ?? '',
    items: (block.items ?? []).filter((item) => item.trim().length > 0),
    action_label: block.action_label?.trim() || null,
    action_route: block.action_route?.trim() || null,
    tone: block.tone ?? DEFAULT_BLOCK_TONE,
  };
}

export function normalizeCustomPageDraft(input: CustomPageDraft): CustomPageDraft {
  const trimmedTitle = input.title.trim();
  return {
    ...input,
    title: trimmedTitle,
    slug: slugifyPageTitle(input.slug || trimmedTitle),
    summary: input.summary.trim(),
    icon: input.icon.trim() || 'sparkles',
    blocks: input.blocks.map(normalizeCmsBlock),
  };
}

export function normalizeCustomPage(page: CustomPage): CustomPage {
  return {
    ...page,
    title: page.title.trim(),
    slug: slugifyPageTitle(page.slug || page.title),
    summary: page.summary.trim(),
    icon: page.icon.trim() || 'sparkles',
    blocks: page.blocks.map(normalizeCmsBlock),
  };
}
