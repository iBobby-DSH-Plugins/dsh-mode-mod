import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import * as React from 'react'

function client(react = React) {
  let registration
  const calls = []
  const entries = []
  const table = { react, '@deepseek-ai/dsh-client-ui-primitives': {
    Menu() {}, IconChevronDownOutlineRegular() {},
  } }
  runInNewContext(readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load(value) { registration = value } } },
    document: { baseURI: 'http://localhost:9900/ui/', documentElement: { lang: 'en' } },
    URL, TextEncoder,
    fetch: async (url, init) => {
      calls.push({ url, init })
      return { ok: true, json: async () => ({ entries: [], selected: [] }) }
    },
  })
  assert.equal(registration.id, '@local/dsh-mode-mod')
  const plugin = registration.factory(id => { assert.ok(id in table, `unexpected module: ${id}`); return table[id] })
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'remote', 'remote.goals'])
  plugin.apply({ slots: {
    inject(name, register) { register() },
    register(options, component) { entries.push({ options, component }); return () => {} },
  } })
  return { calls, entries: entries.slice(0, 3), plugin }
}

test('built Client keeps the native hero, header and settings registrations', () => {
  const { entries } = client()
  assert.deepEqual(entries.map(({ options }) => [options.name, options.id, options.order]), [
    ['conversation.hero.options', 'mode-mod-language-picker', 1],
    ['conversation.session.header.actions', 'mode-mod-language-switch', 1],
    ['plugins.bundle.config', undefined, undefined],
  ])
  assert.equal(entries[0].component, entries[1].component)
  assert.equal(entries[0].options.inject('session-a').seat, 'hero')
  assert.equal(entries[1].options.inject('session-a').seat, 'header')
  assert.equal(entries[2].options.key, '@local/dsh-mode-mod')
  const managers = React.Children.toArray(entries[2].component().props.children)
  assert.deepEqual(managers.map(child => child.type.name), ['PromptManagerSection', 'LanguageManagerSection'])
})

test('built Client sends language requirements through the shared project backend', async () => {
  const { entries, calls, plugin } = client()
  const { language } = entries[0].options.inject('session-a')
  await language.load('session/a')
  await language.selection('session-a', ['lang-aaaaaaaaaaaa', 'lang-bbbbbbbbbbbb'])
  await language.entry({ action: 'create', entry: { title: 'Rust', prompt: 'Rust rules' } })
  assert.equal(calls[0].url, 'http://localhost:9900/ui/api/mode-mod/languages?session=session%2Fa')
  assert.equal(calls[1].url, 'http://localhost:9900/ui/api/mode-mod/language-selection')
  assert.equal(calls[1].init.method, 'POST')
  assert.deepEqual(JSON.parse(calls[1].init.body), {
    session: 'session-a',
    ids: ['lang-aaaaaaaaaaaa', 'lang-bbbbbbbbbbbb'],
  })
  assert.equal(calls[2].url, 'http://localhost:9900/ui/api/mode-mod/language')
  assert.deepEqual(JSON.parse(calls[2].init.body), {
    action: 'create',
    entry: { title: 'Rust', prompt: 'Rust rules' },
  })

  // Checklist semantics: order-preserving toggle with no duplicates.
  assert.deepEqual(Array.from(plugin.toggleLanguageSelection([], 'a')), ['a'])
  assert.deepEqual(Array.from(plugin.toggleLanguageSelection(['a'], 'a')), [])
  assert.deepEqual(Array.from(plugin.toggleLanguageSelection(['a', 'b'], 'c')), ['a', 'b', 'c'])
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
