import type { BloodType, ControlPriority, Gender } from '@prisma/client'
import type { CalculusCategory } from '~~/shared/schemas/patient.schema'

export interface PatientVisitDto {
  id: string
  patientId: string
  visitDate: string
  title: string
  clinicianName: string
  calculusIndex: number | null
  createdAt: string
  updatedAt: string
}

export interface PatientDto {
  id: string
  medicalRecordNo: string
  nik: string
  fullName: string
  birthDate: string
  gender: Gender
  bloodType: BloodType | null
  phone: string
  email: string | null
  address: string
  allergyAntibiotics: boolean
  hypertension: boolean
  diabetes: boolean
  calculusIndex: number | null
  lastVisitAt: string | null
  nextVisitAt: string | null
  nextVisitClinician: string | null
  controlTitle: string | null
  controlNote: string | null
  controlPriority: ControlPriority
  createdAt: string
  updatedAt: string
}

export interface PatientDetailDto extends PatientDto {
  visits: PatientVisitDto[]
}

export interface PatientListResponse {
  data: PatientDto[]
  meta: {
    page: number
    pageSize: number
    total: number
  }
}

export interface NextMedicalRecordNoDto {
  medicalRecordNo: string
}

export const genderLabel: Record<Gender, string> = {
  L: 'Laki-laki',
  P: 'Perempuan',
}

export const calculusCategoryLabel: Record<CalculusCategory, string> = {
  bebas: 'Bebas',
  ringan: 'Ringan',
  sedang: 'Sedang',
  berat: 'Berat',
}

export const calculusBadgeClass: Record<CalculusCategory, string> = {
  bebas: 'border-status-success/20 bg-status-success-bg text-status-success',
  ringan: 'border-status-info/20 bg-status-info-bg text-status-info',
  sedang: 'border-status-warning/20 bg-status-warning-bg text-status-warning',
  berat: 'border-status-danger/20 bg-status-danger-bg text-status-danger',
}

export const calculusProgressClass: Record<CalculusCategory, string> = {
  bebas: 'bg-status-success',
  ringan: 'bg-status-info',
  sedang: 'bg-status-warning',
  berat: 'bg-status-danger',
}

export const calculusAvatarClass: Record<CalculusCategory | 'none', string> = {
  bebas: 'border border-primary-highlight bg-primary-surface text-primary',
  ringan: 'border border-status-info/20 bg-status-info-bg text-status-info',
  sedang: 'border border-status-warning/20 bg-status-warning-bg text-status-warning',
  berat: 'border border-status-danger/20 bg-status-danger-bg text-status-danger',
  none: 'bg-surface-container-low text-text-muted',
}

export const bloodTypeLabel: Record<BloodType, string> = {
  A: 'A',
  B: 'B',
  AB: 'AB',
  O: 'O',
}

export const DEFAULT_PORTAL_PASSWORD = 'DentaCare2024!'
