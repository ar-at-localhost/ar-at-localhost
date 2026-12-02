<script lang="ts" module>
  import { format } from 'date-fns';
  export { date };
</script>

{#snippet date(_: string, v: string)}
  {format(v, 'yyyy-MM-dd HH:mm')}
{/snippet}
