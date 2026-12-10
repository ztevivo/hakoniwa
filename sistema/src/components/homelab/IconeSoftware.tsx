// Ícone de identificação dos softwares (10/11/2026): a marca do software (Simple Icons, CC0) quando existe;
// senão, um símbolo do Material Symbols pelo tipo de função. Só identificação: nenhuma marca é desenhada à mão.
import {
  siAdguard, siAnsible, siApple, siAuthentik, siBitwarden, siBluetooth, siCaddy, siCloudflare, siDebian, siDocker,
  siForgejo, siGit, siGrafana, siHelm, siHomeassistant, siHomepage, siImmich, siJellyfin, siK3s, siKubernetes,
  siMqtt, siN8n, siNextcloud, siNtfy, siOllama, siOpnsense, siOpentofu, siPaperlessngx, siPodman, siPostgresql,
  siPrometheus, siProxmox, siSearxng, siTailscale, siTelegram, siTplink, siTruenas, siUptimekuma,
  siVaultwarden, siVulkan, siWireguard, siZigbee, siZigbee2mqtt, siFedora,
} from 'simple-icons';

interface Marca { title: string; hex: string; path: string }
type Icone = { tipo: 'marca'; marca: Marca } | { tipo: 'simbolo'; nome: string };

// Ordem importa: a primeira regra que casar vence (ex.: "Immich ML" antes de "Immich").
const REGRAS: [RegExp, Marca | string][] = [
  [/opnsense|vm mon/i, siOpnsense],
  [/adguard/i, siAdguard], [/ansible/i, siAnsible], [/authentik/i, siAuthentik], [/bitwarden/i, siBitwarden],
  [/vaultwarden|senhas/i, siVaultwarden], [/caddy|proxy/i, siCaddy], [/cloudflare/i, siCloudflare], [/debian/i, siDebian],
  [/podman|quadlet/i, siPodman], [/docker|dockge/i, siDocker], [/forgejo/i, siForgejo], [/\bgit\b|repositório/i, siGit],
  [/grafana/i, siGrafana], [/helm/i, siHelm], [/home assistant|vm casa|^casa$/i, siHomeassistant], [/homepage|painel\.lan/i, siHomepage],
  [/immich/i, siImmich], [/jellyfin|filmes/i, siJellyfin], [/k3s/i, siK3s], [/kubernetes|kubectl/i, siKubernetes],
  [/zigbee2mqtt/i, siZigbee2mqtt], [/mqtt/i, siMqtt], [/zigbee/i, siZigbee], [/n8n/i, siN8n], [/nextcloud/i, siNextcloud],
  [/ntfy/i, siNtfy], [/ollama/i, siOllama], [/opentofu|tofu/i, siOpentofu],
  [/paperless/i, siPaperlessngx], [/postgres/i, siPostgresql], [/prometheus|alertmanager|lxc monitor/i, siPrometheus],
  [/proxmox backup|pbs/i, siProxmox], [/proxmox|pveversion/i, siProxmox], [/searxng/i, siSearxng],
  [/tailscale/i, siTailscale], [/telegram/i, siTelegram], [/omada|tp-link/i, siTplink], [/truenas/i, siTruenas],
  [/uptime kuma|kuma/i, siUptimekuma], [/vulkan/i, siVulkan], [/wireguard/i, siWireguard], [/bluetooth/i, siBluetooth],
  [/macos|mac mini|sensei/i, siApple], [/fedora/i, siFedora],
  // sem marca no Simple Icons: símbolo pela função
  [/open webui|litellm|\bia\b|comfyui/i, 'smart_toy'], [/whisper/i, 'mic'], [/sunshine|moonlight|jogos/i, 'sports_esports'],
  [/bazzite/i, 'sports_esports'], [/tdarr|convers/i, 'movie_edit'], [/jetkvm|kvm/i, 'keyboard'], [/nut\b|nobreak/i, 'battery_charging_full'],
  [/lxc rede/i, 'dns'], [/lxc apps/i, 'deployed_code'], [/firewall|acl/i, 'shield'], [/dhcp/i, 'lan'], [/duas internets|wan/i, 'swap_horiz'],
  [/porta|michi|802\.1q|página de configuração/i, 'settings_ethernet'], [/homelab/i, 'monitoring'], [/beszel|scrutiny|healthchecks/i, 'monitor_heart'],
  [/bios/i, 'memory'], [/terminal|ssh/i, 'terminal'], [/mídia|midia/i, 'movie'], [/backup/i, 'backup'], [/monitoramento|alertas/i, 'monitor_heart'],
];

export function iconeDe(nome: string): Icone {
  for (const [re, alvo] of REGRAS) if (re.test(nome)) return typeof alvo === 'string' ? { tipo: 'simbolo', nome: alvo } : { tipo: 'marca', marca: alvo };
  return { tipo: 'simbolo', nome: 'apps' };
}
export const temMarca = (nome: string) => iconeDe(nome).tipo === 'marca';

// Marcas pretas ou quase pretas ficam no grafite do app, para aparecerem no fundo claro.
const cor = (hex: string) => (parseInt(hex.slice(0, 2), 16) + parseInt(hex.slice(2, 4), 16) + parseInt(hex.slice(4, 6), 16) < 120 ? '#1d232b' : `#${hex}`);

export function IconeSoftware({ nome, tamanho = 20, moldura = true, className = '' }: { nome: string; tamanho?: number; moldura?: boolean; className?: string }) {
  const ic = iconeDe(nome);
  const dentro = Math.round(tamanho * (moldura ? 0.62 : 1));
  const conteudo = ic.tipo === 'marca'
    ? <svg viewBox="0 0 24 24" width={dentro} height={dentro} fill={cor(ic.marca.hex)} aria-hidden><path d={ic.marca.path} /></svg>
    : <span className="material-symbols-outlined leading-none text-[#5b6876]" style={{ fontSize: dentro }} aria-hidden>{ic.nome}</span>;
  if (!moldura) return <span className={`inline-flex shrink-0 items-center justify-center ${className}`} title={ic.tipo === 'marca' ? ic.marca.title : undefined}>{conteudo}</span>;
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-md border border-[#d9d3c7]/70 bg-white ${className}`} style={{ width: tamanho, height: tamanho }} title={ic.tipo === 'marca' ? ic.marca.title : undefined}>
      {conteudo}
    </span>
  );
}
