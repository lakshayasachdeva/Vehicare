export const VEHICLE_SYSTEMS = [
  'engine',
  'cooling',
  'battery',
  'tyres',
  'brakes',
  'lights',
  'fluids',
] as const
export type VehicleSystem = (typeof VEHICLE_SYSTEMS)[number]

/** Issues can also concern something outside the inspected systems. */
export type IssueSystem = VehicleSystem | 'other'

export type FuelType = 'petrol' | 'diesel' | 'cng' | 'lpg' | 'hybrid' | 'electric' | 'other'
export type OdometerUnit = 'km' | 'mi'
export type Condition = 'good' | 'needs-attention' | 'critical' | 'not-checked'
export type Severity = 'low' | 'moderate' | 'critical'
export type IssueStatus = 'open' | 'investigating' | 'resolved'

/** Calendar date as YYYY-MM-DD, with no timezone. */
export type LocalDate = string
/** Moment in time as an ISO 8601 UTC string. */
export type Timestamp = string

interface BaseRecord {
  id: string
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface Vehicle extends BaseRecord {
  name: string
  make: string
  model: string
  year: number | null
  registration: string
  fuelType: FuelType
  odometer: number
  odometerUnit: OdometerUnit
}

export interface Inspection extends BaseRecord {
  vehicleId: string
  date: LocalDate
  odometer: number
  notes: string
  results: Record<VehicleSystem, { condition: Condition; note: string }>
}

export interface Issue extends BaseRecord {
  vehicleId: string
  title: string
  description: string
  systems: IssueSystem[]
  severity: Severity
  status: IssueStatus
  reportedOn: LocalDate
  resolvedOn: LocalDate | null
}

export interface IssueUpdate {
  id: string
  issueId: string
  vehicleId: string
  createdAt: Timestamp
  note: string
  /** Null for the entry written when the issue is first reported. */
  fromStatus: IssueStatus | null
  toStatus: IssueStatus
}

export interface Attachment {
  id: string
  vehicleId: string
  ownerType: 'vehicle' | 'inspection' | 'issue'
  ownerId: string
  name: string
  mimeType: string
  size: number
  /** Empty when there is none. */
  caption: string
  thumbnail: Blob | null
  createdAt: Timestamp
}

/** File contents, kept apart so lists never load full-size files. */
export interface AttachmentData {
  id: string
  blob: Blob
}

export type Setting =
  | { key: 'selectedVehicleId'; value: string }
  | { key: 'lastBackupAt'; value: Timestamp }
