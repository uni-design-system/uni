import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UniTooltipComponent } from './tooltip.component';

@Component({
  imports: [UniTooltipComponent],
  template: `<uni-tooltip label="Expand"><button type="button">go</button></uni-tooltip>`,
})
class InteractiveHost {}

/**
 * The wrapper is deprecated in favor of `[uni-tooltip]` and runs on the same
 * controller, whose behavior `tooltip.directive.spec.ts` covers. These guard
 * what is the wrapper's own: its inputs, and that existing markup keeps working.
 */
describe('UniTooltipComponent', () => {
  let fixture: ComponentFixture<UniTooltipComponent>;

  const tip = () => document.getElementById(fixture.componentInstance.tooltipId);
  const described = (target: Element) =>
    (target.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UniTooltipComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(UniTooltipComponent);
    fixture.componentRef.setInput('label', 'More info');
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    fixture.destroy();
    fixture.nativeElement.remove();
  });

  it('describes the host once rendered, and makes it reachable by keyboard', () => {
    const host: HTMLElement = fixture.nativeElement;
    expect(described(host)).toEqual(['More info']);
    // No focusable content projected: host joins the tab order
    expect(host.getAttribute('tabindex')).toBe('0');
  });

  it('shows the bubble as a popover with tooltip semantics', () => {
    expect(tip()).toBeNull();
    fixture.componentInstance.showTooltip();
    expect(tip()?.getAttribute('popover')).toBe('manual');
    expect(tip()?.getAttribute('role')).toBe('tooltip');
    expect(tip()?.textContent).toBe('More info');
  });

  it('shows nothing and describes nothing while disabled, and resumes when enabled', async () => {
    const host: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.hasAttribute('aria-describedby')).toBe(false);
    host.click();
    expect(tip()).toBeNull();

    fixture.componentRef.setInput('disabled', false);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(described(host)).toEqual(['More info']);
    host.click();
    expect(tip()?.getAttribute('fade')).toBe('in');
  });

  it('keeps tap-to-toggle on a non-interactive host', () => {
    const host: HTMLElement = fixture.nativeElement;
    host.click();
    expect(tip()?.getAttribute('fade')).toBe('in');
    host.click();
    expect(tip()?.getAttribute('fade')).toBe('out');
  });

  it('describes a wrapped control, and hides instead of toggling when it is activated', async () => {
    const hostFixture = TestBed.createComponent(InteractiveHost);
    document.body.appendChild(hostFixture.nativeElement);
    hostFixture.detectChanges();
    await hostFixture.whenStable();
    const tooltip: UniTooltipComponent = hostFixture.debugElement.query(
      (node) => node.componentInstance instanceof UniTooltipComponent
    ).componentInstance;
    const button = (hostFixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(described(button)).toEqual(['Expand']);

    tooltip.showTooltip();
    const bubble = document.getElementById(tooltip.tooltipId)!;
    expect(bubble.getAttribute('fade')).toBe('in');
    button.click();
    expect(bubble.getAttribute('fade')).toBe('out');

    hostFixture.destroy();
    hostFixture.nativeElement.remove();
  });
});
