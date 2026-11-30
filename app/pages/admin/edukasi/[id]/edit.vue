<script setup lang="ts">
import { AlertTriangle, ArrowLeft, ChevronRight } from 'lucide-vue-next'
import { useEducationQuery } from '~/composables/queries/useEducationQueries'

definePageMeta({ layout: 'admin', title: 'Edit Materi Edukasi' })

const route = useRoute()

const articleId = computed(() => {
  const value = route.params.id
  return typeof value === 'string' && value ? value : null
})

const articleQuery = useEducationQuery(() => articleId.value)
const article = computed(() => articleQuery.data.value?.data ?? null)

const errorStatus = computed(
  () => (articleQuery.error.value as { statusCode?: number } | null)?.statusCode,
)
const errorText = computed(() => {
  if (!articleQuery.error.value)
    return undefined
  const message = (articleQuery.error.value as { statusMessage?: string }).statusMessage
  if (errorStatus.value === 404 || errorStatus.value === 400)
    return message ?? 'Materi edukasi tidak ditemukan.'
  return message ?? 'Materi edukasi gagal dimuat. Coba muat ulang.'
})

function backToList() {
  return navigateTo('/admin/edukasi')
}
</script>

<template>
  <section class="mx-auto flex w-full max-w-[1100px] flex-col gap-space-lg p-space-xl">
    <div class="flex flex-col gap-1">
      <p class="flex items-center gap-1 font-body-sm text-body-sm text-text-muted">
        <NuxtLink to="/admin/edukasi" class="hover:text-primary">
          Materi Edukasi
        </NuxtLink>
        <ChevronRight class="size-4" aria-hidden="true" />
        <span class="font-body-lg text-body-lg text-primary">Edit Materi</span>
      </p>
      <h1 class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">
        Edit Materi Edukasi
      </h1>
      <p class="max-w-3xl font-body-md text-body-md text-text-secondary">
        Perbarui konten, status terbit, dan prioritas rekomendasi materi ini.
      </p>
    </div>

    <Button type="button" variant="outline" class="flex w-fit items-center gap-2 font-label-md text-label-md" @click="backToList">
      <ArrowLeft class="size-4" aria-hidden="true" />
      Kembali ke Daftar Materi
    </Button>

    <div
      v-if="articleQuery.isPending.value"
      class="flex flex-col gap-space-md rounded-xl border border-border-subtle bg-surface-card p-space-xl shadow-sm"
    >
      <Skeleton class="h-6 w-40" />
      <Skeleton class="h-10 w-full" />
      <div class="grid grid-cols-1 gap-space-md sm:grid-cols-2">
        <Skeleton class="h-10 w-full" />
        <Skeleton class="h-10 w-full" />
      </div>
      <Skeleton class="h-20 w-full" />
      <Skeleton class="h-48 w-full" />
    </div>

    <div
      v-else-if="articleQuery.isError.value"
      class="flex flex-col items-center gap-space-md rounded-xl border border-status-danger/30 bg-status-danger-bg/40 p-space-xl text-center"
    >
      <span class="flex size-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger">
        <AlertTriangle class="size-5" aria-hidden="true" />
      </span>
      <div class="flex flex-col gap-1">
        <p class="font-label-md text-label-md text-text-primary">
          {{ errorStatus === 404 ? 'Materi tidak ditemukan' : 'Gagal memuat materi' }}
        </p>
        <p class="font-body-sm text-body-sm text-text-secondary">{{ errorText }}</p>
      </div>
      <Button type="button" variant="outline" class="font-label-md text-label-md" @click="articleQuery.refetch()">
        Muat Ulang
      </Button>
    </div>

    <EducationArticleForm
      v-else-if="article"
      :key="article.id"
      :initial="article"
      @saved="backToList"
      @cancel="backToList"
    />
  </section>
</template>
