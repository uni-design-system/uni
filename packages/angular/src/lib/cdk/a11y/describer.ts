import { uniqueId } from './a11y';

interface Message {
  element: HTMLElement;
  users: number;
}

let container: HTMLElement | null = null;
const messages = new Map<string, Message>();

const tokens = (el: Element): string[] =>
  (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);

/**
 * Describes `target` with `text` through `aria-describedby`, without the text
 * having to be anywhere on screen. Returns the function that undoes it.
 *
 * For a description whose visible form does not exist yet — a tooltip's bubble
 * is created when it is first shown, but a screen reader needs the words from
 * the start. The text lives in one hidden container at the end of the body,
 * one element per distinct message however many controls share it, and is
 * removed when its last user lets go.
 *
 * The container is `hidden`, which is fine: text referenced by
 * `aria-describedby` is read whether or not it is rendered. Ids the target
 * already carries are kept, and only the one added here is ever taken away.
 */
export function addDescription(target: HTMLElement, text: string): () => void {
  const key = text.trim();
  if (!key) return () => {};

  let message = messages.get(key);
  if (!message || !message.element.isConnected) {
    if (!container?.isConnected) {
      container = document.createElement('div');
      container.hidden = true;
      container.setAttribute('data-uni-descriptions', '');
      document.body.appendChild(container);
    }
    const element = document.createElement('span');
    element.id = uniqueId('uni-description');
    element.textContent = key;
    container.appendChild(element);
    message = { element, users: 0 };
    messages.set(key, message);
  }
  message.users++;

  const { id } = message.element;
  const before = tokens(target);
  if (!before.includes(id)) target.setAttribute('aria-describedby', [...before, id].join(' '));

  let released = false;
  return () => {
    if (released) return;
    released = true;

    const remaining = tokens(target).filter((token) => token !== id);
    if (remaining.length) target.setAttribute('aria-describedby', remaining.join(' '));
    else target.removeAttribute('aria-describedby');

    const current = messages.get(key);
    if (!current || --current.users > 0) return;
    current.element.remove();
    messages.delete(key);
  };
}
