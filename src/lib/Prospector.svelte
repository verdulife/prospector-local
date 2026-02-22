<script>
  import prospectos from "./data/prospectos.json";
  import { Input } from "$lib/components/ui/input";

  let filtro = "";
  let prioridad = "todas";
  let tipoSeleccionado = "todos";
  let seleccionado = null;

  const prioridades = ["todas", "alta", "media", "baja"];

  $: tipos = ["todos", ...new Set(prospectos.map((p) => p.query))];

  $: filtrados = prospectos.filter((p) => {
    const matchTexto =
      p.nombre.toLowerCase().includes(filtro.toLowerCase()) ||
      p.direccion.toLowerCase().includes(filtro.toLowerCase());
    const matchPrioridad =
      prioridad === "todas" ||
      (prioridad === "alta" && p.score >= 75) ||
      (prioridad === "media" && p.score >= 50 && p.score < 75) ||
      (prioridad === "baja" && p.score < 50);
    const matchTipo =
      tipoSeleccionado === "todos" || p.query === tipoSeleccionado;
    return matchTexto && matchPrioridad && matchTipo;
  });
</script>

<div class="max-w-6xl mx-auto p-6 space-y-6 dark">
  <h1 class="text-2xl font-bold">Prospectos locales</h1>

  <div class="flex gap-4 items-center">
    <Input
      bind:value={filtro}
      placeholder="Buscar por nombre o dirección..."
      class="max-w-sm"
    />
    <div class="flex gap-2">
      {#each prioridades as p}
        <button
          class="px-3 py-1 rounded-full text-sm border transition-colors"
          class:bg-foreground={prioridad === p}
          class:text-background={prioridad === p}
          on:click={() => (prioridad = p)}
        >
          {p.charAt(0).toUpperCase() + p.slice(1)}
        </button>
      {/each}
    </div>

    <select
      bind:value={tipoSeleccionado}
      class="border rounded-md px-3 py-1 text-sm bg-background"
    >
      {#each tipos as tipo}
        <option value={tipo}
          >{tipo.charAt(0).toUpperCase() + tipo.slice(1)}</option
        >
      {/each}
    </select>
  </div>

  <p class="text-sm text-muted-foreground">{filtrados.length} negocios</p>

  <div class="rounded-md border">
    <table class="w-full text-sm">
      <thead class="border-b bg-muted/50">
        <tr>
          <th class="p-3 text-left font-medium">Score</th>
          <th class="p-3 text-left font-medium">Nombre</th>
          <th class="p-3 text-left font-medium">Teléfono</th>
          <th class="p-3 text-left font-medium">Web</th>
          <th class="p-3 text-left font-medium">Dirección</th>
        </tr>
      </thead>
      <tbody>
        {#each filtrados as p}
          <tr
            class="border-b hover:bg-muted/30 transition-colors cursor-pointer"
            on:click={() => (seleccionado = p)}
          >
            <td class="p-3">
              <span
                class="font-bold {p.score >= 75
                  ? 'text-red-500'
                  : p.score >= 50
                    ? 'text-yellow-500'
                    : 'text-slate-400'}"
              >
                {p.score}
              </span>
            </td>
            <td class="p-3 font-medium">{p.nombre}</td>
            <td class="p-3 text-muted-foreground">{p.telefono || "—"}</td>
            <td class="p-3">
              {#if p.web}
                <a
                  href={p.web}
                  target="_blank"
                  class="text-blue-500 hover:underline"
                >
                  {p.web.replace(/^https?:\/\//, "")}
                </a>
              {:else}
                <span class="text-red-400 font-medium">Sin web</span>
              {/if}
            </td>
            <td class="p-3 text-muted-foreground">{p.direccion || "—"}</td>
          </tr>
        {/each}
      </tbody>
    </table>

    {#if seleccionado}
      <div
        class="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6"
        on:click|self={() => (seleccionado = null)}
      >
        <div
          class="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-lg p-6 space-y-4"
        >
          <div class="flex justify-between items-start">
            <h2 class="text-lg font-bold">{seleccionado.nombre}</h2>
            <button
              on:click={() => (seleccionado = null)}
              class="text-zinc-500 hover:text-zinc-100">✕</button
            >
          </div>
          <p class="text-sm text-zinc-400">{seleccionado.direccion}</p>
          <div class="flex gap-6 text-sm text-zinc-300">
            <span>📞 {seleccionado.telefono || "—"}</span>
            <span>⭐ {seleccionado.rating || "—"}</span>
            <span>💬 {seleccionado.resenas || "—"} reseñas</span>
          </div>
          {#if seleccionado.web}
            <a
              href={seleccionado.web}
              target="_blank"
              class="text-blue-400 hover:underline text-sm block"
              >{seleccionado.web}</a
            >
          {:else}
            <span class="text-red-400 text-sm font-medium">Sin web</span>
          {/if}
          <div class="pt-2 border-t border-zinc-800">
            <span class="text-xs text-zinc-500">Score: </span>
            <span
              class="font-bold {seleccionado.score >= 75
                ? 'text-red-400'
                : seleccionado.score >= 50
                  ? 'text-yellow-400'
                  : 'text-zinc-400'}"
            >
              {seleccionado.score}
            </span>
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>
