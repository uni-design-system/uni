import{j as t}from"./jsx-runtime-BiSMUJou.js";import"./background.component-BQ5KfdZq.js";import{T as s}from"./text.component-BXZYoc1u.js";import"./slide.component-X1VxKiGl.js";import"./iframe-CdB3IFTz.js";import"./image.component-DuADBQ7T.js";import"./overlay.component-zXZHBgJA.js";import"./theming-C-4kL9XF.js";import{C as m}from"./card.component-DH9M81g-.js";import{S as e}from"./stack.component-DCCK8j4v.js";import"./preload-helper-PPVm8Dsz.js";import"./padding.style-k3FT0osq.js";import"./shadow.style-C-vBnFbI.js";import"./box.component-BQ_sz09I.js";const j={title:"Components/Layout/Stack",component:e,tags:["layout"],parameters:{docs:{description:{component:"`Stack` groups elements in a vertical arrangement with a uniform space between them. It is a `Box` with column presets, so every `Box` prop is available to it."}}}},r={args:{gap:"lg"},render:o=>t.jsx(e,{...o,children:[1,2,3,4,5].map(a=>t.jsx(m,{children:t.jsxs(s,{children:["Card ",a]})},a))})},y=["StackedCards"];r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    gap: 'lg'
  },
  render: args => <Stack {...args}>
      {[1, 2, 3, 4, 5].map(n => <Card key={n}>
          <Text>Card {n}</Text>
        </Card>)}
    </Stack>
}`,...r.parameters?.docs?.source}}};export{r as StackedCards,y as __namedExportsOrder,j as default};
