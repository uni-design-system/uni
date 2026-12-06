import { addDescription } from './describer';

describe('addDescription', () => {
  const button = () => document.body.appendChild(document.createElement('button'));
  const described = (el: Element) =>
    (el.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent);

  afterEach(() => document.querySelectorAll('button').forEach((el) => el.remove()));

  it('describes the target with text held in a hidden container', () => {
    const el = button();
    const release = addDescription(el, 'Save draft');
    expect(described(el)).toEqual(['Save draft']);
    const message = document.getElementById(el.getAttribute('aria-describedby')!)!;
    expect((message.parentElement as HTMLElement).hidden).toBe(true);
    release();
  });

  it('shares one element between controls with the same text, and removes it after the last', () => {
    const a = button();
    const b = button();
    const releaseA = addDescription(a, 'Delete');
    const releaseB = addDescription(b, 'Delete');
    const id = a.getAttribute('aria-describedby')!;
    expect(b.getAttribute('aria-describedby')).toBe(id);

    releaseA();
    expect(a.hasAttribute('aria-describedby')).toBe(false);
    expect(document.getElementById(id)).not.toBeNull();
    releaseB();
    expect(document.getElementById(id)).toBeNull();
  });

  it('keeps ids the target already had, and takes away only its own', () => {
    const el = button();
    el.setAttribute('aria-describedby', 'error-1');
    const release = addDescription(el, 'Required');
    expect(el.getAttribute('aria-describedby')).toMatch(/^error-1 uni-description-\d+$/);
    release();
    release(); // a second call is a no-op
    expect(el.getAttribute('aria-describedby')).toBe('error-1');
  });

  it('adds nothing for empty text', () => {
    const el = button();
    addDescription(el, '  ')();
    expect(el.hasAttribute('aria-describedby')).toBe(false);
  });
});
