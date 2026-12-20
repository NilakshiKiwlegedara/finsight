import { useEffect, useState } from 'react'
import { Button, Card, DatePicker, Form, InputNumber, Modal, Space, Input, Progress, Popconfirm, Select } from 'antd'
import dayjs from 'dayjs'
import { calculatePlan, localDay, type Plan } from '../../utils/allowance'
import { formatCurrency, formatDate } from '../../utils/format'

import { api } from '../../services/api'

type SavedPlan = Plan & { target: number; goal: string; balanceSource: "MONTH" | "ALL_TIME" | "CUSTOM"; customBalance: number | null }

export default function AllowancePlanner({ monthly, allTime }: { monthly: number; allTime: number }) {
  const [plan, setPlan] = useState<SavedPlan | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)
  const [today, setToday] = useState(() => localDay())
  useEffect(() => {
    const controller = new AbortController()
    api.get<SavedPlan>('/api/allowance', { signal: controller.signal })
      .then(({data, status}) => { if (!controller.signal.aborted) setPlan(status === 204 ? null : data) })
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    const timer = window.setInterval(() => setToday(localDay()), 30000)
    return () => { controller.abort(); window.clearInterval(timer) }
  }, [])
  const source = plan ? plan.balanceSource ?? 'ALL_TIME' : 'MONTH'
  const balance = source === 'MONTH' ? monthly : source === 'CUSTOM' ? plan?.customBalance ?? 0 : allTime
  const result = plan && calculatePlan(balance, plan, today)
  async function save(value: SavedPlan | null) {
    setSaving(true)
    try {
      if (value) await api.put('/api/allowance', value)
      else await api.delete('/api/allowance')
      setPlan(value)
      setOpen(false)
      setError(false)
    } catch { setError(true) } finally { setSaving(false) }
  }
  if (loading) return <Card loading />
  if (failed) return <p role="alert">Couldn’t load your plan. Refresh the dashboard to retry.</p>
  return <Card style={{marginBlock: 16, background: '#f0fbf5', borderColor: '#bce6d1'}}>
    <div style={{display:'flex', flexWrap:'wrap', gap:16, alignItems:'center', justifyContent:'space-between'}}>
      <div style={{flex:'1 1 300px'}} aria-live="polite">
        <strong style={{color:'#116249'}}>Allowance planner</strong>
        {plan && result ? <>
          <div style={{fontSize:22, fontWeight:700, color:result.shortfall ? '#a53826' : '#103f32'}}>
            {result.shortfall ? formatCurrency(result.shortfall) + ' shortfall' : formatCurrency(result.daily) + ' per day'}
          </div>
          <div>{result.days} {result.days === 1 ? 'day' : 'days'} until {formatDate(plan.next)} · {source === 'MONTH' ? 'This month' : source === 'CUSTOM' ? 'Custom (manual)' : 'All time'} {formatCurrency(balance)}</div>
          <div>Unpaid bills {formatCurrency(plan.bills)} · Savings set aside {formatCurrency(plan.savings)}</div>
          <small>Estimate includes today. Update unpaid bills after recording a payment.</small>
        </> : <div>{plan ? 'Your plan has ended. Choose your next allowance date.' : 'See how much you can spend each day after bills and savings.'}</div>}
      </div>
      <Space wrap>
        {plan && <Popconfirm title="Clear plan and savings goal?" onConfirm={() => save(null)}><Button disabled={saving}>Clear plan</Button></Popconfirm>}
        <Button type="primary" onClick={() => setOpen(true)}>{plan ? 'Edit plan' : 'Plan my spending'}</Button>
      </Space>
    </div>
    {error && !open && <div role="alert">Could not clear your plan. Please retry.</div>}
    {plan && plan.target > 0 && <div style={{marginTop:16,overflowWrap:'anywhere'}}>
      <strong>{plan.goal || 'Savings goal'}</strong> · {formatCurrency(plan.savings)} of {formatCurrency(plan.target)}
      <Progress percent={Math.min(100, Math.floor(plan.savings * 100 / plan.target))} strokeColor="#32765d" />
      {plan.savings >= plan.target ? 'Target reached' : formatCurrency(plan.target - plan.savings) + ' to go'}
    </div>}
    <Modal closable={!saving} mask={{closable:!saving}} keyboard={!saving} title="Plan until your next allowance" open={open} destroyOnHidden footer={null} onCancel={() => { setOpen(false); setError(false) }}>
      <p>Enter only bills and savings still included in your chosen balance. The estimate includes today and excludes allowance day.</p>
      <Form layout="vertical" initialValues={{balanceSource:source, customBalance:plan?.customBalance, next: plan && result ? dayjs(plan.next) : undefined, bills:plan?.bills ?? 0, savings:plan?.savings ?? 0, goal:plan?.goal ?? '', target:plan?.target ?? 0}}
        onFinish={values => save({balanceSource:values.balanceSource, customBalance:values.balanceSource === 'CUSTOM' ? values.customBalance : null, next: values.next.format('YYYY-MM-DD'), bills:values.bills, savings:values.savings, goal:values.goal.trim(), target:values.target})}>
        <Form.Item name="balanceSource" label="Balance to use">
          <Select options={[
            {value:'MONTH',label:'This month · '+formatCurrency(monthly)},
            {value:'ALL_TIME',label:'All time · '+formatCurrency(allTime)},
            {value:'CUSTOM',label:'Custom available balance'},
          ]} />
        </Form.Item>
        <Form.Item noStyle shouldUpdate={(a,b) => a.balanceSource !== b.balanceSource}>
          {({getFieldValue}) => getFieldValue('balanceSource') === 'CUSTOM'
            ? <Form.Item name="customBalance" label="Available amount (LKR)" extra="Fixed amount. Update it manually when you spend." rules={[{required:true,type:'number',min:0,max:999999999,message:'Enter an amount from 0 to 999,999,999.'}]}>
                <InputNumber min={0} precision={2} style={{width:'100%'}} />
              </Form.Item>
            : <p>{getFieldValue('balanceSource') === 'ALL_TIME' ? 'Includes income and expenses from all months.' : 'Income minus expenses this calendar month. Resets on the first of each month.'}</p>}
        </Form.Item>
        <Form.Item label="Next allowance date" name="next" rules={[{required:true,message:'Choose a future date.'}, {validator:(_, date) => !date || date.isAfter(dayjs(),'day') ? Promise.resolve() : Promise.reject(new Error('Choose a date after today.'))}]}>
          <DatePicker onKeyDown={event => { if (event.key === 'Enter') event.preventDefault() }} style={{width:'100%'}} disabledDate={date => !date.isAfter(dayjs(),'day')} />
        </Form.Item>
        {(['bills','savings'] as const).map(field =>
          <Form.Item key={field} name={field} label={field === 'bills' ? 'Unpaid bills before allowance (LKR)' : 'Savings to keep aside (LKR)'} rules={[{required:true,type:'number', min:0,max:999999999,message:'Enter an amount from 0 to 999,999,999.'}]}>
            <InputNumber precision={2} min={0} style={{width:'100%'}} />
          </Form.Item>)}
        <Form.Item name="goal" label="Savings goal (optional)">
          <Input maxLength={60} placeholder="e.g. Laptop" />
        </Form.Item>
        <Form.Item name="target" label="Goal amount (LKR, 0 to disable)" rules={[{required:true,type:'number',min:0,max:999999999}]}>
          <InputNumber min={0} precision={2} style={{width:'100%'}} />
        </Form.Item>
        <p>Update savings above as you set money aside. Only the amount set aside reduces your daily estimate. No money moves.</p>
        {error && <div role="alert">Could not save. Check your connection and try again.</div>}
        <Button type="primary" loading={saving} htmlType="submit" block>Save plan</Button>
      </Form>
    </Modal>
  </Card>
}
