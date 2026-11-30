import type {
  ExaminationStatus,
  Gender,
  HeartRhythm,
  IndexSurface,
  ScalingType,
} from '@prisma/client'

import type { ExaminationRecordStatus } from '~~/shared/schemas/examination.schema'
import type { CalculusCategory } from '~~/shared/schemas/patient.schema'

export interface ExaminationPatientRef {
  id: string
  medicalRecordNo: string
  fullName: string
  birthDate: string
  gender: Gender
  phone: string
}

export interface ExaminationExaminerRef {
  specialization: string | null
}

export interface ExaminationIndexScoreDto {
  id: string
  fdiNumber: number
  surface: IndexSurface
  calculusValue: number
}

export interface ScalingRecordDto {
  id: string
  performedAt: string
  scalingType: ScalingType
  quadrants: string
  operatorName: string
  note: string | null
}

export interface ExaminationDto {
  id: string
  patientId: string
  examinerId: string | null
  examinerName: string
  examDate: string
  chiefComplaint: string
  bloodPressure: string | null
  heartRate: number | null
  heartRhythm: HeartRhythm
  gingivaCondition: string
  mobilityDegree: number
  mucosaCondition: string
  prescriptionNote: string | null
  hygieneDiagnosis: string | null
  planOfAction: string[]
  calculusIndex: number
  calculusCategory: CalculusCategory
  status: ExaminationStatus
  nextVisitAt: string | null
  nextVisitNote: string | null
  createdAt: string
  updatedAt: string
}

export interface ExaminationDetailDto extends ExaminationDto {
  patient: ExaminationPatientRef
  indexScores: ExaminationIndexScoreDto[]
  scalingRecord: ScalingRecordDto | null
}

export interface ExaminationListItem extends ExaminationDto {
  patient: ExaminationPatientRef
  examiner: ExaminationExaminerRef | null
  recordStatus: ExaminationRecordStatus
}

export interface ExaminationListResponse {
  data: ExaminationListItem[]
  meta: {
    page: number
    pageSize: number
    total: number
  }
}

export interface ExaminationStatsSegmentDto {
  key: CalculusCategory
  label: string
  count: number
  percent: number
}

export interface ExaminationStatsDto {
  totalRecords: number
  newThisMonth: number
  averageCalculusIndex: number
  averageCalculusCategory: CalculusCategory
  distribution: ExaminationStatsSegmentDto[]
}

export interface IndexToothSpec {
  fdiNumber: number
  jaw: string
  label: string
  surface: IndexSurface
}

export const calculusIndexTeeth: IndexToothSpec[] = [
  { fdiNumber: 16, jaw: 'Rahang Atas Kanan', label: 'M1 Atas Kanan', surface: 'buccal' },
  { fdiNumber: 11, jaw: 'Rahang Atas Depan', label: 'I1 Atas Kanan', surface: 'labial' },
  { fdiNumber: 26, jaw: 'Rahang Atas Kiri', label: 'M1 Atas Kiri', surface: 'buccal' },
  { fdiNumber: 36, jaw: 'Rahang Bawah Kiri', label: 'M1 Bawah Kiri', surface: 'lingual' },
  { fdiNumber: 31, jaw: 'Rahang Bawah Depan', label: 'I1 Bawah Kiri', surface: 'labial' },
  { fdiNumber: 46, jaw: 'Rahang Bawah Kanan', label: 'M1 Bawah Kanan', surface: 'lingual' },
]

export const surfaceLabel: Record<IndexSurface, string> = {
  buccal: 'Bukal (B)',
  labial: 'Labial (Lab)',
  lingual: 'Lingual (L)',
  palatal: 'Palatal (P)',
}

export const scaleValueLabel: Record<number, string> = {
  0: '0 · Bersih',
  1: '1 · Sedikit',
  2: '2 · Sedang',
  3: '3 · Berat',
}

export interface CalculusBand {
  category: CalculusCategory
  label: string
  min: number
  max: number
  width: string
  barClass: string
  textClass: string
}

export const calculusBands: CalculusBand[] = [
  {
    category: 'bebas',
    label: 'Bebas (0.00)',
    min: 0,
    max: 0,
    width: '25%',
    barClass: 'bg-status-success',
    textClass: 'text-status-success',
  },
  {
    category: 'ringan',
    label: 'Ringan (0.01 - 0.60)',
    min: 0.01,
    max: 0.6,
    width: '25%',
    barClass: 'bg-status-info',
    textClass: 'text-status-info',
  },
  {
    category: 'sedang',
    label: 'Sedang (0.61 - 1.80)',
    min: 0.61,
    max: 1.8,
    width: '25%',
    barClass: 'bg-status-warning',
    textClass: 'text-status-warning',
  },
  {
    category: 'berat',
    label: 'Berat (> 1.80)',
    min: 1.81,
    max: 3,
    width: '25%',
    barClass: 'bg-status-danger',
    textClass: 'text-status-danger',
  },
]

export function calculusCategoryOf(score: number): CalculusCategory {
  if (score <= 0)
    return 'bebas'
  if (score <= 0.6)
    return 'ringan'
  if (score <= 1.8)
    return 'sedang'
  return 'berat'
}

export type CalculusBandRange
  = { equals: number } | { gt: number, lte: number } | { gt: number }

/** Range filter tunggal untuk Prisma dan hitungan distribusi. */
export function calculusBandRange(category: CalculusCategory): CalculusBandRange {
  switch (category) {
    case 'bebas':
      return { equals: 0 }
    case 'ringan':
      return { gt: 0, lte: 0.6 }
    case 'sedang':
      return { gt: 0.6, lte: 1.8 }
    case 'berat':
      return { gt: 1.8 }
  }
}

export function roundScore(value: number) {
  return Math.round(value * 100) / 100
}

export function formatScore(value: number) {
  return value.toFixed(2)
}

export const mobilityOptions = [
  { value: 0, label: 'Derajat 0 (Fisiologis Normal)' },
  { value: 1, label: 'Derajat 1 (Gerak Horizontal 1-2 mm)' },
  { value: 2, label: 'Derajat 2 (Gerak Horizontal > 2 mm)' },
  { value: 3, label: 'Derajat 3 (Gerak Vertikal & Rotasi)' },
]

export const mucosaOptions = [
  'Normal, Tidak ada lesi',
  'Stomatitis ringan',
  'Lesi putih (leukoplakia) perlu biopsi',
  'Gingiva hiperpigmentasi fisiologis',
]

export type PlanOfAction = 'edukasi' | 'scaling'

export const PLAN_OF_ACTION_OPTIONS: {
  value: PlanOfAction
  label: string
  description: string
}[] = [
  {
    value: 'edukasi',
    label: 'Edukasi',
    description: 'Teknik menyikat gigi (Bass Technique & dental floss).',
  },
  {
    value: 'scaling',
    label: 'Scaling',
    description: 'Pembersihan karang gigi supragingiva/subgingiva sesuai kebutuhan.',
  },
]

export function planOfActionLabel(code: string) {
  return PLAN_OF_ACTION_OPTIONS.find(item => item.value === code)?.label ?? code
}

export const scalingTypeLabel: Record<ScalingType, string> = {
  supragingiva: 'Scaling Supragingiva',
  subgingiva: 'Scaling Subgingiva',
  root_planing: 'Root Planing',
}

export const scalingTypeOptions: { value: ScalingType, label: string }[] = [
  { value: 'supragingiva', label: scalingTypeLabel.supragingiva },
  { value: 'subgingiva', label: scalingTypeLabel.subgingiva },
  { value: 'root_planing', label: scalingTypeLabel.root_planing },
]

export const examinationStatusLabel: Record<ExaminationStatus, string> = {
  draft: 'Draf Lokal',
  final: 'Rekam Medis',
}

export const examinationStatusBadgeClass: Record<ExaminationStatus, string> = {
  draft: 'border border-status-warning/30 bg-status-warning-bg text-status-warning',
  final: 'border border-status-success/30 bg-status-success-bg text-status-success',
}

interface RecordStatusSource {
  status: ExaminationStatus
  nextVisitAt: Date | string | null
  planOfAction: readonly string[]
}

/**
 * Status arsip rekam medis. Urutan cek penting: jadwal kontrol menang atas rencana tindakan,
 * supaya rekaman yang sudah dijadwalkan kontrol tidak muncul sebagai "menunggu tindakan".
 */
export function deriveRecordStatus(exam: RecordStatusSource): ExaminationRecordStatus {
  if (exam.status === 'draft')
    return 'draf'
  if (exam.nextVisitAt)
    return 'terjadwal_kontrol'
  return exam.planOfAction.length > 0 ? 'menunggu_tindakan' : 'selesai'
}

export const examinationRecordStatusLabel: Record<ExaminationRecordStatus, string> = {
  draf: 'Draf',
  menunggu_tindakan: 'Menunggu Tindakan',
  terjadwal_kontrol: 'Terjadwal Kontrol',
  selesai: 'Selesai',
}

export const examinationRecordStatusBadgeClass: Record<ExaminationRecordStatus, string> = {
  draf: 'bg-surface-container text-text-secondary',
  menunggu_tindakan: 'bg-status-danger-bg text-status-danger',
  terjadwal_kontrol: 'bg-status-warning-bg text-status-warning',
  selesai: 'bg-status-success-bg text-status-success',
}

export const examinationRecordStatusFilterOptions: {
  value: ExaminationRecordStatus
  label: string
}[] = [
  { value: 'selesai', label: 'Selesai Evaluasi' },
  { value: 'menunggu_tindakan', label: 'Menunggu Tindakan' },
  { value: 'terjadwal_kontrol', label: 'Terjadwal Kontrol' },
  { value: 'draf', label: 'Draf Belum Difinalisasi' },
]

export const heartRhythmLabel: Record<HeartRhythm, string> = {
  reguler: 'Reguler',
  tidak_reguler: 'Tidak Reguler',
}
