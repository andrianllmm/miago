import { useEffect } from 'react';

const SITE_NAME = 'MiaGo';
const DEFAULT_TITLE = 'MiaGo | Food delivery in Miagao';
const DEFAULT_DESCRIPTION =
  'Order food from local stores in Miagao and UPV Miagao, delivered by community riders.';

function setMetaContent(selector: string, content: string) {
  document.querySelector(selector)?.setAttribute('content', content);
}

/** Sets the title and description tags declared in index.html. */
export function usePageMeta(title?: string, description = DEFAULT_DESCRIPTION) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;

  useEffect(() => {
    document.title = fullTitle;
    setMetaContent('meta[name="description"]', description);
    setMetaContent('meta[property="og:title"]', fullTitle);
    setMetaContent('meta[property="og:description"]', description);
  }, [fullTitle, description]);
}
