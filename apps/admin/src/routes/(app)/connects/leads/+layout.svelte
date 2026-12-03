<script lang="ts">
  import { PUBLIC_SRV_CONTACT_URL } from '$app/env/public';
  import { mkOpts } from "#lib";
  import LlmConfig from "#lib/components/llm-config.svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { Briefcase, BriefcasePlus, CircleCheck, LoaderCircle, Menu, Search, SearchIcon } from '@lucide/svelte';
  import { findLeadsMutationSv, getAnglesQuerySv, syncLeadAnglesMutationSv } from "lib/svelte";
  import { Button } from "ui/svelte/button/index";
  import { Popover, PopoverContent, PopoverTrigger } from "ui/svelte/popover/index";
  import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from 'ui/svelte/dropdown-menu/index';
  import Separator from 'ui/svelte/separator/separator.svelte';
  import { createForm, Field, Form } from '@formisch/svelte';
  import FieldWrapper from '#lib/components/field-wrapper.svelte';
  import Input from 'ui/svelte/input/input.svelte';
  import { format } from 'date-fns';
  import { findLeadsBodySchema, type FindLeadsBody } from 'lib';
  import { Select, SelectContent, SelectItem, SelectTrigger } from 'ui/svelte/select/index';
  import { setContext } from 'svelte';

  const { children } = $props();
  type Sheet = 'sync-portfolio' | 'jd-to-lead' | 'find-leads';
  let reload = $state(0);
  let sheet = $state<Sheet>()
  const leadsPage = $derived(page.route.id == '/(app)/connects/leads');
  const anglesPage = $derived(page.route.id == '/(app)/connects/leads/angles');

  const sheetTitle: Record<Sheet, string> = {
    'find-leads': 'Leads Finder',
    'jd-to-lead': 'Job Description to Lead',
    'sync-portfolio': 'Sync Portfolio'
  }; 

  const title = $derived(sheetTitle[sheet!]);

  const findAngles = getAnglesQuerySv({
    srvArgs: mkOpts({
      baseURL: PUBLIC_SRV_CONTACT_URL,
      query: {
        page: 1,
        limit: 50
      }
    })
  })

  const angles = $derived((findAngles?.data?.items || []).slice(0, 10))
  const defaultAngle = $derived(angles.at(0))

  const findForm = createForm({
    schema: findLeadsBodySchema,

    initialInput: {
      date: format(new Date(), 'yyyy-MM-dd'),
      count: 5
    }
  })

  const find = findLeadsMutationSv({
    srvArgs: mkOpts({
      baseURL: PUBLIC_SRV_CONTACT_URL
    })
  });

  const onFind = async (body: FindLeadsBody) => {
    find.mutateAsync({
      body
    }).then(() => {
      setTimeout(() => {
        find.reset()
      }, 5000)
    });
  }

  const sync = syncLeadAnglesMutationSv({
    srvArgs: mkOpts({
      baseURL: PUBLIC_SRV_CONTACT_URL
    })
  });

  const syncAngles = () => {
    sync.mutateAsync({}).then(() => reload = reload + 1);
  }

  setContext('leads/reload', {
    get key() {
      return reload;
    }
  });
</script>

<div class="w-full h-full">
  {@render children()}

  <div class="absolute top-1 right-2 flex flex-row gap-1">
    {#if anglesPage}
      <Button variant="ghost" onclick={syncAngles} disabled={sync.isPending}>
        {#if sync.isPending}
          <LoaderCircle data-icon="inline-start" class="animate-spin" />
        {/if}
        Sync now
      </Button>
    {:else if leadsPage}
      <Popover>
        <PopoverTrigger>
          <Button variant="ghost" disabled={!!find.data}>
            {#if find.data}
              <CircleCheck data-icon="inline-start" />
            {:else}
              <SearchIcon data-icon="inline-start" />
            {/if}

            Find more
          </Button>
        </PopoverTrigger>

        <PopoverContent>
          <div class="flex flex-col gap-2">
            <Form of={findForm} onsubmit={onFind} id="find-leads-form" class="flex flex-col gap-2">
              <Field of={findForm} path={['date']}>
                <FieldWrapper title="Search date" of={findForm} path={['date']}>
                  {#snippet children(field)}
                    <Input {...field.props} value={field.input} type='date' placeholder="Search date" readonly />
                  {/snippet}
                </FieldWrapper>
              </Field>

              <Field of={findForm} path={['search']}>
                <FieldWrapper title="Search angle" of={findForm} path={['search']}>
                  {#snippet children(field)}
                    <Select value={field.input || defaultAngle?.name || ''} type="single" onValueChange={field.onInput}>
                      <SelectTrigger>{field.input || "Search Angle"}</SelectTrigger>

                      <SelectContent>
                        {#each findAngles?.data?.items?.slice(0, 10) as item}
                          <SelectItem value={item.name}>{item.name}</SelectItem>
                        {/each}
                      </SelectContent>
                    </Select>
                  {/snippet}
                </FieldWrapper>
              </Field>

              <Field of={findForm} path={['count']}>
                <FieldWrapper title="Max. results" of={findForm} path={['count']}>
                  {#snippet children(field)}
                    <Input {...field.props} value={field.input} type='number' min={5} max={10} placeholder="Max results" />
                  {/snippet}
                </FieldWrapper>
              </Field>
            </Form>

            <Separator />

            {#if find.error}
              <span class="text-xs text-destructive">
                {find.error.message}
              </span>
            {/if}

            <Button class="w-full" type="submit" form="find-leads-form" disabled={find.isPending}>

              {#if find.isPending}
                <LoaderCircle data-icon="inline-start" class="animate-spin" />
              {:else}
                <SearchIcon data-icon="inline-start" />
              {/if}

              Find more leads
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <Button variant="ghost" onclick={() => goto('/connects/leads/new')}>
        Add New
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger>
          <Button variant='link'>
            <Menu data-icon="inline-start" />
            Menu
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent class="min-w-40">
          <DropdownMenuGroup>
            <DropdownMenuItem onclick={() => goto("/connects/leads/angles") }>
              <Search data-icon="inline-start" />
              Search Angles
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuGroup>
            <DropdownMenuLabel>LLM Configs</DropdownMenuLabel>
            <DropdownMenuItem onclick={() => sheet = "find-leads" }>
              <Search data-icon="inline-start" />
              Lead Finder
            </DropdownMenuItem>

            <DropdownMenuItem onclick={() => sheet = "jd-to-lead" }>
              <BriefcasePlus data-icon="inline-start" />
              Job to Lead
            </DropdownMenuItem>

            <DropdownMenuItem onclick={() => sheet = "sync-portfolio" }>
              <Briefcase data-icon="inline-start" />
              Portfolio Sync
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {#if sheet}
        <LlmConfig id={sheet} open={true} title={title} onClose={() => sheet = undefined}>
        </LlmConfig>
      {/if}
    {/if}
  </div>
</div>
