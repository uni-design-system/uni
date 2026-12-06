import { Component, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { argsToTemplate, Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { UniSegmentedControlComponent } from './segmented-control.component';
import type { UniSegmentedControlOption } from './segmented-control.model';
import { UniButtonComponent } from '../button/button.component';
import { UniInputComponent } from '../input/input.component';
import { UniBoxDirective, UniRowDirective, UniStackDirective } from '../layout';
import { UniTextDirective } from '../text/text.directive';

const APPEARANCE: UniSegmentedControlOption<string>[] = [
  { label: 'Dark', value: 'dark' },
  { label: 'Light', value: 'light' },
  { label: 'System', value: 'system' },
];

const BACKGROUND: UniSegmentedControlOption<string>[] = [
  { label: 'Photo', value: 'photo' },
  { label: 'On the paper', value: 'paper' },
  { label: 'Fade in', value: 'fade' },
];

/**
 * Host for the Signal Forms story. `form()` calls `inject()`, so it has to be
 * built inside a component: a story's `render` function is not an injection
 * context.
 */
@Component({
  selector: 'segmented-control-form-demo',
  imports: [UniSegmentedControlComponent, FormField, UniBoxDirective, UniStackDirective],
  template: `
    <div stack-layout gap="md">
      <uni-segmented-control
        label="Appearance"
        [options]="options"
        [formField]="settings.appearance"
      />
      <div box-layout>
        <p>Model: {{ model().appearance ?? 'null' }}</p>
        <p>Touched: {{ settings.appearance().touched() }}</p>
        <p>Valid: {{ settings.appearance().valid() }}</p>
      </div>
    </div>
  `,
})
class SegmentedControlFormDemo {
  readonly options = APPEARANCE;
  readonly model = signal<{ appearance: string | null }>({ appearance: null });
  readonly settings = form(this.model, (path) => {
    required(path.appearance);
  });
}

type StoryType = UniSegmentedControlComponent<string>;

const meta: Meta<StoryType> = {
  title: 'Components/Forms/Segmented Control',
  component: UniSegmentedControlComponent,
  decorators: [
    moduleMetadata({
      imports: [
        UniStackDirective,
        UniRowDirective,
        UniBoxDirective,
        UniTextDirective,
        UniButtonComponent,
        UniInputComponent,
      ],
    }),
  ],
  render: (args) => ({
    props: { ...args },
    template: `<uni-segmented-control ${argsToTemplate(args)}></uni-segmented-control>`,
  }),
  argTypes: {
    label: {
      control: 'text',
      description:
        'The question the options answer. Required: it names the radio group, and is drawn above the track.',
    },
    labelHidden: {
      control: 'boolean',
      description:
        'Keep `label` as the accessible name without drawing it, for a control whose question is already on screen beside it. Default: false',
    },
    options: {
      control: 'object',
      description:
        'The choices, as `Option<T>` (`label`, `value`, optional `disabled`) plus an optional `symbolName` and `labelHidden` for a symbol-only option. Meant for two to about six options.',
    },
    value: {
      control: 'text',
      description:
        'The chosen option’s value, or `null` while nothing is chosen. Two-way bindable; a value matching no option shows nothing chosen.',
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description:
        "Track height from the theme's `segmentedControl` sizes block. `sm` and `md` match the text button, `lg` matches `uni-input`. Default: 'lg'",
    },
    fullWidth: {
      control: 'boolean',
      description: 'Fill the container, with every option the same width. Default: false',
    },
    disabled: {
      control: 'boolean',
      description: 'Disable every option. A single option is disabled on the option itself.',
    },
    variant: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<StoryType>;

export const Default: Story = {
  args: {
    label: 'Appearance',
    options: APPEARANCE,
    value: 'light',
    size: 'lg',
    fullWidth: false,
    labelHidden: false,
    disabled: false,
  },
};

/**
 * `sm` and `md` are the text button's heights at the same size, and `lg` is the
 * input's, so the control shares a row with either.
 */
export const Sizes: Story = {
  render: () => ({
    props: { options: APPEARANCE },
    template: `
      <div stack-layout gap="md">
        <div row-layout gap="sm" alignItems="center">
          <uni-segmented-control label="Small" labelHidden size="sm" [options]="options" value="dark" />
          <button text-button size="sm">Apply</button>
        </div>
        <div row-layout gap="sm" alignItems="center">
          <uni-segmented-control label="Medium" labelHidden size="md" [options]="options" value="light" />
          <button text-button size="md">Apply</button>
        </div>
        <div row-layout gap="sm" alignItems="center">
          <uni-segmented-control label="Large" labelHidden size="lg" [options]="options" value="system" />
          <uni-input label="Name" />
        </div>
      </div>
    `,
  }),
};

/** `fullWidth` fills the container and gives every option the same width. */
export const FullWidth: Story = {
  render: () => ({
    props: { options: BACKGROUND },
    template: `
      <div box-layout width="420px">
        <uni-segmented-control label="Background" fullWidth [options]="options" value="paper" />
      </div>
    `,
  }),
};

/**
 * The track never wraps or scrolls. When it cannot fit, labels are cut with an
 * ellipsis and carry their full text as a tooltip.
 */
export const Truncation: Story = {
  render: () => ({
    props: {
      options: [
        { label: 'Photograph behind', value: 'photo' },
        { label: 'Printed on the paper', value: 'paper' },
        { label: 'Fade in from white', value: 'fade' },
      ],
    },
    template: `
      <div box-layout width="240px">
        <uni-segmented-control label="Background" [options]="options" value="paper" />
      </div>
    `,
  }),
};

/**
 * `symbolName` draws a leading symbol. Add `labelHidden` on the option for a
 * symbol-only segment: its label is still required, as the accessible name and
 * the tooltip.
 */
export const Symbols: Story = {
  render: () => ({
    props: {
      withLabels: [
        { label: 'Pages', value: 'pages', symbolName: 'description' },
        { label: 'Items', value: 'items', symbolName: 'format_list_bulleted' },
      ],
      symbolOnly: [
        { label: 'Align left', value: 'left', symbolName: 'format_align_left', labelHidden: true },
        {
          label: 'Align center',
          value: 'center',
          symbolName: 'format_align_center',
          labelHidden: true,
        },
        {
          label: 'Align right',
          value: 'right',
          symbolName: 'format_align_right',
          labelHidden: true,
        },
      ],
    },
    template: `
      <div stack-layout gap="md">
        <uni-segmented-control label="Navigator" [options]="withLabels" value="pages" />
        <uni-segmented-control label="Alignment" [options]="symbolOnly" value="center" />
      </div>
    `,
  }),
};

/** One option disabled, and the whole control disabled. Neither changes the control's size. */
export const Disabled: Story = {
  render: () => ({
    props: {
      oneDisabled: [
        { label: 'Photo', value: 'photo' },
        { label: 'On the paper', value: 'paper', disabled: true },
        { label: 'Fade in', value: 'fade' },
      ],
      options: BACKGROUND,
    },
    template: `
      <div stack-layout gap="md">
        <uni-segmented-control label="One option disabled" [options]="oneDisabled" value="photo" />
        <uni-segmented-control label="Control disabled" [options]="options" value="paper" [disabled]="true" />
      </div>
    `,
  }),
};

/**
 * A control whose question is already on screen. `labelHidden` keeps the string
 * in the DOM for assistive technology without drawing it twice.
 */
export const HiddenLabel: Story = {
  render: () => ({
    props: { options: APPEARANCE },
    template: `
      <div row-layout gap="md" alignItems="center">
        <span uni-text="body-2-long">Appearance</span>
        <uni-segmented-control label="Appearance" labelHidden size="md" [options]="options" value="system" />
      </div>
    `,
  }),
};

/**
 * A real Signal Forms binding: the control implements `FormValueControl`, so
 * `[formField]` drives `value`, `disabled`, `touched`, `invalid` and `required`
 * from the field and writes the choice back to the model. The model starts at
 * `null`, so nothing is chosen until the user picks.
 */
export const FormSignals: Story = {
  render: () => ({
    moduleMetadata: { imports: [SegmentedControlFormDemo] },
    template: `<segmented-control-form-demo />`,
  }),
};
