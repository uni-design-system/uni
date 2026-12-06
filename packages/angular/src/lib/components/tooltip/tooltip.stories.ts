import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import type { Placement } from '../../cdk';
import { UniButtonComponent } from '../button/button.component';
import { UniRowDirective, UniStackDirective } from '../layout';
import { UniTextDirective } from '../text';
import { UniTooltipDirective } from './tooltip.directive';
import type { UniTooltipRole } from './tooltip.model';

/** The directive's inputs under the names a template binds them by. */
interface StoryType {
  label: string;
  tooltipPlacement: Placement;
  tooltipDelay: number;
  tooltipDisabled: boolean;
  tooltipRole: UniTooltipRole;
}

const meta: Meta<StoryType> = {
  title: 'Components/Feedback/Tooltip',
  component: UniTooltipDirective as never,
  decorators: [
    moduleMetadata({
      imports: [
        UniTooltipDirective,
        UniTextDirective,
        UniButtonComponent,
        UniRowDirective,
        UniStackDirective,
      ],
    }),
  ],
  argTypes: {
    label: {
      control: 'text',
      description:
        'The text, given as the value of the `uni-tooltip` attribute: `uni-tooltip="Save draft"`.',
    },
    tooltipPlacement: {
      control: 'select',
      options: [
        'top',
        'top-start',
        'top-end',
        'bottom',
        'bottom-start',
        'bottom-end',
        'left',
        'left-start',
        'left-end',
        'right',
        'right-start',
        'right-end',
      ],
      description:
        "Side of the element the bubble opens on. It flips at the viewport's edge. Default: 'top'",
    },
    tooltipDelay: {
      control: 'number',
      description:
        'Milliseconds the pointer must rest before the bubble shows. Keyboard focus shows it at once. Default: 500',
    },
    tooltipDisabled: {
      control: 'boolean',
      description:
        'Turn the tooltip off without removing the attribute: nothing shows, and the element is no longer described or named by it. Default: false',
    },
    tooltipRole: {
      control: 'select',
      options: ['description', 'label', 'none'],
      description:
        "What the text is to the element for assistive technology: its `description`, its `label` (an icon-only button with no other name), or `none` when the element already says the same words. Default: 'description'",
    },
  },
};

export default meta;
type Story = StoryObj<StoryType>;

export const Primary: Story = {
  args: {
    label: 'Saves without publishing',
    tooltipPlacement: 'top',
    tooltipDelay: 500,
    tooltipDisabled: false,
    tooltipRole: 'description',
  },
  render: (args) => ({
    props: args,
    template: `
      <button
        text-button
        [uni-tooltip]="label"
        [tooltipPlacement]="tooltipPlacement"
        [tooltipDelay]="tooltipDelay"
        [tooltipDisabled]="tooltipDisabled"
        [tooltipRole]="tooltipRole"
      >Save draft</button>
    `,
  }),
};

/**
 * `tooltipInline` marks a phrase in running text with a dotted underline. The
 * phrase is not a control, so it is given a tab stop, and a tap toggles the
 * bubble.
 */
export const InlineText: Story = {
  render: () => ({
    template: `
      <span uni-text>
        Revenue is shown
        <span uni-tooltip="After returns and discounts" tooltipInline tooltipPlacement="bottom">net</span>
        for the period.
      </span>
    `,
  }),
};

/**
 * The attribute goes on the control itself, so a row of buttons stays a row of
 * buttons: each is still the direct child of its layout.
 */
export const InALayout: Story = {
  render: () => ({
    template: `
      <div row-layout gap="sm">
        <button text-button variant="secondary" uni-tooltip="Undo the last change">Undo</button>
        <button text-button variant="secondary" uni-tooltip="Redo the change you undid">Redo</button>
        <button text-button uni-tooltip="Saves without publishing">Save draft</button>
      </div>
    `,
  }),
};

/**
 * `description` adds to the control's name. `label` is the name, for a control
 * with no other. `none` is for sighted users only, when the control already
 * says the same words.
 */
export const Roles: Story = {
  render: () => ({
    template: `
      <div stack-layout gap="sm">
        <div row-layout gap="sm" alignItems="center">
          <button text-button uni-tooltip="Saves without publishing">Save draft</button>
          <span uni-text="caption">description: read after the name</span>
        </div>
        <div row-layout gap="sm" alignItems="center">
          <button text-button uni-tooltip="Delete" tooltipRole="label">×</button>
          <span uni-text="caption">label: the tooltip is the name</span>
        </div>
        <div row-layout gap="sm" alignItems="center">
          <button text-button uni-tooltip="Quarterly report" tooltipRole="none">Quarterly report</button>
          <span uni-text="caption">none: the button already says it</span>
        </div>
      </div>
    `,
  }),
};
