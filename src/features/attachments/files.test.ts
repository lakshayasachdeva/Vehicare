import { Dexie } from 'dexie'
import { expect, test } from 'vitest'
import { explainProblem, formatSize, prepareFile } from './files'

const pdf = (content: BlobPart, name = 'invoice.pdf', type = 'application/pdf') =>
  new File([content], name, { type })

test('keeps a PDF exactly as it is', async () => {
  const prepared = await prepareFile(pdf('%PDF-1.4 content'))
  expect(prepared).toMatchObject({ name: 'invoice.pdf', thumbnail: null })
  expect(prepared.blob.type).toBe('application/pdf')
  expect(await prepared.blob.text()).toBe('%PDF-1.4 content')
})

test('accepts a PDF of exactly 10 MB and refuses anything larger', async () => {
  const limit = 10 * 1024 * 1024
  const filled = (size: number) => pdf('%PDF-'.padEnd(size, ' '))
  expect((await prepareFile(filled(limit))).blob.size).toBe(limit)
  await expect(prepareFile(filled(limit + 1))).rejects.toThrow('up to 10 MB')
})

test.each([
  ['a file that only claims to be a PDF', pdf('hello'), 'not really a PDF'],
  ['an empty PDF', pdf(''), 'not really a PDF'],
  ['another kind of file', pdf('hello', 'notes.txt', 'text/plain'), 'photo or a PDF'],
])('refuses %s', async (_, file, message) => {
  await expect(prepareFile(file)).rejects.toThrow(message)
})

test('recognises full storage however Dexie reports it', () => {
  const direct = new DOMException('full', 'QuotaExceededError')
  expect(explainProblem(direct)).toContain('not enough storage')
  expect(explainProblem(new Dexie.AbortError('stopped', direct))).toContain('not enough storage')
  expect(explainProblem(new Dexie.AbortError('stopped'))).toContain('Something went wrong')
  expect(explainProblem(undefined)).toContain('Something went wrong')
})

test('shows sizes people can read', () => {
  expect([10, 2048, 1024 * 1024 * 2.5].map(formatSize)).toEqual(['1 KB', '2 KB', '2.5 MB'])
})
