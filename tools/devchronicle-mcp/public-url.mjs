const SITE = 'https://devchronicle-hugo.web.app';

/** Public reader routes. An editors/{uid} account cannot open /admin. */
export const articlePublicUrl = (slug) => `${SITE}/post/${slug}`;
export const challengePublicUrl = (slug) => `${SITE}/challenges/${slug}`;

export const draftVisibilityNote =
  'La URL es la página pública. El borrador no se ve hasta publicarlo. Una cuenta editora no abre el Estudio.';
