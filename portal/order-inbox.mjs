import { constants } from 'node:fs';
import { open, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { addons, designs, hosting, orderLanguage, plans } from '../content/start.mjs';

const tailBytes = 512 * 1024;
const rowLimit = 30;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const statuses = new Set(['new', 'awaiting_payment', 'paid', 'canceled', 'quote_requested']);
const channels = new Set(['telegram', 'vk', 'max', 'other']);
const marketingServices = new Set(['plan', 'launch', 'monthly']);

const shorten = (value, length) => typeof value === 'string' ? value.trim().slice(0, length) : '';
const amount = value => Number.isFinite(value) && value >= 0 ? value : null;
const option = (items, id) => items.find(item => item.id === id)?.ru;
const label = (title, id) => shorten(title, 150) || shorten(id, 50);

function present(order) {
  const marketing = order.marketing;
  const selectedChannels = Array.isArray(marketing?.channels)
    ? [...new Set(marketing.channels.filter(channel => channels.has(channel)))].slice(0, 4)
    : [];
  return {
    id: order.id,
    createdAt: new Date(order.createdAt).toISOString(),
    status: statuses.has(order.status) ? order.status : 'unknown',
    reviewRequired: order.reviewRequired === true || order.status === 'quote_requested',
    lang: orderLanguage(order.lang),
    plan: label(option(plans, order.plan)?.name, order.plan),
    design: label(option(designs, order.design)?.[0], order.design),
    hosting: label(option(hosting, order.hosting)?.name, order.hosting),
    addons: Array.isArray(order.addons) ? order.addons.slice(0, 32).map(id => label(option(addons, id), id)).filter(Boolean) : [],
    marketing: marketingServices.has(marketing?.service) ? { service: marketing.service, channels: selectedChannels } : null,
    once: amount(order.once),
    monthly: amount(order.monthly),
    name: shorten(order.name, 80),
    business: shorten(order.business, 120),
    contact: shorten(order.contact, 80),
    email: shorten(order.email, 120),
    notes: shorten(order.notes, 1000),
  };
}

async function snapshot(handle, size) {
  const start = Math.max(0, size - tailBytes);
  const position = Math.max(0, start - 1);
  // When the snapshot starts mid-file, read one preceding byte to identify a record boundary.
  const buffer = Buffer.alloc(size - position);
  let read = 0;
  while (read < buffer.length) {
    const { bytesRead } = await handle.read(buffer, read, buffer.length - read, position + read);
    if (!bytesRead) break;
    read += bytesRead;
  }
  const bytes = buffer.subarray(0, read);
  const first = position < start ? bytes.indexOf(10) + 1 : 0;
  const last = bytes.lastIndexOf(10) + 1;
  return {
    text: last >= first ? bytes.toString('utf8', first, last) : '',
    older: start > 0,
    partial: last < bytes.length || read < buffer.length,
  };
}

export async function readPackageOrders(directory) {
  if (!directory) return { state: 'unavailable', reason: 'not_configured', orders: [] };
  let handle;
  try {
    handle = await open(join(directory, 'orders.jsonl'), constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW);
    const file = await handle.stat();
    if (!file.isFile()) return { state: 'unavailable', orders: [] };
    const { text, older, partial } = await snapshot(handle, file.size);
    const orders = new Map();
    let skipped = partial;
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      let entry;
      try { entry = JSON.parse(line); } catch { skipped = true; continue; }
      if (typeof entry?.id !== 'string' || !uuid.test(entry.id)) { skipped = true; continue; }
      const current = orders.get(entry.id);
      if (current) {
        if (Object.hasOwn(entry, 'status')) current.status = statuses.has(entry.status) ? entry.status : 'unknown';
        if (entry.reviewRequired === true) current.reviewRequired = true;
      } else if (typeof entry.createdAt === 'string' && Number.isFinite(Date.parse(entry.createdAt))) {
        orders.set(entry.id, entry);
      } else if (!older) {
        skipped = true;
      }
    }
    const latest = [...orders.values()].reverse().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, rowLimit).map(present);
    return { state: 'ready', orders: latest, hasMore: older || orders.size > rowLimit, skipped };
  } catch (error) {
    // The order service creates its directory before the first checkout creates the log.
    if (!handle && error.code === 'ENOENT' && (await stat(directory).catch(() => null))?.isDirectory()) {
      return { state: 'ready', orders: [], hasMore: false, skipped: false };
    }
    return { state: 'unavailable', orders: [] };
  } finally {
    await handle?.close().catch(() => {});
  }
}
