import type { Prisma } from '@prisma/client'
import { prisma } from '~~/server/utils/prisma'
import { calculusBandRange } from '~~/shared/types/examination'

export const dashboardRepository = {
  countPatients() {
    return prisma.patient.count()
  },

  countPatientsCreatedBetween(gte: Date, lt: Date) {
    return prisma.patient.count({ where: { createdAt: { gte, lt } } })
  },

  countAdultPatients(cutoff: Date) {
    return prisma.patient.count({ where: { birthDate: { lte: cutoff } } })
  },

  /** Opsi B: distinct pasien yang pernah punya CI > 0 pada pemeriksaan final. */
  countPatientsWithCalculus() {
    return prisma.patient.count({
      where: {
        examinations: { some: { status: 'final', calculusIndex: { gt: 0 } } },
      },
    })
  },

  async countPatientsWithScaling() {
    const rows = await prisma.scalingRecord.findMany({
      where: { examination: { status: 'final' } },
      select: { patientId: true },
      distinct: ['patientId'],
    })
    return rows.length
  },

  countPatientsNeedingControl(until: Date) {
    return prisma.patient.count({ where: { nextVisitAt: { not: null, lte: until } } })
  },

  groupWorkerRoleAndStatus() {
    return prisma.healthWorker.groupBy({
      by: ['role', 'status'],
      _count: { _all: true },
    })
  },

  countFinalExaminations() {
    return prisma.examination.count({ where: { status: 'final' } })
  },

  countFinalExaminationsBetween(gte: Date, lt: Date) {
    return prisma.examination.count({ where: { status: 'final', examDate: { gte, lt } } })
  },

  /** Kasus yang butuh tindakan: kalkulus berat pada rekaman final. */
  countClinicalActionCases() {
    return prisma.examination.count({
      where: {
        status: 'final',
        calculusIndex: calculusBandRange('berat'),
      },
    })
  },

  /** Baris ringan untuk dibucket per bulan di service (tanpa raw query). */
  findFinalExamActivity(since: Date) {
    return prisma.examination.findMany({
      where: { status: 'final', examDate: { gte: since } },
      select: { examDate: true, planOfAction: true },
    })
  },

  countFinalByCalculus(range: Prisma.FloatFilter) {
    return prisma.examination.count({
      where: { status: 'final', calculusIndex: range },
    })
  },

  aggregateFinalCalculus() {
    return prisma.examination.aggregate({
      where: { status: 'final' },
      _count: { _all: true },
      _avg: { calculusIndex: true },
    })
  },
}
