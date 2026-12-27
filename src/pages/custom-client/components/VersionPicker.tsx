import React from 'react';
import { request } from '@umijs/max';
import { Select, Typography } from 'antd';

export function versionSupported(os:string, arch:string) {
  return ['windows/x86_64','android/aarch64','android/armv7','android/x86_64','macos/aarch64','macos/x86_64'].includes(os+'/'+arch);
}

type Catalog = { latest:string; versions:string[]; stale:boolean };
export default function VersionPicker({value='latest',onChange}:{value?:string;onChange?:(v:string)=>void}) {
  const [catalog,setCatalog]=React.useState<Catalog>();
  React.useEffect(()=>{
    let mounted=true;
    request<Catalog>('/api/custom-client/profiles/versions',{skipErrorHandler:true})
      .then(data=>{if(mounted)setCatalog(data)})
      .catch(()=>{if(mounted)setCatalog({latest:'',versions:['1.5.5'],stale:true})});
    return ()=>{mounted=false};
  },[]);
  const latest=catalog?.latest;
  const version=value==='latest'?latest:value;
  return <div>
    <Select style={{width:'100%'}} value={value} onChange={onChange} loading={!catalog}
      showSearch optionFilterProp="label" options={[
        {value:'latest',label:'Последняя стабильная'+(latest?' ('+latest+')':''),disabled:catalog?.stale},
        ...(catalog?.versions??[]).map(v=>({value:v,label:v}))
      ]}/>
    {catalog?.stale && <Typography.Text type="warning">GitHub недоступен. Выберите конкретную версию.</Typography.Text>}
    {version && version!=='1.5.5' && <Typography.Text type="secondary">Совместимость этой версии с генератором нужно проверить на тестовой сборке.</Typography.Text>}
  </div>;
}
