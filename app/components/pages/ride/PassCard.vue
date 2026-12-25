<script setup lang="ts">
const props = defineProps(['id', 'name', 'ele', 'countries'])
</script>

<template>
  <li :id="id" class="rounded-lg bg-white p-4" :style="{ order: props.ele * -1 }">
    <p class="flex items-center justify-between gap-4">
      <span class="text-xl">
        {{ props.name }}
      </span>
      <span class="pl-1 text-base text-gray-500"> {{ props.ele }}m </span>
    </p>
    <p class="text-gray-500">
      {{ props.countries.join(' / ') }}
    </p>
  </li>
</template>
