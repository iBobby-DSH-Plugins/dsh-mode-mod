import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import * as React from 'react'

function client(react = React, context = {}) {
  let registration
  const calls = []
  const entries = []
  const table = { react, '@deepseek-ai/dsh-client-ui-primitives': {
    Menu() {}, IconChevronDownOutlineRegular() {}, IconGoalOutlineRegular() {},
  } }
  runInNewContext(readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load(value) { registration = value } } },
    document: { baseURI: 'http://localhost:9900/ui/', documentElement: { lang: 'en' } },
    URL, TextEncoder,
    fetch: async (url, init) => {
      calls.push({ url, init })
      return { ok: true, json: async () => ({ known: true, goals: [] }) }
    },
  })
  assert.equal(registration.id, '@local/dsh-mode-mod')
  const plugin = registration.factory(id => { assert.ok(id in table, `unexpected module: ${id}`); return table[id] })
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'remote', 'remote.goals'])
  plugin.apply({ ...context, slots: {
    inject(name, register) { register() },
    register(options, component) { entries.push({ options, component }); return () => {} },
  } })
  return { calls, entries: entries.slice(3), plugin }
}

test('built Client keeps the native hero, header and settings registrations', () => {
  const { entries } = client()
  assert.deepEqual(entries.map(({ options }) => [options.name, options.id, options.order]), [
    ['conversation.hero.options', 'goal-verifier-goal-picker', 0],
    ['conversation.session.header.actions', 'goal-verifier-goal-switch', 0],
    ['settings.section', 'goal-verifier-prompts', 1020],
  ])
  assert.equal(entries[0].component, entries[1].component)
  assert.equal(entries[0].options.inject('session-a').seat, 'hero')
  assert.equal(entries[1].options.inject('session-a').seat, 'header')
  assert.equal(entries[2].options.label(), 'System prompt management')
})

test('built Client preserves API URL, session identity, null and explicit none', async () => {
  const { entries, calls } = client()
  const { developmentGoals } = entries[0].options.inject('session-a')
  await developmentGoals.load('session/a')
  await developmentGoals.goal('session-a', 'none')
  await developmentGoals.project('session-b', null)
  assert.equal(calls[0].url, 'http://localhost:9900/ui/api/goal-verifier/state?session=session%2Fa')
  assert.equal(calls[1].url, 'http://localhost:9900/ui/api/goal-verifier/goal')
  assert.equal(calls[1].init.method, 'POST')
  assert.deepEqual(JSON.parse(calls[1].init.body), { session: 'session-a', value: 'none' })
  assert.deepEqual(JSON.parse(calls[2].init.body), { session: 'session-b', value: null })
})

test('the session picker matches the mode button without adding a hero margin', () => {
  const { entries } = client({
    ...React,
    useState: value => [value === null ? { known: true, goals: [], entries: [], selected: [] } : value, () => {}],
    useEffect() {}, useSyncExternalStore() {}, useRef: current => ({ current }),
  })
  for (const entry of entries.slice(0, 2)) {
    const props = entry.options.inject('session-a')
    const { style, children } = entry.component({ ...props, sessionId: 'session-a' }).props.anchor.props
    assert.equal(style.padding, '0 8px')
    assert.equal(style.minHeight, '28px')
    assert.equal(style.borderRadius, 'var(--dsw-radius-sm)')
    assert.equal(style.marginLeft, props.seat === 'header' ? undefined : '6px')
    assert.equal(children[0].props.size, 16)
    assert.equal(children[1].props.style.textOverflow, 'ellipsis')
  }
})

test('both preset menus show recommendations and distinguish same-name custom rows', () => {
  const goals = [
    { id: 'review', name: 'Review', description: 'A', goalOk: true, custom: false },
    { id: 'custom-123456abcdef', name: 'Review', description: 'B', goalOk: false, custom: true },
  ]
  const { entries } = client({
    ...React, useState: value => [value === null ? { known: true, goals } : value, () => {}],
    useEffect() {}, useSyncExternalStore() {}, useRef: current => ({ current }),
  })
  const text = value => Array.isArray(value) ? value.map(text).join(' ') : typeof value === 'string' ? value : value?.props ? text(value.props.children) : ''
  for (const entry of entries.slice(0, 2)) {
    const { items } = entry.component({ ...entry.options.inject('session-a'), sessionId: 'session-a' }).props
    assert.doesNotMatch(text(items[0].label), /Goal OK/)
    assert.match(text(items[1].label), /Goal OK/)
    assert.match(text(items[2].label), /Custom/)
    assert.doesNotMatch(text(items[2].label), /Goal OK/)
  }
})

test('activation is session-scoped and ignores stale reads across reset and cleanup', async () => {
  let event, reset
  const reads = [], states = [], disposed = []
  const { entries } = client(React, {
    on(name, cb) {
      assert.equal(name, 'connection/reset')
      reset = cb
      return () => disposed.push(name)
    },
    remote: {
      goals: { get(session) {
        assert.equal(session, 'session-a')
        return new Promise(resolve => reads.push(resolve))
      } },
      $on(name, cb) {
        assert.equal(name, 'goal/activation-changed')
        event = cb
        return () => disposed.push(name)
      },
    },
  })
  const goal = { id: 'goal-a', revision: 2, activation: 'armed' }
  assert.equal(entries[0].options.inject('session-a').watchActivation, undefined)
  const release = entries[1].options.inject('session-a').watchActivation(goal.id, 2, state => states.push(state))
  event({ sessionId: 'other', goal })
  assert.deepEqual(states, [false])
  event({ sessionId: 'session-a', goal })
  reads.shift()({ ok: true, value: { ...goal, activation: 'disarmed' } })
  await Promise.resolve()
  assert.deepEqual(states, [false, true])
  for (const change of [{ revision: 1 }, { id: 'other' }, { activation: 'disarmed' }]) {
    event({ sessionId: 'session-a', goal: { ...goal, ...change } })
    assert.equal(states.at(-1), false)
  }
  reset()
  reads.shift()({ ok: true, value: goal })
  await Promise.resolve()
  assert.equal(states.at(-1), true)
  event({ sessionId: 'session-a' })
  assert.equal(states.at(-1), false)
  reset()
  release()
  reads.shift()({ ok: true, value: goal })
  await Promise.resolve()
  assert.equal(states.at(-1), false)
  assert.equal(disposed.length, 2)
})

test('only a running Goal with an unmarked effective preset warns in the session header', () => {
  const state = { known: true, sessionId: 's', goals: [{ id: 'a', goalOk: false }, { id: 'b', goalOk: true }] }
  function trigger({ seat = 1, selection = 'a', phase = 'active', armed = true } = {}) {
    let first = true
    const { entries } = client({
      ...React, useState: value => {
        const activation = first
        first = false
        return [activation && armed ? JSON.stringify(['s', 'g', 1]) : value === null ? { ...state, effectiveGoal: selection } : value, () => {}]
      },
      useEffect() {}, useSyncExternalStore() {}, useRef: current => ({ current }),
    })
    const entry = entries[seat]
    return entry.component({ ...entry.options.inject('s'), sessionId: 's',
      useProjection: () => ({ goal: { id: 'g', revision: 1, phase } }),
    }).props.anchor.props
  }
  const warning = trigger()
  assert.equal(warning['data-mode-mod-goal-warning'], 'true')
  assert.match(warning.title, /Goal OK/)
  for (const option of [{ seat: 0 }, { selection: 'b' }, { selection: null }, { selection: 'unknown' },
    { armed: false }, { phase: 'paused' }, { phase: 'blocked' }, { phase: 'complete' }]) {
    assert.equal(trigger(option)['data-mode-mod-goal-warning'], undefined)
  }
})
