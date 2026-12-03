<script lang="ts" module>
  import { format } from 'date-fns';
  import type { ColDef } from './table.svelte';
  export { date, shrinked };
</script>

{#snippet date(_: string, v: string)}
  {format(v, 'yyyy-MM-dd HH:mm')}
{/snippet}

{#snippet shrinked(_: string, v: string, def: ColDef)}
  <span title={v} style:width={`${def.width || 256}px`} class="text-ellipsis">{v}</span>
{/snippet}
