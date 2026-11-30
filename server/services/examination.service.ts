import type { Prisma, ScalingType } from '@prisma/client'
import type {
  CreateExaminationInput,
  ExaminationListQuery,
  ExaminationRecordStatus,
  UpdateExaminationInput,
} from '~~/shared/schemas/examination.schema'
import type {
  ExaminationListItem,
  ExaminationStatsDto,
} from '~~/shared/types/examination'
import type { ExaminationListRecord } from '~~/server/repositories/examination.repository'
import { examinationRepository } from '~~/server/repositories/examination.repository'
import { monitoringRepository } from '~~/server/repositories/monitoring.repository'
import { createApiError } from '~~/server/utils/errors'
import { DEFAULT_MONITORING_PROGRAM } from '~~/shared/types/monitoring'
import {
  calculusBandRange,
  calculusBands,
  calculusCategoryOf,
  deriveRecordStatus,
  planOfActionLabel,
  roundScore,
  scalingTypeLabel,
} from '~~/shared/types/examination'

const INDEX_TOOTH_COUNT = 6
const MONTH_PERIOD_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/

type ScoreRow = { calculusValue: number }

function summarizeIndex(scores: readonly ScoreRow[]) {
  const divisor = scores.length || INDEX_TOOTH_COUNT
  const calculusIndex = roundScore(
    scores.reduce((total, row) => total + row.calculusValue, 0) / divisor,
  )
  return { calculusIndex }
}

function toIndexScoreCreate(
  scores: CreateExaminationInput['indexScores'],
): Prisma.ExaminationIndexScoreCreateWithoutExaminationInput[] {
  return scores.map(row => ({
    fdiNumber: row.fdiNumber,
    surface: row.surface,
    calculusValue: row.calculusValue,
  }))
}

const VISIT_NOTE_LIMIT = 500
const KONTROL_UTC_HOUR = 2 // 09:00 WIB, rekam medis hanya menyimpan tanggal kontrol

type ScalingSummary = { scalingType: ScalingType, quadrants: string }

function monitoringScheduleOf(nextVisitAt: Date | null) {
  if (!nextVisitAt)
    return null
  return new Date(Date.UTC(
    nextVisitAt.getUTCFullYear(),
    nextVisitAt.getUTCMonth(),
    nextVisitAt.getUTCDate(),
    KONTROL_UTC_HOUR,
  ))
}

function buildScalingCreate(args: {
  patientId: string
  performedAt: Date
  examinerName: string
  scalingType: ScalingType
  quadrants?: string | null
  note?: string | null
}): Prisma.ScalingRecordCreateWithoutExaminationInput {
  return {
    patient: { connect: { id: args.patientId } },
    performedAt: args.performedAt,
    scalingType: args.scalingType,
    quadrants: args.quadrants?.trim() || 'Seluruh kuadran',
    operatorName: args.examinerName,
    note: args.note ?? null,
  }
}

/** Catatan timeline monitoring: ringkasan diagnosis, rencana tindakan, dan scaling yang dieksekusi. */
function buildVisitNote(
  hygieneDiagnosis: string | null,
  planOfAction: string[],
  scaling: ScalingSummary | null,
) {
  const parts = [
    hygieneDiagnosis ? `Diagnosis: ${hygieneDiagnosis}` : null,
    planOfAction.length > 0 ? `Rencana: ${planOfAction.map(planOfActionLabel).join('; ')}` : null,
    scaling ? `Tindakan: ${scalingTypeLabel[scaling.scalingType]} (${scaling.quadrants})` : null,
  ].filter((part): part is string => Boolean(part))

  return parts.length > 0 ? parts.join(' · ').slice(0, VISIT_NOTE_LIMIT) : null
}

async function syncPatientRecord(
  examination: {
    patientId: string,
    examDate: Date,
    examinerName: string,
    calculusIndex: number,
    hygieneDiagnosis: string | null,
    planOfAction: string[],
    nextVisitAt: Date | null,
    nextVisitNote: string | null,
    scaling: ScalingSummary | null,
  },
  client: Prisma.TransactionClient,
) {
  await examinationRepository.syncPatient(
    examination.patientId,
    {
      calculusIndex: examination.calculusIndex,
      lastVisitAt: examination.examDate,
      nextVisitAt: examination.nextVisitAt,
      nextVisitClinician: examination.nextVisitAt ? examination.examinerName : null,
      controlTitle: examination.nextVisitAt ? 'Kontrol Hasil Pemeriksaan' : null,
      controlNote: examination.nextVisitNote?.slice(0, 120) ?? null,
      controlPriority: calculusCategoryOf(examination.calculusIndex) === 'berat' ? 'urgent' : 'normal',
    },
    client,
  )

  await examinationRepository.addVisit(
    {
      patient: { connect: { id: examination.patientId } },
      visitDate: examination.examDate,
      title: examination.scaling ? 'Pemeriksaan & Scaling Gigi' : 'Pemeriksaan Gigi & Mulut',
      clinicianName: examination.examinerName,
      calculusIndex: examination.calculusIndex,
      note: buildVisitNote(examination.hygieneDiagnosis, examination.planOfAction, examination.scaling),
    },
    client,
  )

  await monitoringRepository.ensureEnrollment(
    {
      patientId: examination.patientId,
      programName: DEFAULT_MONITORING_PROGRAM,
      baselineCalculusIndex: examination.calculusIndex,
      scheduledVisitAt: monitoringScheduleOf(examination.nextVisitAt),
      scheduledVisitNote: examination.nextVisitAt ? 'Kontrol hasil pemeriksaan' : null,
    },
    client,
  )
}

/** Rentang sebulan penuh berbasis UTC karena `examDate` kolom `@db.Date` tanpa komponen waktu. */
function monthRange(period: string) {
  const match = MONTH_PERIOD_PATTERN.exec(period)
  const year = Number(match?.[1])
  const month = Number(match?.[2])
  if (!year || !month)
    return null
  return {
    gte: new Date(Date.UTC(year, month - 1, 1)),
    lt: new Date(Date.UTC(year, month, 1)),
  }
}

/**
 * Terjemahan status arsip ke `where` Prisma. `menunggu_tindakan` memakai `NOT + isEmpty`
 * karena filter list scalar Prisma tidak menyediakan `isNotEmpty`.
 */
const recordStatusWhere: Record<ExaminationRecordStatus, Prisma.ExaminationWhereInput> = {
  draf: { status: 'draft' },
  terjadwal_kontrol: { status: 'final', nextVisitAt: { not: null } },
  menunggu_tindakan: { status: 'final', nextVisitAt: null, NOT: { planOfAction: { isEmpty: true } } },
  selesai: { status: 'final', nextVisitAt: null, planOfAction: { isEmpty: true } },
}

function buildWhere(query: ExaminationListQuery): Prisma.ExaminationWhereInput {
  const where: Prisma.ExaminationWhereInput = {}
  const and: Prisma.ExaminationWhereInput[] = []
  if (query.patientId) where.patientId = query.patientId
  if (query.status !== 'all') where.status = query.status
  if (query.ci !== 'all') where.calculusIndex = calculusBandRange(query.ci)
  if (query.examinerId) where.examinerId = query.examinerId
  // Lewat AND agar `status` lama tidak tertimpa klausa turunan `recordStatus`.
  if (query.recordStatus !== 'all') and.push(recordStatusWhere[query.recordStatus])

  if (query.period) {
    const range = monthRange(query.period)
    if (range) where.examDate = range
  }

  const search = query.search?.trim()
  if (search) {
    where.OR = [
      { patient: { medicalRecordNo: { contains: search, mode: 'insensitive' } } },
      { patient: { fullName: { contains: search, mode: 'insensitive' } } },
      { patient: { nik: { contains: search } } },
      { examinerName: { contains: search, mode: 'insensitive' } },
    ]
  }
  if (and.length > 0)
    where.AND = and
  return where
}

function isoOf(date: Date | null) {
  return date ? date.toISOString() : null
}

function mapListItem(item: ExaminationListRecord): ExaminationListItem {
  return {
    ...item,
    examDate: item.examDate.toISOString(),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    nextVisitAt: isoOf(item.nextVisitAt),
    patient: { ...item.patient, birthDate: item.patient.birthDate.toISOString() },
    calculusCategory: calculusCategoryOf(item.calculusIndex),
    recordStatus: deriveRecordStatus(item),
  }
}

function withCalculusCategory<
  T extends { calculusIndex: number },
>(record: T): T & { calculusCategory: ReturnType<typeof calculusCategoryOf> } {
  return { ...record, calculusCategory: calculusCategoryOf(record.calculusIndex) }
}

function roundPercent(value: number) {
  return Math.round(value * 10) / 10
}

function currentPeriod() {
  const now = new Date()
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`
}

/**
 * Ringkasan pasien disusun ulang dari pemeriksaan `final` terbaru yang tersisa.
 * Baris `PatientVisit` sengaja tidak dihapus: tabel itu tidak punya `examinationId`, dan
 * satu pemeriksaan yang di-patch berulang kali bisa menulis beberapa baris visit identik.
 */
async function resyncPatientSummary(patientId: string, client: Prisma.TransactionClient) {
  const latest = await examinationRepository.findLatestFinalForPatient(patientId, client)

  if (!latest) {
    await examinationRepository.syncPatient(
      patientId,
      {
        calculusIndex: null,
        lastVisitAt: null,
        nextVisitAt: null,
        nextVisitClinician: null,
        controlTitle: null,
        controlNote: null,
        controlPriority: 'normal',
      },
      client,
    )
    return
  }

  await examinationRepository.syncPatient(
    patientId,
    {
      calculusIndex: latest.calculusIndex,
      lastVisitAt: latest.examDate,
      nextVisitAt: latest.nextVisitAt,
      nextVisitClinician: latest.nextVisitAt ? latest.examinerName : null,
      controlTitle: latest.nextVisitAt ? 'Kontrol Hasil Pemeriksaan' : null,
      controlNote: latest.nextVisitNote?.slice(0, 120) ?? null,
      controlPriority: calculusCategoryOf(latest.calculusIndex) === 'berat' ? 'urgent' : 'normal',
    },
    client,
  )
}

export const examinationService = {
  async list(query: ExaminationListQuery) {
    const { items, total } = await examinationRepository.findPage({
      where: buildWhere(query),
      page: query.page,
      pageSize: query.pageSize,
    })

    return {
      data: items.map(mapListItem),
      meta: { page: query.page, pageSize: query.pageSize, total },
    }
  },

  async stats(): Promise<ExaminationStatsDto> {
    const range = monthRange(currentPeriod())
    const [counts, aggregate, newThisMonth] = await Promise.all([
      Promise.all(
        calculusBands.map(band =>
          examinationRepository.countFinalByCalculus(calculusBandRange(band.category))),
      ),
      examinationRepository.aggregateFinalCalculus(),
      range
        ? examinationRepository.archiveCountInMonth(range.gte, range.lt)
        : Promise.resolve(0),
    ])

    const totalRecords = aggregate._count._all
    const averageCalculusIndex = roundScore(aggregate._avg.calculusIndex ?? 0)

    return {
      totalRecords,
      newThisMonth,
      averageCalculusIndex,
      averageCalculusCategory: calculusCategoryOf(averageCalculusIndex),
      distribution: calculusBands.map((band, index) => ({
        key: band.category,
        label: band.label,
        count: counts[index] ?? 0,
        percent:
          totalRecords === 0 ? 0 : roundPercent(((counts[index] ?? 0) / totalRecords) * 100),
      })),
    }
  },

  async getById(id: string) {
    const detail = await examinationRepository.findDetail(id)
    return detail ? withCalculusCategory(detail) : null
  },

  async getLatestByPatient(patientId: string) {
    const detail = await examinationRepository.findLatestByPatientId(patientId)
    return detail ? withCalculusCategory(detail) : null
  },

  async create(input: CreateExaminationInput) {
    const indexSummary = summarizeIndex(input.indexScores)
    const scalingCreate = input.scalingPerformed && input.scalingType
      ? buildScalingCreate({
          patientId: input.patientId,
          performedAt: input.examDate,
          examinerName: input.examinerName,
          scalingType: input.scalingType,
          quadrants: input.scalingQuadrants,
          note: input.scalingNote,
        })
      : null
    const data: Prisma.ExaminationCreateInput = {
      patient: { connect: { id: input.patientId } },
      ...(input.examinerId ? { examiner: { connect: { id: input.examinerId } } } : {}),
      examinerName: input.examinerName,
      examDate: input.examDate,
      chiefComplaint: input.chiefComplaint,
      bloodPressure: input.bloodPressure ?? null,
      heartRate: input.heartRate ?? null,
      heartRhythm: input.heartRhythm,
      gingivaCondition: input.gingivaCondition,
      mobilityDegree: input.mobilityDegree,
      mucosaCondition: input.mucosaCondition,
      prescriptionNote: input.prescriptionNote ?? null,
      hygieneDiagnosis: input.hygieneDiagnosis ?? null,
      planOfAction: input.planOfAction,
      status: input.status,
      nextVisitAt: input.nextVisitAt ?? null,
      nextVisitNote: input.nextVisitNote ?? null,
      ...indexSummary,
      indexScores: { create: toIndexScoreCreate(input.indexScores) },
      ...(scalingCreate ? { scalingRecord: { create: scalingCreate } } : {}),
    }

    return examinationRepository.transaction(async (client) => {
      const created = await examinationRepository.create(data, client)
      if (created.status === 'final') {
        await syncPatientRecord(
          {
            ...created,
            nextVisitAt: created.nextVisitAt ?? null,
            nextVisitNote: created.nextVisitNote ?? null,
            scaling: created.scalingRecord
              ? {
                  scalingType: created.scalingRecord.scalingType,
                  quadrants: created.scalingRecord.quadrants,
                }
              : null,
          },
          client,
        )
      }
      return withCalculusCategory(created)
    })
  },

  async update(id: string, input: UpdateExaminationInput) {
    const existing = await examinationRepository.findDetail(id)
    if (!existing)
      return null

    const indexScores = input.indexScores ?? existing.indexScores.map(row => ({
      fdiNumber: row.fdiNumber,
      surface: row.surface,
      calculusValue: row.calculusValue,
    }))

    const indexSummary = summarizeIndex(indexScores)
    const nextVisitAt = input.nextVisitAt === undefined ? existing.nextVisitAt : input.nextVisitAt
    const nextVisitNote
      = input.nextVisitNote === undefined ? existing.nextVisitNote : input.nextVisitNote

    const examDate = input.examDate ?? existing.examDate
    const examinerName = input.examinerName ?? existing.examinerName
    const scalingPerformed = input.scalingPerformed ?? Boolean(existing.scalingRecord)
    const scalingType = input.scalingType ?? existing.scalingRecord?.scalingType
    const scalingQuadrants
      = input.scalingQuadrants ?? existing.scalingRecord?.quadrants ?? 'Seluruh kuadran'
    const scalingNote
      = input.scalingNote !== undefined ? input.scalingNote : existing.scalingRecord?.note ?? null

    let scalingNested: Prisma.ScalingRecordUpdateOneWithoutExaminationNestedInput | undefined
    if (!scalingPerformed) {
      scalingNested = existing.scalingRecord ? { delete: true } : undefined
    }
    else if (scalingType) {
      scalingNested = existing.scalingRecord
        ? {
            update: {
              performedAt: examDate,
              scalingType,
              quadrants: scalingQuadrants,
              operatorName: examinerName,
              note: scalingNote,
            },
          }
        : {
            create: buildScalingCreate({
              patientId: existing.patientId,
              performedAt: examDate,
              examinerName,
              scalingType,
              quadrants: scalingQuadrants,
              note: scalingNote,
            }),
          }
    }

    const data: Prisma.ExaminationUpdateInput = {
      ...(input.examinerId === undefined
        ? {}
        : { examiner: input.examinerId ? { connect: { id: input.examinerId } } : { disconnect: true } }),
      ...(input.examinerName ? { examinerName: input.examinerName } : {}),
      ...(input.examDate ? { examDate: input.examDate } : {}),
      ...(input.chiefComplaint ? { chiefComplaint: input.chiefComplaint } : {}),
      ...(input.bloodPressure !== undefined ? { bloodPressure: input.bloodPressure } : {}),
      ...(input.heartRate !== undefined ? { heartRate: input.heartRate } : {}),
      ...(input.heartRhythm ? { heartRhythm: input.heartRhythm } : {}),
      ...(input.gingivaCondition ? { gingivaCondition: input.gingivaCondition } : {}),
      ...(input.mobilityDegree !== undefined ? { mobilityDegree: input.mobilityDegree } : {}),
      ...(input.mucosaCondition ? { mucosaCondition: input.mucosaCondition } : {}),
      ...(input.prescriptionNote !== undefined ? { prescriptionNote: input.prescriptionNote } : {}),
      ...(input.hygieneDiagnosis !== undefined ? { hygieneDiagnosis: input.hygieneDiagnosis } : {}),
      ...(input.planOfAction ? { planOfAction: input.planOfAction } : {}),
      ...(input.status ? { status: input.status } : {}),
      nextVisitAt: nextVisitAt ?? null,
      nextVisitNote: nextVisitNote ?? null,
      ...indexSummary,
      indexScores: { deleteMany: {}, create: toIndexScoreCreate(indexScores) },
      ...(scalingNested ? { scalingRecord: scalingNested } : {}),
    }

    return examinationRepository.transaction(async (client) => {
      const updated = await examinationRepository.update(id, data, client)
      if (updated.status === 'final') {
        await syncPatientRecord(
          {
            ...updated,
            nextVisitAt: nextVisitAt ?? null,
            nextVisitNote: nextVisitNote ?? null,
            scaling: updated.scalingRecord
              ? {
                  scalingType: updated.scalingRecord.scalingType,
                  quadrants: updated.scalingRecord.quadrants,
                }
              : null,
          },
          client,
        )
      }
      return { ...withCalculusCategory(updated), nextVisitAt, nextVisitNote }
    })
  },

  async remove(id: string) {
    const existing = await examinationRepository.findExisting(id)
    if (!existing)
      throw createApiError(404, 'Pemeriksaan tidak ditemukan.')

    return examinationRepository.transaction(async (client) => {
      const deleted = await examinationRepository.delete(id, client)
      if (existing.status === 'final')
        await resyncPatientSummary(deleted.patientId, client)
      return deleted
    })
  },
}
