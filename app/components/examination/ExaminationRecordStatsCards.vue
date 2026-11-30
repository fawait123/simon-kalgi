<script setup lang="ts">
import type { CalculusCategory } from '~~/shared/schemas/patient.schema'
import type { ExaminationStatsDto } from '~~/shared/types/examination'
import { AlertTriangle, FileText, ShieldCheck, ShieldQuestion, Smile } from 'lucide-vue-next'
import { calculusBands } from '~~/shared/types/examination'
import { calculusCategoryLabel } from '~~/shared/types/patient'

const props = defineProps<{
  stats?: ExaminationStatsDto | null
  isPending?: boolean
}>()

const iconOf = {
  bebas: ShieldCheck,
  ringan: Smile,
  sedang: ShieldQuestion,
  berat: AlertTriangle,
} satisfies Record<CalculusCategory, typeof Smile>

const toneOf = {
  bebas: { chip: 'bg-status-success-bg text-status-success', text: 'text-status-success' },
  ringan: { chip: 'bg-status-info-bg text-status-info', text: 'text-status-info' },
  sedang: { chip: 'bg-status-warning-bg text-status-warning', text: 'text-status-warning' },
  berat: { chip: 'bg-status-danger-bg text-status-danger', text: 'text-status-danger' },
} satisfies Record<CalculusCategory, { chip: string, text: string }>

const cards = calculusBands.map(band => ({
  key: band.category,
  title: `CI-S ${calculusCategoryLabel[band.category]}`,
  range: band.label,
  tone: toneOf[band.category],
  icon: iconOf[band.category],
}))

const segmentOf = (category: CalculusCategory) =>
  props.stats?.distribution.find(segment => segment.key === category)

const percentText = (category: CalculusCategory) => {
  const segment = segmentOf(category)
  return segment ? `${segment.percent}% dari total` : 'Belum ada data'
}
</script>

<template>
  <div class="grid grid-cols-1 gap-space-md sm:grid-cols-2 lg:grid-cols-5">
    <template v-if="isPending || !stats">
      <div v-for="card in 5" :key="card" class="flex flex-col gap-2 rounded-xl bg-surface-card p-space-md shadow-sm">
        <Skeleton class="h-3 w-40" />
        <Skeleton class="h-8 w-16" />
        <Skeleton class="h-3 w-28" />
      </div>
    </template>

    <template v-else>
      <div class="flex flex-col justify-between gap-space-sm rounded-xl bg-surface-card p-space-md shadow-sm">
        <div class="flex items-center justify-between gap-2">
          <span class="font-label-md text-label-md text-text-muted">Total Rekam Pemeriksaan</span>
          <span class="flex size-8 items-center justify-center rounded-full bg-primary-surface text-primary">
            <FileText class="size-[18px]" aria-hidden="true" />
          </span>
        </div>
        <p class="flex items-baseline gap-2">
          <span class="font-metric-display text-metric-display text-text-primary">{{ stats.totalRecords }}</span>
          <span class="font-caption text-caption text-text-muted">Rekam</span>
        </p>
        <p class="flex items-center gap-1.5">
          <span class="rounded bg-status-success-bg px-1.5 py-0.5 font-label-sm text-label-sm text-status-success">
            +{{ stats.newThisMonth }}
          </span>
          <span class="font-caption text-caption text-text-muted">Pemeriksaan bulan ini</span>
        </p>
      </div>

      <div
        v-for="card in cards"
        :key="card.key"
        class="flex flex-col justify-between gap-space-sm rounded-xl bg-surface-card p-space-md shadow-sm"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="font-label-md text-label-md text-text-muted">{{ card.title }}</span>
          <span class="flex size-8 items-center justify-center rounded-full" :class="card.tone.chip">
            <component :is="card.icon" class="size-[18px]" aria-hidden="true" />
          </span>
        </div>
        <p class="flex items-baseline gap-2">
          <span class="font-metric-display text-metric-display" :class="card.tone.text">
            {{ segmentOf(card.key)?.count ?? 0 }}
          </span>
          <span class="font-caption text-caption text-text-muted">Rekam</span>
        </p>
        <div class="flex items-center justify-between gap-2">
          <span
            class="rounded px-1.5 py-0.5 font-label-sm text-label-sm font-semibold"
            :class="card.tone.chip"
          >
            {{ percentText(card.key) }}
          </span>
          <span class="font-caption text-caption text-text-muted">{{ card.range }}</span>
        </div>
      </div>
    </template>
  </div>
</template>
