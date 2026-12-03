<script lang="ts">
  import { PUBLIC_SRV_CONTACT_URL } from '$app/env/public';
  import Table, { type ColDefs } from '#lib/components/table.svelte';
  import type { FetchConnectsArgs, ReqOpts } from 'lib';
  import { getAnglesQuerySv } from 'lib/svelte';
  import { date, shrinked } from '#lib/components/table-cols.svelte';
  import { getContext } from 'svelte';

  const defs: ColDefs = {
    name: { title: "Content", render: shrinked, class: "min-w-32 max-w-48 truncate" },
    score: { title: "Score" },
    created_at: { title: "Created", render: date },
    updated_at: { title: "Updated", render: date },
  }

  const reload = getContext<{ key: number }>('leads/reload');

  const opts: ReqOpts<FetchConnectsArgs> = $state({
    baseURL: PUBLIC_SRV_CONTACT_URL,
    headers: {
      'X-REQ-ID': reload?.key?.toString() || ''
    }
  })
</script>

<Table defs={defs} queryFactory={getAnglesQuerySv} opts={opts}/>
