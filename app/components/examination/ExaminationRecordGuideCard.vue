<script setup lang="ts">
import type { CalculusCategory } from '~~/shared/schemas/patient.schema'
import { BookOpenCheck, CircleCheck, Info, ShieldCheck, TriangleAlert } from 'lucide-vue-next'
import { calculusBands, calculusIndexTeeth } from '~~/shared/types/examination'
import { calculusCategoryLabel } from '~~/shared/types/patient'

const toneClass: Record<CalculusCategory, { card: string, title: string, action: string }> = {
  bebas: {
    card: 'bg-status-success-bg',
    title: 'text-status-success',
    action: 'text-status-success',
  },
  ringan: {
    card: 'bg-status-info-bg',
    title: 'text-status-info',
    action: 'text-status-info',
  },
  sedang: {
    card: 'bg-status-warning-bg',
    title: 'text-status-warning',
    action: 'text-status-warning',
  },
  berat: {
    card: 'bg-status-danger-bg',
    title: 'text-status-danger',
    action: 'text-status-danger',
  },
}

const bandMeta: Record<CalculusCategory, { description: string, action: string }> = {
  bebas: {
    description: 'Tidak ada deposit kalkulus pada permukaan gigi indeks yang diperiksa.',
    action: 'Tindakan: Edukasi hygiene & kontrol berkala',
  },
  ringan: {
    description: 'Deposit kalkulus tipis menutupi hingga 1/3 permukaan gigi indeks.',
    action: 'Tindakan: Edukasi teknik menyikat & evaluasi',
  },
  sedang: {
    description: 'Deposit kalkulus menutupi > 1/3 hingga ≤ 2/3 permukaan gigi indeks.',
    action: 'Tindakan: Scaling supragingiva & edukasi',
  },
  berat: {
    description: 'Deposit kalkulus tebal menutupi > 2/3 permukaan atau meluas subgingiva.',
    action: 'Tindakan: Scaling, root planing, & terapi periodontal',
  },
}

const bandIcon = {
  bebas: CircleCheck,
  ringan: ShieldCheck,
  sedang: Info,
  berat: TriangleAlert,
} satisfies Record<CalculusCategory, typeof CircleCheck>

const surfaceShortLabel: Record<string, string> = {
  buccal: 'fasial',
  labial: 'labial',
  lingual: 'lingual',
  palatal: 'palatal',
}

const indexTeethNote = calculusIndexTeeth
  .map(spec => `${spec.fdiNumber} (${surfaceShortLabel[spec.surface] ?? spec.surface})`)
  .join(', ')
</script>

<template>
  <div class="flex h-full flex-col gap-space-md rounded-xl bg-surface-card p-space-md shadow-sm xl:col-span-8">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <span class="flex size-9 items-center justify-center rounded-lg bg-primary-surface text-primary">
          <ShieldCheck class="size-5" aria-hidden="true" />
        </span>
        <h2 class="font-headline-sm text-headline-sm text-text-primary">
          Panduan Standar Calculus Index-Simplified (CI-S)
        </h2>
      </div>
      <span class="font-caption text-caption text-text-muted">Formula: CI-S = Total Kalkulus / 6</span>
    </div>

    <div class="grid grid-cols-1 gap-space-sm md:grid-cols-2 xl:grid-cols-4">
      <div
        v-for="band in calculusBands"
        :key="band.category"
        class="flex flex-col gap-1 rounded-lg p-space-sm"
        :class="toneClass[band.category].card"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="font-label-md text-label-md font-bold" :class="toneClass[band.category].title">
            Skor {{ band.min.toFixed(2) }} - {{ band.max.toFixed(2) }} ({{ calculusCategoryLabel[band.category].split(' ')[0] }})
          </span>
          <component :is="bandIcon[band.category]" class="size-[18px] shrink-0" :class="toneClass[band.category].title" aria-hidden="true" />
        </div>
        <p class="mt-1 font-caption text-caption leading-relaxed text-text-secondary">
          {{ bandMeta[band.category].description }}
        </p>
        <span class="mt-2 font-label-sm text-label-sm font-semibold" :class="toneClass[band.category].action">
          {{ bandMeta[band.category].action }}
        </span>
      </div>
    </div>

    <div class="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2">
      <span class="font-caption text-caption text-text-muted">*Gigi Indeks CI-S: {{ indexTeethNote }}.</span>
      <span class="inline-flex items-center gap-1.5 font-caption text-caption text-text-muted">
        <BookOpenCheck class="size-4" aria-hidden="true" />
        Dinilai pada 6 gigi indeks, 1 permukaan per gigi (skala 0–3).
      </span>
    </div>
  </div>
</template>
