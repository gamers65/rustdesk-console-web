import VersionPicker from './VersionPicker';
import React, { useEffect, useState } from 'react';
import { request } from '@umijs/max';
import { Alert, App, Button, Checkbox, Col, Descriptions, Divider, Form, Image, Input, Modal, Popconfirm, Row, Select, Space, Spin, Tag, Typography, Upload } from 'antd';
import { CopyOutlined, EditOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';

type Profile = {
 id:string; name:string; strategy:string; app:string; artwork:string; settings:boolean; install:boolean;
 direction:string; mobile:boolean; targets:string[]; files:string[]; revision:string;
 options:Record<string,any>|null;
};
type Model={profiles:Profile[]; strategies:{name:string;guid:string}[]};
type Props={open:boolean;onClose:()=>void;manual:()=>void;created:()=>void};
const base='/api/custom-client/profiles';
const images=['icon.ico','icon.png','logo.png','logo_light.png','logo_dark.png'];
const dirs=[{value:'both',label:'Оба направления'},{value:'incoming',label:'Только входящие'},{value:'outgoing',label:'Только исходящие'}];
const systems:Record<string,string>={windows:'Windows',android:'Android',macos:'macOS'};
function Artwork({id,edit}:{id:string;edit?:(key:string)=>void}){
 const [src,setSrc]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false);
 const {message}=App.useApp();
 useEffect(()=>{
  let live=true;
  setSrc({});
  if(id) images.forEach(file=>request<{src:string}>(base+'/art/'+id+'/'+file,{skipErrorHandler:true}).then(data=>{
   if(live)setSrc(prev=>({...prev,[file]:data.src}));
  }).catch(()=>{}));
  return ()=>{live=false};
 },[id]);
 return <Spin spinning={busy}><Row gutter={[8,8]}>{images.map(file=><Col key={file} flex="1 1 98px">
  <div style={{textAlign:'center',padding:8,borderRadius:8,border:'1px solid #8884'}}>
    <div style={{height:52,display:'grid',placeItems:'center'}}>{src[file]?<Image width={46} height={46} style={{objectFit:'contain'}} src={src[file]} alt={file}/>: '—'}</div>
    <Typography.Text type="secondary" style={{fontSize:12}}>{file}</Typography.Text>
    {edit&&<div><Upload disabled={busy} showUploadList={false} accept={file.endsWith('ico')?'.ico':'.png'} beforeUpload={async f=>{
     if(f.size>2097152){message.error('Максимальный размер файла — 2 МБ');return false;}
     const data=new FormData();data.append('artwork',id||'');data.append('file',f);
     setBusy(true);
     try{const r=await request<{artwork:string}>(base+'/art/'+file,{method:'POST',data});edit(r.artwork);}
     catch{message.error('Не удалось загрузить '+file)}finally{setBusy(false)}
     return false;
    }}><Button size="small" type="link">{src[file]?'Заменить':'Загрузить'}</Button></Upload></div>}
  </div>
 </Col>)}</Row></Spin>
}
export default function ProfilePicker({open,onClose,manual,created}:Props){
 const {message}=App.useApp();
 const [model,setModel]=useState<Model>({profiles:[],strategies:[]});
 const [id,select]=useState<string>();
 const [rustdeskVersion,setVersion]=useState('latest');
 const [target,setTarget]=useState('windows/x86_64');
 const [editing,setEditing]=useState<string>();
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [form]=Form.useForm();
 const art=Form.useWatch('artwork',form);
 const current=model.profiles.find(p=>p.id===id);
 const strategies=model.strategies.map(s=>({label:s.name,value:s.guid}));
 const reload=async(next?:string)=>{
  const data=await request<Model>(base,{skipErrorHandler:true});
  setModel(data);select(next);setTarget('windows/x86_64');setError('');
 };
 useEffect(()=>{if(open){setVersion('latest');setEditing(undefined);select(undefined);setBusy(true);reload().catch(()=>setError('Профили недоступны. Можно создать сборку вручную.')).finally(()=>setBusy(false))}},[open]);
 const edit=(kind:string)=>{
  const p=kind==='new'?undefined:current;
  form.resetFields();
  form.setFieldsValue({name:p?p.name+(kind==='copy'?' — копия':''):'',app:p?.app||'',strategy:p?.strategy,
    artwork:p?.artwork||'',settings:p?.settings??true,install:p?.install??true,mobile:p?.mobile??false,direction:p?.direction||'both'});
  setEditing(kind==='edit'?p?.id:'new');
 };
 const run=async(action:()=>Promise<void>)=>{
  setBusy(true);setError('');
  try{await action()}catch(e:any){setError(e?.data?.message?.toString()||'Не удалось выполнить операцию. Проверьте профиль и обновите список.')}finally{setBusy(false)}
 };
 const options=current?.options;
 const os=target.split('/')[0];
 const targets=current?.targets||[];
 const save=async()=>{
  const data=await form.validateFields();
  await run(async()=>{const r=await request<Profile>(base+'/'+editing,{method:'PUT',data});await reload(r.id);setEditing(undefined);message.success('Профиль сохранён');});
 };
 return <Modal title={editing?'Настройки профиля':'Сборка клиента'} width={760} open={open} onCancel={onClose} destroyOnHidden footer={
   editing?<Space><Button onClick={()=>{setEditing(undefined);setError('')}}>Назад</Button><Button type="primary" loading={busy} onClick={save}>Сохранить</Button></Space>:
   <div style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
    <Button type="link" onClick={manual}>Настроить вручную</Button>
    <Space><Button onClick={onClose}>Отмена</Button>
     <Button type="primary" loading={busy} disabled={!options||current?.files.length!==5||!targets.includes(target)} onClick={()=>run(async()=>{
      if(!current)return;
      await request(base+'/'+current.id+'/build',{method:'POST',data:{target,revision:current.revision,rustdeskVersion}});
      message.success('Сборка запущена');created();
     })}>Запустить сборку</Button></Space></div>}>
   {error&&<Alert type="warning" message={error} showIcon style={{marginBottom:12}}/>}
   <div style={{maxHeight:'66vh',overflowY:'auto',paddingRight:8}}>
   <Form form={form} layout="vertical" style={{display:editing?'block':'none'}}>
    <Row gutter={16}><Col span={12}><Form.Item name="name" label="Название профиля" rules={[{required:true,max:90}]}><Input/></Form.Item></Col>
    <Col span={12}><Form.Item name="app" label="Название клиента" rules={[{required:true,pattern:/^[A-Za-z0-9][A-Za-z0-9_-]{1,48}$/}]}><Input/></Form.Item></Col></Row>
    <Form.Item name="strategy" label="Стратегия" rules={[{required:true}]}><Select options={strategies} showSearch optionFilterProp="label"/></Form.Item>
    <Form.Item name="direction" label="Подключения"><Select options={dirs}/></Form.Item>
    <Space wrap>{[['settings','Настройки'],['install','Установка'],['mobile','Android и macOS']].map(([key,title])=><Form.Item key={key} name={key} valuePropName="checked"><Checkbox>{title}</Checkbox></Form.Item>)}</Space>
    <Form.Item name="artwork" hidden><Input/></Form.Item>
    {editing&&<Artwork id={art} edit={value=>form.setFieldValue('artwork',value)}/>}
    <Typography.Paragraph type="secondary">Загрузите пять изображений. Изменения копии не затронут исходный профиль.</Typography.Paragraph>
   </Form>
   {!editing&&<Spin spinning={busy}>
    <Space.Compact style={{width:'100%',marginBlock:12}}>
     <Select style={{flex:1,minWidth:0}} placeholder="Выберите профиль клиента" value={id} showSearch optionFilterProp="label" options={model.profiles.map(p=>({value:p.id,label:p.name}))} onChange={v=>{select(v);setTarget('windows/x86_64');setError('')}}/>
     <Button icon={<PlusOutlined/>} onClick={()=>edit('new')}>Новый</Button>
    </Space.Compact>
    {current&&<>
     <Space wrap><Typography.Text strong>{current.app}</Typography.Text>
      <Tag>{dirs.find(d=>d.value===current.direction)?.label}</Tag><Tag>Настройки {current.settings?'вкл.':'выкл.'}</Tag><Tag>Установка {current.install?'вкл.':'выкл.'}</Tag></Space>
     <div style={{marginBlock:12}}><Artwork id={current.artwork}/></div>
     <Form.Item label="Версия RustDesk"><VersionPicker value={rustdeskVersion} onChange={setVersion}/></Form.Item>
     <Row gutter={12}><Col span={12}><Form.Item label="Платформа"><Select value={os} options={[...new Set(targets.map(t=>t.split('/')[0]))].map(value=>({value,label:systems[value]}))} onChange={v=>setTarget(targets.find(t=>t.startsWith(v+'/'))!)}/></Form.Item></Col>
     <Col span={12}><Form.Item label="Архитектура"><Select value={target} onChange={setTarget} options={targets.filter(t=>t.startsWith(os+'/')).map(value=>({value,label:value.split('/')[1]}))}/></Form.Item></Col></Row>
     <Typography.Text>Стратегия · {strategies.find(s=>s.value===current.strategy)?.label||'удалена'}</Typography.Text>
     {options?<details style={{marginBlock:10}}><summary style={{cursor:'pointer'}}>Параметры подключения и разрешения</summary>
      <Descriptions column={1} size="small" bordered items={Object.entries({...options['override-settings'],...options['default-settings']}).map(([key,val])=>({key,label:key,children:String(val)}))}/></details>:<Alert message="Выберите существующую стратегию" type="warning"/>}
     <Divider style={{marginBlock:12}}/>
     <Space wrap><Button icon={<EditOutlined/>} onClick={()=>edit('edit')}>Изменить</Button><Button icon={<CopyOutlined/>} onClick={()=>edit('copy')}>Копировать</Button>
      <Popconfirm title="Удалить профиль? Стратегия и сборки сохранятся." onConfirm={()=>run(async()=>{await request(base+'/'+id,{method:'DELETE'});await reload()})}><Button danger type="text" icon={<DeleteOutlined/>}>Удалить</Button></Popconfirm></Space>
    </>}
   </Spin>}
   </div>
 </Modal>
}
