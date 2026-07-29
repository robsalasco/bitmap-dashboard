/**
 * Satori has no `::first-letter`, so the uppercase rule the old stylesheet
 * applied to body copy is done here instead.
 */
export const capitalise = (str = '') => str.charAt(0).toUpperCase() + str.slice(1);

/** Strips URLs and @mentions out of artwork captions. */
export const stripUrls = (str = '') =>
  str.replace(/(?:https?|ftp):\/\/[\n\S]+/g, '').replace(/(?:@)[\n\S]+/g, '');
