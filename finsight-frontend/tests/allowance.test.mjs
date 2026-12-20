import test from 'node:test'
import assert from 'node:assert/strict'
import { calculatePlan } from '../src/utils/allowance.ts'

const plan = {next:'2027-01-10', bills:5000, savings:3000}
test('reserves bills and savings across a year boundary', () => {
  assert.deepEqual(calculatePlan(18000,plan,'2026-12-21'), {days:20,daily:500,shortfall:0})
})
test('does not suggest negative spending', () => {
  assert.deepEqual(calculatePlan(7900,plan,'2027-01-09'), {days:1,daily:0,shortfall:100})
})
test('rounds down to cents', () => {
  assert.equal(calculatePlan(8001,plan,'2027-01-07').daily,0.33)
})
test('stops on allowance day', () => {
  assert.equal(calculatePlan(9000,plan,plan.next),null)
})
test('rejects negative reserves', () => {
  assert.equal(calculatePlan(9000,{...plan,bills:-1},'2027-01-09'),null)
})
