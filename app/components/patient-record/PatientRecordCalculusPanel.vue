<script setup lang="ts">
import type { ExaminationDetailDto } from '~~/shared/types/examination'
import { calculusBands, formatScore, scalingTypeLabel, surfaceLabel } from '~~/shared/types/examination'
import { calculusBadgeClass, calculusCategoryLabel } from '~~/shared/types/patient'
import { formatDateId } from '~/lib/format'

defineProps<{
  detail: ExaminationDetailDto
}>()

/** Skor CI-S adalah rata-rata 6 gigi indeks dengan skala 0 - 3. */
const CALCULUS_SCALE_MAX = 3

/** Posisi dihitung sebagai persen dari lebar penuh pita kategori. */
function markerPercent(score: number) {
  return Math.min(100, Math.max(0, (score / CALCULUS_SCALE_MAX) * 100))
}
</script>

<template>
  <section class="flex flex-col gap-space-md rounded-xl border border-border-subtle bg-surface-card p-space-lg shadow-sm">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="font-headline-sm text-headline-sm font-bold text-text-primary">
        Evaluasi Indeks Kalkulus (CI-S)
      </h2>
      <span
        class="rounded border px-2 py-1 font-label-sm text-label-sm font-semibold"
        :class="calculusBadgeClass[detail.calculusCategory]"
      >
        {{ calculusCategoryLabel[detail.calculusCategory] }}
      </span>
    </div>

    <div class="grid grid-cols-1 gap-space-sm sm:grid-cols-3">
      <div class="flex flex-col gap-1 rounded-lg border border-primary/20 bg-primary-surface/60 p-space-md sm:col-span-2">
        <span class="font-caption text-caption uppercase tracking-wider text-text-muted">Skor CI-S</span>
        <span class="font-metric-display text-metric-display font-bold text-text-primary">{{
          formatScore(detail.calculusIndex) }}</span>
        <span class="font-caption text-caption text-text-muted">Rata-rata 6 gigi indeks · skala 0–3</span>
      </div>
      <div class="flex flex-col gap-1 rounded-lg bg-bg-canvas p-space-md">
        <span class="font-caption text-caption uppercase tracking-wider text-text-muted">Gigi Dinilai</span>
        <span class="font-metric-display text-metric-display font-bold text-text-primary">{{
          detail.indexScores.length }}</span>
        <span class="font-caption text-caption text-text-muted">Gigi indeks standar</span>
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <div class="relative flex h-3 w-full overflow-hidden rounded-full">
        <div
          v-for="band in calculusBands"
          :key="band.category"
          class="h-full"
          :class="band.barClass"
          :style="{ width: band.width }"
          :title="band.label"
        />
      </div>
      <div class="relative h-6">
        <span
          class="absolute top-0 flex -translate-x-1/2 flex-col items-center"
          :style="{ left: `${markerPercent(detail.calculusIndex)}%` }"
        >
          <span class="h-2 w-0.5 rounded bg-text-primary" aria-hidden="true" />
          <span class="whitespace-nowrap font-caption text-caption font-semibold text-text-primary">
            Posisi Anda: {{ formatScore(detail.calculusIndex) }}
          </span>
        </span>
      </div>
      <div class="grid grid-cols-2 gap-1 sm:grid-cols-4">
        <span
          v-for="band in calculusBands"
          :key="band.category"
          class="flex items-center gap-1.5 font-caption text-caption text-text-secondary"
        >
          <span class="size-2.5 shrink-0 rounded-full" :class="band.barClass" aria-hidden="true" />
          <span class="min-w-0 truncate">{{ band.label }}</span>
        </span>
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <h3 class="font-label-md text-label-md font-semibold text-text-primary">Hasil per gigi indeks</h3>
      <div class="overflow-hidden rounded-lg border border-border-subtle">
        <Table class="font-body-sm text-body-sm">
          <TableHeader class="bg-bg-canvas">
            <TableRow class="border-border-subtle hover:bg-transparent">
              <TableHead class="font-table-header text-table-header uppercase tracking-wider text-text-muted">FDI</TableHead>
              <TableHead class="font-table-header text-table-header uppercase tracking-wider text-text-muted">Permukaan</TableHead>
              <TableHead
                class="text-center font-table-header text-table-header uppercase tracking-wider text-text-muted">Kalkulus</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="score in detail.indexScores" :key="score.id" class="border-border-subtle">
              <TableCell class="font-semibold text-text-primary">{{ score.fdiNumber }}</TableCell>
              <TableCell class="text-text-secondary">{{ surfaceLabel[score.surface] }}</TableCell>
              <TableCell class="text-center font-mono text-text-primary">{{ score.calculusValue }}</TableCell>
            </TableRow>
            <TableRow v-if="detail.indexScores.length === 0" class="border-border-subtle">
              <TableCell colspan="3" class="py-space-lg text-center font-body-sm text-text-secondary">
                Pemeriksa belum mencatat skor kalkulus pada rekaman ini.
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
      <p class="font-caption text-caption text-text-muted">
        Dinilai pada 6 gigi indeks, satu permukaan tiap gigi, dengan skala 0 (bersih) sampai 3 (deposit karang berat).
      </p>
    </div>

    <div v-if="detail.scalingRecord" class="flex flex-col gap-2">
      <h3 class="font-label-md text-label-md font-semibold text-text-primary">Tindakan Scaling</h3>
      <dl class="grid grid-cols-1 gap-2 rounded-lg bg-bg-canvas p-space-md font-body-sm text-body-sm sm:grid-cols-2">
        <div class="flex flex-col gap-0.5">
          <dt class="font-caption text-caption text-text-muted">Jenis</dt>
          <dd class="font-semibold text-text-primary">{{ scalingTypeLabel[detail.scalingRecord.scalingType] }}</dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="font-caption text-caption text-text-muted">Tanggal Tindakan</dt>
          <dd class="text-text-secondary">{{ formatDateId(detail.scalingRecord.performedAt) }}</dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="font-caption text-caption text-text-muted">Kuadran</dt>
          <dd class="text-text-secondary">{{ detail.scalingRecord.quadrants }}</dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="font-caption text-caption text-text-muted">Operator</dt>
          <dd class="text-text-secondary">{{ detail.scalingRecord.operatorName }}</dd>
        </div>
        <div v-if="detail.scalingRecord.note" class="flex flex-col gap-0.5 sm:col-span-2">
          <dt class="font-caption text-caption text-text-muted">Catatan</dt>
          <dd class="text-text-secondary">{{ detail.scalingRecord.note }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
