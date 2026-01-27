import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { db } from '../../db/db'
import { addVehicle } from '../vehicles/vehicles'
import {
  addAttachment,
  type AttachmentOwner,
  deleteAttachment,
  getAttachmentBlob,
  listAttachments,
  replaceAttachment,
  setCaption,
} from './attachments'

const photo = (name: string) => ({
  name,
  blob: new Blob(['full'], { type: 'image/jpeg' }),
  thumbnail: new Blob(['s'], { type: 'image/jpeg' }),
})

let owner: AttachmentOwner
beforeEach(async () => {
  // Only the clock is faked, because the database needs real timers.
  vi.useFakeTimers({ toFake: ['Date'] })
  await Promise.all(db.tables.map((table) => table.clear()))
  const vehicleId = await addVehicle({
    name: 'Daily',
    make: 'Honda',
    model: 'City',
    year: null,
    registration: '',
    fuelType: 'petrol',
    odometer: 42000,
    odometerUnit: 'km',
  })
  owner = { vehicleId, ownerType: 'vehicle', ownerId: vehicleId }
})
afterEach(() => vi.useRealTimers())

test('saves the details and the contents separately', async () => {
  const id = await addAttachment(owner, photo('front.jpg'))
  expect(await listAttachments('vehicle', owner.ownerId)).toMatchObject([
    { ...owner, id, name: 'front.jpg', mimeType: 'image/jpeg', size: 4 },
  ])
  expect(await (await getAttachmentBlob(id))?.text()).toBe('full')
})

test('lists one record\'s attachments, oldest first', async () => {
  vi.setSystemTime(new Date(2025, 0, 1))
  await addAttachment(owner, photo('z-first.jpg'))
  vi.setSystemTime(new Date(2025, 0, 2))
  await addAttachment(owner, photo('a-second.jpg'))
  const names = (await listAttachments('vehicle', owner.ownerId)).map((entry) => entry.name)
  expect(names).toEqual(['z-first.jpg', 'a-second.jpg'])
  // The same id under another kind of record is someone else's.
  expect(await listAttachments('issue', owner.ownerId)).toEqual([])
})

test('saves nothing for a record that was deleted', async () => {
  const missing: AttachmentOwner = { ...owner, ownerType: 'issue', ownerId: 'missing' }
  await expect(addAttachment(missing, photo('lost.jpg'))).rejects.toThrow('no longer exists')
  expect(await db.attachments.count()).toBe(0)
  expect(await db.attachmentData.count()).toBe(0)
})

test('deletes both the details and the contents', async () => {
  const gone = await addAttachment(owner, photo('gone.jpg'))
  const kept = await addAttachment(owner, photo('kept.jpg'))
  await deleteAttachment(gone)
  expect(await db.attachments.toCollection().primaryKeys()).toEqual([kept])
  expect(await db.attachmentData.toCollection().primaryKeys()).toEqual([kept])
})

test('replacing keeps the caption and the place in the list', async () => {
  vi.setSystemTime(new Date(2025, 0, 1))
  const id = await addAttachment(owner, photo('blurry.jpg'))
  await setCaption(id, 'Front bumper')
  vi.setSystemTime(new Date(2025, 0, 2))
  await addAttachment(owner, photo('second.jpg'))

  await replaceAttachment(id, {
    name: 'sharp.jpg',
    blob: new Blob(['sharper'], { type: 'image/jpeg' }),
    thumbnail: null,
  })

  const [first, second] = await listAttachments('vehicle', owner.ownerId)
  expect(first).toMatchObject({ id, name: 'sharp.jpg', size: 7, caption: 'Front bumper' })
  expect(second?.name).toBe('second.jpg')
  expect(await (await getAttachmentBlob(id))?.text()).toBe('sharper')
  expect(await db.attachmentData.count()).toBe(2)
})

test('refuses to change an attachment that was deleted', async () => {
  await expect(setCaption('missing', 'Hello')).rejects.toThrow('no longer exists')
  await expect(replaceAttachment('missing', photo('new.jpg'))).rejects.toThrow('no longer exists')
  expect(await db.attachmentData.count()).toBe(0)
})
