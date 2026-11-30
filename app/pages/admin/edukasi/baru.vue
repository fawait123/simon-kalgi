<script setup lang="ts">
import { ArrowLeft, ChevronRight } from 'lucide-vue-next'

definePageMeta({ layout: 'admin', title: 'Tambah Materi Edukasi' })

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
        <span class="font-body-lg text-body-lg text-primary">Tambah Materi</span>
      </p>
      <h1 class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">
        Tambah Materi Edukasi
      </h1>
      <p class="max-w-3xl font-body-md text-body-md text-text-secondary">
        Lengkapi detail materi, pilih kategori dan format, lalu tentukan status terbit.
      </p>
    </div>

    <Button type="button" variant="outline" class="flex w-fit items-center gap-2 font-label-md text-label-md" @click="backToList">
      <ArrowLeft class="size-4" aria-hidden="true" />
      Kembali ke Daftar Materi
    </Button>

    <EducationArticleForm @saved="backToList" @cancel="backToList" />
  </section>
</template>
