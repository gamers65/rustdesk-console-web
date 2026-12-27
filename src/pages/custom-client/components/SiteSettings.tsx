import React, { useState } from 'react';
import { request, useAccess } from '@umijs/max';
import { App, Button, Card, Input, Modal, Popconfirm, Space, Table, Typography } from 'antd';
import { GlobalOutlined } from '@ant-design/icons';

const api = '/api/custom-client/releases/site/admin/';
const links = { RDESK: 'https://itdistr.ru/rdesk/', SPP: 'https://itdistr.ru/rdesk/spp/' };
type Area = keyof typeof links;
type Row = { key: string; label: string; today: number; week: number; month: number; active: boolean };
function PasswordCard({ area }: { area: Area }) {
  const { message } = App.useApp();
  const [value,setValue] = useState('');
  const [busy,setBusy] = useState(false);
  const generate = () => setValue(Array.from(crypto.getRandomValues(new Uint8Array(24)),
    b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[b % 64]).join(''));
  const save = async () => {
    setBusy(true);
    try {
      await request(api + area, {method:'POST',data:{password:value},skipErrorHandler:true});
      setValue('');
      message.success('Пароль ' + area + ' изменён. Прежние сеансы этого раздела завершены.');
    } catch { message.error('Не удалось сохранить. Укажите новый пароль, отличный от обоих текущих, и проверьте доступ к панели.'); }
    finally { setBusy(false); }
  };
  return <Card size="small" title={area}>
    <Space direction="vertical" style={{width:'100%'}}>
      <Typography.Text copyable={{text:links[area]}}><a href={links[area]} target="_blank" rel="noreferrer">{links[area]}</a></Typography.Text>
      <Input.Password autoComplete="new-password" placeholder="Новый пароль" value={value}
        disabled={busy} onChange={e=>setValue(e.target.value)} />
      <Space wrap>
        <Button onClick={generate} disabled={busy}>Сгенерировать</Button>
        {value && <Typography.Text copyable={{text:value}}>Копировать пароль</Typography.Text>}
        <Popconfirm title={'Сменить пароль ' + area + '?'} description="Сохраните новый пароль у себя. Повторно посмотреть его нельзя."
          onConfirm={save} okText="Сменить" cancelText="Отмена">
          <Button type="primary" loading={busy} disabled={Array.from(value.trim()).length<12 || new TextEncoder().encode(value).length>64 || value.trim()!==value}>Сохранить</Button>
        </Popconfirm>
      </Space>
    </Space>
  </Card>;
}
export default function SiteSettings() {
  const { canAdmin } = useAccess();
  const [open,setOpen]=useState(false);
  const [rows,setRows]=useState<Row[]>([]);
  const [loading,setLoading]=useState(false);
  const [failed,setFailed]=useState(false);
  if (!canAdmin) return null;
  const refresh = async () => {
    setLoading(true); setFailed(false);
    try { const r=await request(api+'stats');setRows(r.rows); }
    catch { setRows([]);setFailed(true); }
    finally { setLoading(false); }
  };
  return <>
    <Button icon={<GlobalOutlined />} onClick={()=>{setOpen(true);void refresh();}}>Настройки сайта</Button>
    <Modal title="Настройки сайта" open={open} width={850} footer={null} onCancel={()=>setOpen(false)} maskClosable={false}>
      {open && <Space direction="vertical" size="middle" style={{width:'100%'}}>
        <Typography.Text type="secondary">Пароль действует для всех файлов своего раздела. Вход на 30 минут. Новый пароль — от 12 символов до 64 байт, без пробелов по краям.</Typography.Text>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(320px,100%),1fr))',gap:12}}>
          <PasswordCard area="RDESK"/><PasswordCard area="SPP"/>
        </div>
        <Space><strong>Скачивания с сайта</strong><Button size="small" loading={loading} onClick={refresh}>Обновить</Button></Space>
        <Table<Row> size="small" loading={loading} dataSource={rows} pagination={{pageSize:8,hideOnSinglePage:true}} scroll={{x:570}}
          locale={{emptyText:failed?'Не удалось получить статистику':'Публикаций пока нет'}}
          columns={[{title:'Установщик',dataIndex:'label',render:(v,r)=><>{v}{!r.active && ' · снят'}</>},
          {title:'Сегодня',dataIndex:'today',align:'right'},{title:'7 дней',dataIndex:'week',align:'right'},{title:'30 дней',dataIndex:'month',align:'right'}]}/>
        <Typography.Text type="secondary">По московскому времени, включая сегодня. Учитываются полные выдачи файлов порталом, включая повторные скачивания.</Typography.Text>
      </Space>}
    </Modal>
  </>;
}

