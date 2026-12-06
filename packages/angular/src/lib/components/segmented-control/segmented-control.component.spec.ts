import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormField, form, required } from '@angular/forms/signals';
import { createTheme, LightTheme, type Motions } from '@uni-design-system/uni-core';
import { emittedRuleFor } from '../../../testing/emitted-css';
import { UNI_THEMES } from '../../theming/theme.token';
import { UniTooltipDirective } from '../tooltip/tooltip.directive';
import { UniSegmentedControlComponent } from './segmented-control.component';

/** Angular's dev-mode debugging global: the directives on an element. */
declare const ng: { getDirectives(element: Element): object[] };
import type { UniSegmentedControlOption } from './segmented-control.model';

type Fit = 'photo' | 'paper' | 'fade' | 'tile';

const OPTIONS: UniSegmentedControlOption<Fit>[] = [
  { label: 'Photo', value: 'photo' },
  { label: 'On the paper', value: 'paper' },
  { label: 'Fade in', value: 'fade', disabled: true },
  { label: 'Tile', value: 'tile' },
];

@Component({
  imports: [UniSegmentedControlComponent],
  template: `
    <uni-segmented-control
      label="Background"
      [options]="options()"
      [disabled]="disabled()"
      [labelHidden]="labelHidden()"
      [(value)]="value"
      (touch)="touches = touches + 1"
    />
  `,
})
class Host {
  readonly options = signal<UniSegmentedControlOption<Fit>[]>(OPTIONS);
  readonly value = signal<Fit | null>('photo');
  readonly disabled = signal(false);
  readonly labelHidden = signal(false);
  touches = 0;
}

const root = (fixture: ComponentFixture<unknown>) => fixture.nativeElement as HTMLElement;
const group = (fixture: ComponentFixture<unknown>): HTMLElement =>
  root(fixture).querySelector('[role="radiogroup"]')!;
const radios = (fixture: ComponentFixture<unknown>): HTMLButtonElement[] =>
  Array.from(root(fixture).querySelectorAll('[role="radio"]'));
const thumb = (fixture: ComponentFixture<unknown>): HTMLElement | null =>
  root(fixture).querySelector('.thumb');

/**
 * The text an option shows in its tooltip, or null when it would show none.
 * The tooltip is visual only here (the option already says the words), so
 * there is no ARIA link to follow: ask the directive to show and look for
 * its bubble.
 */
const tipFor = (radio: HTMLElement): string | null => {
  const tooltip = ng.getDirectives(radio).find((d) => d instanceof UniTooltipDirective);
  if (!(tooltip instanceof UniTooltipDirective)) return null;
  tooltip.showTooltip();
  const bubble = document.getElementById(tooltip.tooltipId);
  const text = bubble?.getAttribute('fade') === 'in' ? bubble.textContent : null;
  tooltip.hideTooltip();
  return text;
};

/** Render, let the after-render measurement run, and render what it found. */
async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function press(fixture: ComponentFixture<unknown>, key: string): KeyboardEvent {
  const target = (document.activeElement as HTMLElement | null) ?? group(fixture);
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  (group(fixture).contains(target) ? target : group(fixture)).dispatchEvent(event);
  fixture.detectChanges();
  return event;
}

describe('UniSegmentedControlComponent', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    await settle(fixture);
  });

  afterEach(() => fixture.nativeElement.remove());

  describe('ARIA contract', () => {
    it('is a radio group named by its label', () => {
      const label = document.getElementById(group(fixture).getAttribute('aria-labelledby')!);
      expect(label?.textContent?.trim()).toBe('Background');
    });

    it('keeps every radio a direct child of the group', () => {
      for (const radio of radios(fixture)) expect(radio.parentElement).toBe(group(fixture));
    });

    it('renders one radio per option, with the chosen one checked', () => {
      expect(radios(fixture).map((radio) => radio.getAttribute('aria-checked'))).toEqual([
        'true',
        'false',
        'false',
        'false',
      ]);
      expect(radios(fixture).map((radio) => radio.textContent?.trim())).toEqual([
        'Photo',
        'On the paper',
        'Fade in',
        'Tile',
      ]);
    });

    it('makes the chosen option the only tab stop', () => {
      host.value.set('paper');
      fixture.detectChanges();
      expect(radios(fixture).map((radio) => radio.getAttribute('tabindex'))).toEqual([
        '-1',
        '0',
        '-1',
        '-1',
      ]);
    });

    it('makes the first enabled option the tab stop when nothing is chosen', () => {
      host.options.set([{ ...OPTIONS[0], disabled: true }, ...OPTIONS.slice(1)]);
      host.value.set(null);
      fixture.detectChanges();
      expect(radios(fixture).map((radio) => radio.getAttribute('tabindex'))).toEqual([
        '-1',
        '0',
        '-1',
        '-1',
      ]);
      expect(radios(fixture).some((radio) => radio.getAttribute('aria-checked') === 'true')).toBe(
        false
      );
    });

    it('keeps a hidden label as the accessible name', () => {
      host.labelHidden.set(true);
      fixture.detectChanges();
      const label = document.getElementById(group(fixture).getAttribute('aria-labelledby')!);
      expect(label?.textContent?.trim()).toBe('Background');
      expect(label?.hasAttribute('uni-text')).toBe(false);
    });

    it('opens option tooltips below a drawn label, and above when there is none to cover', () => {
      const placement = () =>
        ng
          .getDirectives(radios(fixture)[0])
          .find((d): d is UniTooltipDirective => d instanceof UniTooltipDirective)
          ?.tooltipPlacement();
      expect(placement()).toBe('bottom');
      host.labelHidden.set(true);
      fixture.detectChanges();
      expect(placement()).toBe('top');
    });

    it('disables a single option', () => {
      expect(radios(fixture).map((radio) => radio.disabled)).toEqual([false, false, true, false]);
    });

    it('disables every option and says so on the group', () => {
      host.disabled.set(true);
      fixture.detectChanges();
      expect(radios(fixture).every((radio) => radio.disabled)).toBe(true);
      expect(group(fixture).getAttribute('aria-disabled')).toBe('true');
    });
  });

  describe('pointer', () => {
    it('chooses the clicked option and reports the touch', () => {
      radios(fixture)[1].click();
      fixture.detectChanges();
      expect(host.value()).toBe('paper');
      expect(host.touches).toBe(1);
    });

    it('does nothing when the chosen option is clicked', () => {
      radios(fixture)[0].click();
      fixture.detectChanges();
      expect(host.value()).toBe('photo');
      expect(host.touches).toBe(0);
    });
  });

  describe('keyboard', () => {
    beforeEach(() => radios(fixture)[0].focus());

    it('moves the choice and the focus together, skipping a disabled option', () => {
      press(fixture, 'ArrowRight');
      expect(host.value()).toBe('paper');
      expect(document.activeElement).toBe(radios(fixture)[1]);

      press(fixture, 'ArrowDown');
      expect(host.value()).toBe('tile');
      expect(document.activeElement).toBe(radios(fixture)[3]);
    });

    it('wraps at both ends', () => {
      press(fixture, 'ArrowLeft');
      expect(host.value()).toBe('tile');
      press(fixture, 'ArrowRight');
      expect(host.value()).toBe('photo');
      press(fixture, 'ArrowUp');
      expect(host.value()).toBe('tile');
    });

    it('goes to the first and last enabled options on Home and End', () => {
      press(fixture, 'End');
      expect(host.value()).toBe('tile');
      press(fixture, 'Home');
      expect(host.value()).toBe('photo');
    });

    it('consumes the keys it handles and leaves the rest', () => {
      expect(press(fixture, 'ArrowRight').defaultPrevented).toBe(true);
      expect(press(fixture, 'a').defaultPrevented).toBe(false);
    });

    it('reverses the horizontal arrows in a right-to-left context', () => {
      fixture.nativeElement.style.direction = 'rtl';
      press(fixture, 'ArrowRight');
      expect(host.value()).toBe('tile');
      press(fixture, 'ArrowLeft');
      expect(host.value()).toBe('photo');
      // Up and Down are not mirrored.
      press(fixture, 'ArrowDown');
      expect(host.value()).toBe('paper');
    });

    it('marks the control touched when focus leaves the group, not between options', () => {
      radios(fixture)[0].dispatchEvent(
        new FocusEvent('focusout', { bubbles: true, relatedTarget: radios(fixture)[1] })
      );
      expect(host.touches).toBe(0);
      radios(fixture)[0].dispatchEvent(
        new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body })
      );
      expect(host.touches).toBe(1);
    });
  });

  describe('symbols', () => {
    it('draws a leading symbol and keeps a symbol-only option named', async () => {
      host.options.set([
        { label: 'Pages', value: 'photo', symbolName: 'description' },
        { label: 'Items', value: 'paper', symbolName: 'list', labelHidden: true },
      ]);
      await settle(fixture);
      const [pages, items] = radios(fixture);
      expect(pages.querySelector('uni-symbol')?.getAttribute('aria-hidden')).toBe('true');
      expect(pages.querySelector('.label')?.textContent).toBe('Pages');
      // The symbol's ligature text is aria-hidden; the label is what is read.
      expect(items.querySelector('.label')).toBeNull();
      expect(items.textContent).toContain('Items');
      // Its label is the tooltip; an option that shows its label has none.
      expect(tipFor(items)).toBe('Items');
      expect(tipFor(pages)).toBeNull();
      // Visual only: the option's own text is already its name.
      expect(items.hasAttribute('aria-describedby')).toBe(false);
      expect(items.hasAttribute('aria-label')).toBe(false);
    });
  });

  it('falls back to filling the chosen option while there is nothing to measure', () => {
    // jsdom lays nothing out, which is the "not displayed" case.
    expect(thumb(fixture)).toBeNull();
    expect(group(fixture).classList.contains('unmeasured')).toBe(true);
    expect(emittedRuleFor(group(fixture))).toMatch(
      /\.unmeasured\.segment\.checked\{background-color/
    );
  });
});

/**
 * jsdom has no layout, so the thumb is exercised against stubbed geometry:
 * four 80px options side by side inside a 2px inset.
 */
describe('UniSegmentedControlComponent thumb', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let displayed = true;
  let cut: string[] = [];
  const restore: (() => void)[] = [];

  const stub = (name: string, get: (this: HTMLElement) => number) => {
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, name);
    Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get });
    restore.push(() =>
      original
        ? Object.defineProperty(HTMLElement.prototype, name, original)
        : delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name]
    );
  };
  const indexOf = (el: HTMLElement) =>
    Array.from(el.closest('[role="radiogroup"]')?.querySelectorAll('[role="radio"]') ?? []).indexOf(
      el
    );

  beforeEach(async () => {
    localStorage.clear();
    displayed = true;
    cut = [];
    stub('offsetWidth', function () {
      if (!displayed) return 0;
      return this.getAttribute('role') === 'radiogroup' ? 324 : 80;
    });
    stub('offsetLeft', function () {
      return this.getAttribute('role') === 'radio' ? 2 + indexOf(this) * 80 : 0;
    });
    stub('clientWidth', () => 60);
    stub('scrollWidth', function () {
      return cut.includes(this.textContent ?? '') ? 90 : 60;
    });

    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await settle(fixture);
  });

  afterEach(() => restore.splice(0).forEach((undo) => undo()));

  it('appears in place on first render, without a transition', () => {
    expect(thumb(fixture)?.style.transform).toBe('translateX(2px)');
    expect(thumb(fixture)?.style.width).toBe('80px');
    expect(thumb(fixture)?.style.transition).toBe('none');
    expect(group(fixture).classList.contains('unmeasured')).toBe(false);
  });

  it('slides when the value changes', async () => {
    host.value.set('tile');
    await settle(fixture);
    expect(thumb(fixture)?.style.transform).toBe('translateX(242px)');
    expect(thumb(fixture)?.style.transition).toBe('');
  });

  it('is one element across moves, so a second move retargets the first', async () => {
    const element = thumb(fixture);
    host.value.set('paper');
    await settle(fixture);
    host.value.set('tile');
    await settle(fixture);
    expect(thumb(fixture)).toBe(element);
  });

  it('snaps when the options change', async () => {
    host.value.set('tile');
    await settle(fixture);
    host.options.set([OPTIONS[3], OPTIONS[0]]);
    await settle(fixture);
    expect(thumb(fixture)?.style.transform).toBe('translateX(2px)');
    expect(thumb(fixture)?.style.transition).toBe('none');
  });

  it('clears when the value matches no option', async () => {
    host.options.set([OPTIONS[1], OPTIONS[3]]);
    await settle(fixture);
    expect(thumb(fixture)).toBeNull();
    expect(radios(fixture).some((radio) => radio.getAttribute('aria-checked') === 'true')).toBe(
      false
    );
  });

  it('does not play a move made while the control was not displayed', async () => {
    displayed = false;
    host.value.set('tile');
    await settle(fixture);
    expect(thumb(fixture)).toBeNull();

    displayed = true;
    host.value.set('paper');
    await settle(fixture);
    expect(thumb(fixture)?.style.transform).toBe('translateX(82px)');
    expect(thumb(fixture)?.style.transition).toBe('none');
  });

  it('gives a truncated label its full text as a tooltip', async () => {
    cut = ['On the paper'];
    host.options.set([...OPTIONS]);
    await settle(fixture);
    expect(radios(fixture).map(tipFor)).toEqual([null, 'On the paper', null, null]);

    // And drops it again once the label fits.
    cut = [];
    host.options.set([...OPTIONS]);
    await settle(fixture);
    expect(radios(fixture).map(tipFor)).toEqual([null, null, null, null]);
  });
});

/**
 * Read from the stylesheet text rather than `emittedRuleFor`: the transitions
 * sit inside a reduced-motion media query, and that helper reads style rules
 * only.
 */
describe('UniSegmentedControlComponent motion', () => {
  const render = (options: Record<string, unknown>, motion?: Motions) => {
    const theme = createTheme({
      id: 'Test',
      name: 'Test',
      colors: LightTheme.colors,
      components: { segmentedControl: { options } },
      ...(motion ? { motion } : {}),
    });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: UNI_THEMES, useValue: { Test: theme } }],
    });
    const fixture = TestBed.createComponent(UniSegmentedControlComponent);
    fixture.componentRef.setInput('label', 'Mode');
    fixture.componentRef.setInput('options', [{ label: 'A', value: 'a' }]);
    fixture.detectChanges();
    const track = Array.from(group(fixture).classList).find((name) => name.startsWith('css-'))!;
    return Array.from(document.querySelectorAll('style'))
      .map((style) => style.textContent ?? '')
      .filter((text) => text.includes(`.${track} `) || text.includes(`.${track}{`))
      .join('')
      .replace(/\s+/g, '');
  };
  const motionSafe = '@media\\(prefers-reduced-motion:no-preference\\)\\{';

  beforeEach(() => localStorage.clear());

  it('slides the thumb on the control token, only when motion is welcome', () => {
    expect(render({})).toMatch(
      new RegExp(
        `${motionSafe}[^{}]*\\.thumb\\{[^{}]*;transition:transform300msease,width300msease;`
      )
    );
  });

  it('turns the label with the thumb and tints a hovered option on snap', () => {
    expect(render({})).toMatch(
      new RegExp(
        `${motionSafe}[^{}]*\\.segment\\{[^{}]*;transition:color300msease,background-color120msease;`
      )
    );
  });

  it('has no transition outside the reduced-motion guard', () => {
    const unguarded = render({}).replace(new RegExp(`${motionSafe}[^{}]*\\{[^{}]*\\}\\}`, 'g'), '');
    expect(unguarded).not.toContain('transition');
  });

  it('follows a retimed token', () => {
    const rules = render({ motion: 'control' }, { control: { duration: 90, easing: 'linear' } });
    expect(rules).toContain('transform90mslinear');
    expect(rules).toContain('color90mslinear');
  });
});

@Component({
  imports: [UniSegmentedControlComponent, FormField],
  template: `<uni-segmented-control
    label="Theme"
    [options]="options"
    [formField]="settings.mode"
  />`,
})
class FormHost {
  readonly options: UniSegmentedControlOption<string>[] = [
    { label: 'Dark', value: 'dark' },
    { label: 'Light', value: 'light' },
  ];
  readonly model = signal<{ mode: string | null }>({ mode: 'light' });
  readonly settings = form(this.model, (path) => {
    required(path.mode);
  });
}

describe('uni-segmented-control bound with [formField]', () => {
  let fixture: ComponentFixture<FormHost>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FormHost] }).compileComponents();
    fixture = TestBed.createComponent(FormHost);
    fixture.detectChanges();
  });

  it('drives the choice from the field and writes interaction back', () => {
    expect(radios(fixture)[1].getAttribute('aria-checked')).toBe('true');

    radios(fixture)[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.model().mode).toBe('dark');
    expect(fixture.componentInstance.settings.mode().touched()).toBe(true);
  });

  it('syncs required() from the schema onto the group', () => {
    expect(group(fixture).getAttribute('aria-required')).toBe('true');
  });
});
