import type { ScalingType } from '~~/shared/schemas/examination.schema'
import type { CalculusCategory } from '~~/shared/schemas/patient.schema'

/** Ringkas satu kunjungan pada daftar riwayat; detail lengkapnya memakai `ExaminationDetailDto`. */
export interface PatientExamSessionDto {
  id: string
  examDate: string
  examinerName: string
  calculusIndex: number
  calculusCategory: CalculusCategory
  chiefComplaint: string
  nextVisitAt: string | null
  scalingType: ScalingType | null
  scalingQuadrants: string | null
}

export interface PatientExamSessionListDto {
  data: PatientExamSessionDto[]
  meta: {
    total: number
    /** Kunci seleksi awal halaman; `null` bila pasien belum punya rekam medis final. */
    latestId: string | null
  }
}
