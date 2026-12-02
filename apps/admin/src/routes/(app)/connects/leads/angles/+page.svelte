<script lang="ts">
  import { PUBLIC_SRV_CONTACT_URL } from '$app/env/public';
  import Table, { type ColDefs } from '#lib/components/table.svelte';
  import type { FetchConnectsArgs, ReqOpts } from 'lib';
  import { getAnglesQuerySv } from 'lib/svelte';
  import { date } from '#lib/components/table-cols.svelte';

  const defs: ColDefs = {
    name: { title: "Name" },
    score: { title: "Score" },
    created_at: { title: "Created", render: date },
    updated_at: { title: "Updated", render: date },
  }

  const opts: ReqOpts<FetchConnectsArgs> = {
    baseURL: PUBLIC_SRV_CONTACT_URL,
  }
</script>

<Table defs={defs} queryFactory={getAnglesQuerySv} opts={opts}/>
