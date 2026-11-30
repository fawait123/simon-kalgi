<script setup lang="ts">
import type { IndexSurface } from '~~/shared/schemas/examination.schema'
import { ClipboardCheck } from 'lucide-vue-next'
import {
  calculusBands,
  formatScore,
  surfaceLabel,
} from '~~/shared/types/examination'
import { calculusBadgeClass, calculusCategoryLabel } from '~~/shared/types/patient'

const draft = useExaminationForm()
const {
  indexScores,
  calculusSum,
  calculusIndex,
  calculusCategory,
  activeBand,
  hygieneDiagnosis,
} = draft

const surfaceOptions = Object.entries(surfaceLabel) as [IndexSurface, string][]
const scaleOptions = [0, 1, 2, 3]

function setSurface(fdiNumber: number, value: unknown) {
  if (typeof value === 'string')
    draft.setIndexSurface(fdiNumber, value as IndexSurface)
}
</script>

<template>
  <section class="flex flex-col gap-space-md rounded-xl bg-surface-card p-space-lg shadow-sm">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <ClipboardCheck class="size-5 text-primary" aria-hidden="true" />
        <h2 class="font-headline-sm text-headline-sm font-semibold text-text-primary">
          2. Penilaian Calculus Index (CI-S)
        </h2>
      </div>
      <span class="font-caption text-caption text-text-muted">6 Gigi Indeks · Skala 0–3</span>
    </div>

    <div class="flex gap-space-md">
      <div class="min-w-[50vw] overflow-x-auto rounded-xl border border-border-subtle">
        <table class="w-full min-w-[560px] border-collapse text-left">
          <thead>
            <tr class="bg-surface-container-low">
              <th scope="col"
                class="px-3 py-2.5 font-table-header text-table-header uppercase tracking-wider text-text-secondary">
                Rahang &amp; Kuadran
              </th>
              <th scope="col"
                class="px-3 py-2.5 font-table-header text-table-header uppercase tracking-wider text-text-secondary">
                Gigi Indeks (FDI)
              </th>
              <th scope="col"
                class="px-3 py-2.5 font-table-header text-table-header uppercase tracking-wider text-text-secondary">
                Permukaan Uji
              </th>
              <th scope="col"
                class="px-3 py-2.5 font-table-header text-table-header uppercase tracking-wider text-text-secondary">
                Calculus Index (CI)
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in indexScores" :key="row.fdiNumber" class="border-t border-border-subtle align-middle">
              <td class="px-3 py-2.5">
                <span class="block font-body-sm text-body-sm font-medium text-text-primary">{{ row.jaw }}</span>
                <span class="block font-caption text-caption text-text-muted">{{ row.label }}</span>
              </td>
              <td class="px-3 py-2.5">
                <span
                  class="inline-flex size-8 items-center justify-center rounded-lg bg-primary-highlight font-label-md text-label-md font-bold text-primary-container">
                  {{ row.fdiNumber }}
                </span>
              </td>
              <td class="px-3 py-2.5">
                <Select :model-value="row.surface" @update:model-value="setSurface(row.fdiNumber, $event)">
                  <SelectTrigger class="h-9 w-[9.5rem] rounded-lg border-border-subtle bg-bg-canvas font-body-sm"
                    :aria-label="`Permukaan uji gigi ${row.fdiNumber}`">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem v-for="[value, label] in surfaceOptions" :key="value" :value="value">
                      {{ label }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </td>
              <td class="px-3 py-2.5">
                <div class="flex items-center gap-1" role="group"
                  :aria-label="`Calculus index gigi ${row.fdiNumber}`">
                  <button v-for="value in scaleOptions" :key="value" type="button"
                    class="size-8 rounded-lg border font-label-md text-label-md transition-colors"
                    :class="row.calculusValue === value
                      ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                      : 'border-border-subtle bg-surface-card text-text-secondary hover:border-primary-highlight hover:bg-primary-surface'" :aria-pressed="row.calculusValue === value"
                    @click="draft.setIndexValue(row.fdiNumber, value)">
                    {{ value }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="w-full grid grid-cols-1 gap-space-md rounded-xl bg-primary-surface p-space-lg">
        <h1 class="font-bold">Kalkulasi Otomatis CI-S</h1>
        <p class="font-caption text-caption text-text-muted">
          Formula: CI-S = Total Kalkulus / 6. Skor saat ini: {{ calculusSum }} kalkulus dari 6 gigi
          indeks · Rentang nilai 0.00 – 3.00.
        </p>
        <div class="flex flex-col gap-2.5">
          <div class="flex flex-col items-center w-full justify-between rounded-lg bg-surface-card px-3 py-2.5 shadow-sm">
            <div class="flex flex-col">
              <span class="text-xs text-text-secondary">CI-S (Calculus Index)</span>
            </div>
            <span class="font-headline-lg text-headline-lg font-bold text-status-warning">
              {{ formatScore(calculusIndex) }}/ <span class="font-caption font-normal text-caption text-text-muted">
                {{ calculusSum }}/18
              </span>
            </span>
          </div>

          <div
            class="flex items-center justify-between rounded-lg border border-primary-highlight bg-surface-card px-3 py-3">
            <div class="flex flex-col">
              <span class="font-label-md text-label-md font-semibold text-text-primary">Kategori CI-S</span>
              <span class="rounded-full border px-2 py-0.5 font-label-sm text-label-sm font-semibold"
                :class="calculusBadgeClass[calculusCategory]">
                {{ calculusCategoryLabel[calculusCategory] }}
              </span>
            </div>
            <span class="font-metric-display text-metric-display font-bold leading-none text-primary">
              {{ formatScore(calculusIndex) }}
            </span>
          </div>
        </div>

        <div class="flex flex-col justify-center gap-2.5 lg:col-span-1">
          <span class="font-table-header text-table-header uppercase tracking-wider text-text-secondary">
            Klasifikasi Kalkulus
          </span>
          <div class="flex h-3 w-full overflow-hidden rounded-full bg-surface-container">
            <span v-for="band in calculusBands" :key="band.category"
              :class="[band.barClass, activeBand?.category === band.category ? 'opacity-100' : 'opacity-30']"
              :style="{ width: band.width }" aria-hidden="true" />
          </div>
          <ul class="flex flex-col gap-1.5 pt-1">
            <li v-for="band in calculusBands" :key="band.category" class="flex items-center gap-2 font-caption text-caption"
              :class="activeBand?.category === band.category ? 'font-semibold text-text-primary' : 'text-text-muted'">
              <span :class="['size-2.5 rounded-full', band.barClass]" aria-hidden="true" />
              <span class="flex-1">{{ band.label }}</span>
              <span v-if="activeBand?.category === band.category"
                :class="['font-label-sm text-label-sm', band.textClass]">
                ● Aktif
              </span>
            </li>
          </ul>
        </div>

        <div class="flex flex-col gap-1.5">
          <Label for="examination-hygiene" class="font-label-md text-label-md text-text-primary">
            Diagnosa Higienitas &amp; Rencana Motivasi
          </Label>
          <Textarea id="examination-hygiene" v-model="hygieneDiagnosis" rows="5"
            class="resize-none rounded-lg bg-surface-card font-body-md focus:bg-surface-container-low"
            placeholder="Interpretasi klinis indeks kalkulus, rekomendasi scaling, dan edukasi hygiene..." />
        </div>
      </div>
    </div>
  </section>
</template>
