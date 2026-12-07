import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { setAnchorName } from '../../cdk';
import { UniTooltipDirective } from './tooltip.directive';
import type { UniTooltipRole } from './tooltip.model';

@Component({
  imports: [UniTooltipDirective],
  template: `
    <div id="row">
      <button
        id="save"
        [uni-tooltip]="label()"
        [tooltipDelay]="0"
        [tooltipDisabled]="disabled()"
        [tooltipRole]="role()"
      >
        Save
      </button>
    </div>
    <span id="phrase" uni-tooltip="Net of returns" tooltipInline>Revenue</span>
    <dialog><button id="close" uni-tooltip="Close the dialog">Close</button></dialog>
    @if (extra()) {
      <button id="extra" uni-tooltip="Short lived">Extra</button>
    }
  `,
})
class Host {
  readonly label = signal('Save draft');
  readonly disabled = signal(false);
  readonly role = signal<UniTooltipRole>('description');
  readonly extra = signal(true);
}

describe('UniTooltipDirective', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;

  const el = (id: string): HTMLElement => document.getElementById(id)!;
  const tips = (): HTMLElement[] => Array.from(document.querySelectorAll('[role="tooltip"]'));
  const tipWith = (text: string) => tips().find((tip) => tip.textContent === text);
  const described = (target: Element) =>
    (target.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent);
  const flush = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const hover = async (target: HTMLElement, related: EventTarget | null = null) => {
    target.dispatchEvent(new MouseEvent('mouseenter', { relatedTarget: related }));
    await flush();
  };
  const leave = async (target: HTMLElement, related: EventTarget | null = null) => {
    target.dispatchEvent(new MouseEvent('mouseleave', { relatedTarget: related }));
    await flush();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    await flush();
  });

  afterEach(() => {
    fixture.destroy();
    fixture.nativeElement.remove();
  });

  describe('the element it is on', () => {
    it('stays where it was: no wrapper, and nothing added until first shown', () => {
      expect(el('save').parentElement).toBe(el('row'));
      expect(el('row').children.length).toBe(1);
      expect(tips()).toEqual([]);
    });

    it('is left untouched while the tooltip has never been enabled', async () => {
      const quiet = TestBed.createComponent(Host);
      quiet.componentInstance.disabled.set(true);
      document.body.appendChild(quiet.nativeElement);
      quiet.detectChanges();
      await quiet.whenStable();
      const button = (quiet.nativeElement as HTMLElement).querySelector<HTMLElement>('#save')!;
      expect(button.style.getPropertyValue('anchor-name')).toBe('');
      expect(button.hasAttribute('aria-describedby')).toBe(false);

      // Hovering does nothing, because nothing is listening.
      button.dispatchEvent(new MouseEvent('mouseenter'));
      await quiet.whenStable();
      expect(tipWith('Save draft')).toBeUndefined();

      // Enabling it attaches everything.
      quiet.componentInstance.disabled.set(false);
      quiet.detectChanges();
      await quiet.whenStable();
      expect(button.style.getPropertyValue('anchor-name')).not.toBe('');
      button.dispatchEvent(new MouseEvent('mouseenter'));
      quiet.detectChanges();
      await quiet.whenStable();
      expect(tipWith('Save draft')?.getAttribute('fade')).toBe('in');

      quiet.destroy();
      quiet.nativeElement.remove();
    });

    it('is anchored without displacing an anchor name another panel put there', () => {
      setAnchorName(el('save'), '--dropdown');
      const names = el('save').style.getPropertyValue('anchor-name').split(', ');
      expect(names).toHaveLength(2);
      expect(names).toContain('--dropdown');
    });
  });

  describe('accessible relationship', () => {
    it('describes the element by default, before any bubble exists', () => {
      expect(described(el('save'))).toEqual(['Save draft']);
      expect(el('save').hasAttribute('aria-label')).toBe(false);
    });

    it('follows the text', async () => {
      host.label.set('Save and close');
      await flush();
      expect(described(el('save'))).toEqual(['Save and close']);
    });

    it('names the element instead when it is the label', async () => {
      host.role.set('label');
      await flush();
      expect(el('save').getAttribute('aria-label')).toBe('Save draft');
      expect(el('save').hasAttribute('aria-describedby')).toBe(false);
    });

    it('adds nothing when the element already says the same words', async () => {
      host.role.set('none');
      await flush();
      expect(el('save').hasAttribute('aria-describedby')).toBe(false);
      expect(el('save').hasAttribute('aria-label')).toBe(false);
    });

    it('is dropped while disabled, and restored after', async () => {
      host.disabled.set(true);
      await flush();
      expect(el('save').hasAttribute('aria-describedby')).toBe(false);
      host.disabled.set(false);
      await flush();
      expect(described(el('save'))).toEqual(['Save draft']);
    });

    it('gives an element with nothing focusable a tab stop, and takes a control as it is', () => {
      expect(el('phrase').getAttribute('tabindex')).toBe('0');
      expect(el('save').hasAttribute('tabindex')).toBe(false);
    });
  });

  describe('showing', () => {
    it('builds the bubble on first hover, as a manual popover on the body', async () => {
      await hover(el('save'));
      const tip = tipWith('Save draft')!;
      expect(tip.getAttribute('popover')).toBe('manual');
      expect(tip.getAttribute('fade')).toBe('in');
      expect(tip.parentElement).toBe(document.body);
    });

    it('puts the bubble inside a dialog the element is in, where it is not inert', async () => {
      await hover(el('close'));
      await new Promise((resolve) => setTimeout(resolve, 650)); // the default hover delay
      await flush();
      expect(tipWith('Close the dialog')?.parentElement?.tagName).toBe('DIALOG');
    });

    it('hides when the pointer leaves', async () => {
      await hover(el('save'));
      await leave(el('save'));
      expect(tipWith('Save draft')!.getAttribute('fade')).toBe('out');
    });

    it('stays open while the pointer moves onto the bubble, and comes back from a fade', async () => {
      await hover(el('save'));
      const tip = tipWith('Save draft')!;
      await leave(el('save'), tip);
      expect(tip.getAttribute('fade')).toBe('in');

      // Across the gap between the two: the fade starts, and entering the bubble reverses it.
      await leave(el('save'));
      expect(tip.getAttribute('fade')).toBe('out');
      await hover(tip);
      expect(tip.getAttribute('fade')).toBe('in');
    });

    it('updates an existing bubble when the text changes', async () => {
      await hover(el('save'));
      host.label.set('Save and close');
      await flush();
      expect(tipWith('Save and close')).toBeDefined();
    });

    it('shows nothing while disabled, and closes an open bubble', async () => {
      await hover(el('save'));
      host.disabled.set(true);
      await flush();
      expect(tipWith('Save draft')!.getAttribute('fade')).toBe('out');

      await leave(el('save'));
      await hover(el('save'));
      expect(tipWith('Save draft')!.getAttribute('fade')).toBe('out');
    });

    it('hides on Escape without letting it close what is around it', async () => {
      await hover(el('save'));
      let escaped = false;
      el('row').addEventListener('keydown', () => (escaped = true));
      el('save').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(tipWith('Save draft')!.getAttribute('fade')).toBe('out');
      expect(escaped).toBe(false);
    });
  });

  describe('clicks', () => {
    it('shows on keyboard focus, but not when a closing popover hands focus back', async () => {
      const closing = (role?: string) => {
        const overlay = document.createElement('div');
        if (role) overlay.setAttribute('role', role);
        document.body.appendChild(overlay);
        overlay.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState: 'closed' }));
        overlay.remove();
      };
      const clock = vi.spyOn(performance, 'now');
      // jsdom never matches :focus-visible; every focus here is a keyboard one.
      const matches = el('save').matches.bind(el('save'));
      vi.spyOn(el('save'), 'matches').mockImplementation(
        (selector: string) => selector === ':focus-visible' || matches(selector)
      );
      const focusSave = async () => {
        el('save').blur();
        el('save').focus();
        await flush();
        return tipWith('Save draft')?.getAttribute('fade');
      };

      clock.mockReturnValue(1000);
      expect(await focusSave()).toBe('in');

      // A popover closes and focus comes straight back: stay hidden.
      closing();
      expect(await focusSave()).not.toBe('in');

      // Tabbing back to it later is an arrival again.
      clock.mockReturnValue(2000);
      expect(await focusSave()).toBe('in');

      // Another tooltip's bubble closing is not an overlay the user was in.
      closing('tooltip');
      expect(await focusSave()).toBe('in');
      clock.mockRestore();
    });

    it('treats a click on a control as activating it, staying hidden until the pointer leaves', async () => {
      await hover(el('save'));
      const tip = tipWith('Save draft')!;
      el('save').click();
      await flush();
      expect(tip.getAttribute('fade')).toBe('out');

      // The pointer never left: hovering machinery must not re-show.
      await hover(el('save'));
      expect(tip.getAttribute('fade')).toBe('out');

      await leave(el('save'));
      await hover(el('save'));
      expect(tip.getAttribute('fade')).toBe('in');
    });

    it('toggles on a tap of inline text', async () => {
      el('phrase').click();
      const tip = tipWith('Net of returns')!;
      expect(tip.getAttribute('fade')).toBe('in');
      el('phrase').click();
      expect(tip.getAttribute('fade')).toBe('out');
    });
  });

  it('cleans up after itself when the element is destroyed', async () => {
    const extra = el('extra');
    extra.dispatchEvent(new MouseEvent('mouseenter'));
    await new Promise((resolve) => setTimeout(resolve, 650));
    await flush();
    expect(tipWith('Short lived')).toBeDefined();
    const id = extra.getAttribute('aria-describedby')!;

    host.extra.set(false);
    await flush();
    expect(tipWith('Short lived')).toBeUndefined();
    expect(document.getElementById(id)).toBeNull();
  });
});
