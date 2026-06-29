import { type BackupData } from './format'
import {
  type Condition,
  type IssueStatus,
  type OdometerUnit,
  type Severity,
  VEHICLE_SYSTEMS,
} from '../../db/types'
import { CONDITION_LABELS } from '../checks/checks'
import { ISSUE_SYSTEM_LABELS, SEVERITY_LABELS, STATUS_LABELS } from '../issues/issues'
import { FUEL_LABELS } from '../vehicles/vehicles'

type Check = (value: unknown) => boolean
type Fields = Record<string, unknown>

const isText: Check = (value) => typeof value === 'string'
const isId: Check = (value) => typeof value === 'string' && value !== ''
const isNumber: Check = (value) => typeof value === 'number' && value >= 0
const isDate: Check = (value) =>
  typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value))
export const isTimestamp: Check = (value) =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value))
const isBoolean: Check = (value) => typeof value === 'boolean'
const orNull = (check: Check): Check => (value) => value === null || check(value)
const isKeyOf = (labels: object): Check => (value) =>
  typeof value === 'string' && Object.hasOwn(labels, value)

const units: Record<OdometerUnit, true> = { km: true, mi: true }
const conditions: Record<Condition, string> = CONDITION_LABELS
const severities: Record<Severity, string> = SEVERITY_LABELS
const statuses: Record<IssueStatus, string> = STATUS_LABELS

const matches = (fields: Record<string, Check>): Check => (value) =>
  typeof value === 'object' &&
  value !== null &&
  Object.entries(fields).every(([name, check]) => check((value as Fields)[name]))

const stamps = { createdAt: isTimestamp, updatedAt: isTimestamp }

const tables: Record<Exclude<keyof BackupData, 'selectedVehicleId'>, Check> = {
  vehicles: matches({
    id: isId,
    name: isText,
    make: isText,
    model: isText,
    year: orNull(isNumber),
    registration: isText,
    fuelType: isKeyOf(FUEL_LABELS),
    odometer: isNumber,
    odometerUnit: isKeyOf(units),
    ...stamps,
  }),
  inspections: matches({
    id: isId,
    vehicleId: isId,
    date: isDate,
    odometer: isNumber,
    notes: isText,
    results: matches(
      Object.fromEntries(
        VEHICLE_SYSTEMS.map((system) => [
          system,
          matches({ condition: isKeyOf(conditions), note: isText }),
        ]),
      ),
    ),
    ...stamps,
  }),
  issues: matches({
    id: isId,
    vehicleId: isId,
    title: isText,
    description: isText,
    systems: (value) => Array.isArray(value) && value.every(isKeyOf(ISSUE_SYSTEM_LABELS)),
    severity: isKeyOf(severities),
    status: isKeyOf(statuses),
    reportedOn: isDate,
    resolvedOn: orNull(isDate),
    ...stamps,
  }),
  issueUpdates: matches({
    id: isId,
    issueId: isId,
    vehicleId: isId,
    createdAt: isTimestamp,
    note: isText,
    fromStatus: orNull(isKeyOf(statuses)),
    toStatus: isKeyOf(statuses),
  }),
  reminders: matches({
    id: isId,
    vehicleId: isId,
    title: isText,
    dueOn: orNull(isDate),
    dueOdometer: orNull(isNumber),
    repeatMonths: orNull(isNumber),
    repeatDistance: orNull(isNumber),
    doneOn: orNull(isDate),
    ...stamps,
  }),
  attachments: matches({
    id: isId,
    vehicleId: isId,
    ownerType: isKeyOf({ vehicle: true, inspection: true, issue: true }),
    ownerId: isId,
    name: isText,
    mimeType: isText,
    size: isNumber,
    caption: isText,
    hasThumbnail: isBoolean,
    createdAt: isTimestamp,
  }),
}

/** Whether every record is complete and belongs to something else in the backup. */
export function isBackupData(value: unknown): value is BackupData {
  if (typeof value !== 'object' || value === null) return false
  const complete = Object.entries(tables).every(([name, isRecord]) => {
    const records = (value as Fields)[name]
    return Array.isArray(records) && records.every(isRecord) && hasUniqueIds(records)
  })
  if (!complete) return false

  const data = value as BackupData
  const ids = {
    vehicle: new Set(data.vehicles.map(({ id }) => id)),
    inspection: new Set(data.inspections.map(({ id }) => id)),
    issue: new Set(data.issues.map(({ id }) => id)),
  }
  return (
    [
      ...data.inspections,
      ...data.issues,
      ...data.issueUpdates,
      ...data.reminders,
      ...data.attachments,
    ].every(({ vehicleId }) => ids.vehicle.has(vehicleId)) &&
    data.issueUpdates.every(({ issueId }) => ids.issue.has(issueId)) &&
    data.attachments.every(({ ownerType, ownerId }) => ids[ownerType].has(ownerId)) &&
    (data.selectedVehicleId === null || ids.vehicle.has(data.selectedVehicleId))
  )
}

function hasUniqueIds(records: { id: string }[]): boolean {
  return new Set(records.map(({ id }) => id)).size === records.length
}
