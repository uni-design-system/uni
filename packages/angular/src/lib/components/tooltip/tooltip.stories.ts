import { argsToTemplate, Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { UniTextDirective } from '../text';
import { UniTooltipComponent as Tooltip } from './tooltip.component';

type StoryType = Tooltip;

const meta: Meta<StoryType> = {
  title: 'Components/Feedback/Tooltip',
  component: Tooltip,
  decorators: [
    moduleMetadata({
      imports: [UniTextDirective],
    }),
  ],
  argTypes: {
    disabled: {
      control: 'boolean',
      description:
        'Turn the tooltip off without unwrapping its content: nothing shows and the wrapped control is not described by the bubble. For a tooltip that applies only some of the time, such as the full text of a label while it is truncated. Default: false',
    },
  },
  render: (args) => {
    const { ...props } = args;
    return {
      props,
      template: `
        <span uni-text>Here is some text with a <uni-tooltip ${argsToTemplate(props)}>tooltip</uni-tooltip> in the middle.
        </span>
      `,
    };
  },
};

export default meta;
type Story = StoryObj<StoryType>;

export const Primary: Story = {
  args: {
    label: 'Bottom-start tooltip',
    placement: 'bottom-start',
    inlineText: true,
    disabled: false,
  },
};
