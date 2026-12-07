import{j as r}from"./jsx-runtime-BiSMUJou.js";import{w as d}from"./iframe-CdB3IFTz.js";import{I as s,s as i}from"./slide.component-X1VxKiGl.js";import{B as l}from"./button.component-vCjB5l-Z.js";import"./card.component-DH9M81g-.js";import"./sortableList.component-C88-RNrY.js";import"./icon-text-row.component-xXdXzatJ.js";import"./box.component-BQ_sz09I.js";import"./center.component-vFwPpC0H.js";import"./grid.component-Bqx2-W5k.js";import"./row.component-1s13kDxL.js";import"./stack.component-DCCK8j4v.js";import"./wrap.component-DO96UzXw.js";import"./modal.component-CuLBhZY3.js";import"./switch.component-Bo267JEj.js";import"./preload-helper-PPVm8Dsz.js";import"./theming-C-4kL9XF.js";import"./overlay.component-zXZHBgJA.js";import"./background.component-BQ5KfdZq.js";import"./text.component-BXZYoc1u.js";import"./image.component-DuADBQ7T.js";import"./shadow.style-C-vBnFbI.js";import"./padding.style-k3FT0osq.js";import"./index-Dku-pSd6.js";import"./index-C4M282gu.js";const O={title:"Typography/Icons",component:s},o=n=>r.jsx(s,{...n});o.args={name:i.IconKeys[0],height:48,width:48};const t=()=>{const[n,a]=d.useState(i.IconKeys),c=e=>i.IconKeys.filter(m=>m.toLowerCase().indexOf(e.toLowerCase())>-1),p=async e=>{await navigator.clipboard.writeText(e),alert(`Copied ${e} to clipboard.`)};return r.jsxs("div",{children:[r.jsx("input",{onChange:e=>a(c(e.target.value)),placeholder:"Filter Icons by Name"}),r.jsx("div",{children:n.map(e=>r.jsx(l,{buttonType:"icon",iconName:e,onClick:()=>p(e),children:e}))})]})};o.__docgenInfo={description:"",methods:[],displayName:"IconPlayground",props:{name:{required:!1,tsType:{name:"IconName"},description:""},color:{required:!1,tsType:{name:"ContentColorToken"},description:""},height:{required:!1,tsType:{name:"number"},description:""},width:{required:!1,tsType:{name:"number"},description:""}}};t.__docgenInfo={description:"",methods:[],displayName:"IconManifest"};const $=["IconPlayground","IconManifest"];o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:"(args: IconProps) => <Icon {...args} />",...o.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(): JSX.Element => {
  const [filteredIcons, setFilteredIcons] = useState<string[]>(IconKeys);
  const Filter = (filter: string): string[] => {
    return IconKeys.filter((name: string) => name.toLowerCase().indexOf(filter.toLowerCase()) > -1);
  };
  const copyToClipboard = async (iconName: string): Promise<void> => {
    await navigator.clipboard.writeText(iconName);
    alert(\`Copied \${iconName} to clipboard.\`);
  };
  return <div>
      <input onChange={(e): void => setFilteredIcons(Filter(e.target.value))} placeholder="Filter Icons by Name" />
      <div>
        {filteredIcons.map(iconName => {
        return <Button buttonType="icon" iconName={iconName as IconName} onClick={(): Promise<void> => copyToClipboard(iconName)}>
              {iconName}
            </Button>;
      })}
      </div>
    </div>;
}`,...t.parameters?.docs?.source}}};export{t as IconManifest,o as IconPlayground,$ as __namedExportsOrder,O as default};
