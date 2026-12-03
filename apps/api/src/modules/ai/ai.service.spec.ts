import test from 'node:test';
import assert from 'node:assert/strict';
import { AiService } from './ai.service';
import { AiProviderError, type AiProviderAsk, type AiProviderPort, type AiProviderResult } from './ai-provider';
import { RequestGate } from './ai-policy';

type Row = Record<string, any>;

function fixture(options: { replies?: Array<AiProviderResult | AiProviderError>; gateLimit?: number; facts?: string[]; projects?: Row[] } = {}) {
  const projects: Row[] = options.projects ?? [];
  const projectQueries: any[] = [];
  const profiles: Row[] = [];
  const conversations: Row[] = [];
  const messages: Row[] = [];
  const images: Row[] = [];
  const stored: Row[] = [];
  let seq = 0;
  const id = (prefix: string) => `${prefix}${++seq}`;
  const now = new Date('2026-11-22T10:00:00.000Z');
  const match = (row: Row, where: Row) =>
    Object.entries(where).every(([key, value]) => {
      if (value && typeof value === 'object' && 'in' in value) return value.in.includes(row[key]);
      if (value && typeof value === 'object' && 'gt' in value) return row[key] > value.gt;
      return row[key] === value;
    });
  const prisma: any = {
    organization: {
      findUnique: async ({ where }: any) => ({ id: where.id, name: where.id === 'org-a' ? 'Xưởng An' : 'Xưởng Bình' }),
    },
    aiWorkspaceProfile: {
      findUnique: async ({ where }: any) => profiles.find((row) => row.organizationId === where.organizationId) ?? null,
      upsert: async ({ where, create, update }: any) => {
        const existing = profiles.find((row) => row.organizationId === where.organizationId);
        if (existing) return Object.assign(existing, update);
        const row = { id: id('p'), enabled: true, systemInstructions: '', imageWeeklyLimit: 10, ...create };
        profiles.push(row);
        return row;
      },
    },
    project: {
      findMany: async (args: any) => { projectQueries.push(args); return projects; },
    },
    aiConversation: {
      findFirst: async ({ where, orderBy }: any) => {
        const rows = conversations.filter((row) => match(row, where));
        if (orderBy?.updatedAt === 'desc') rows.sort((a, b) => b.updatedAt - a.updatedAt || conversations.indexOf(b) - conversations.indexOf(a));
        return rows[0] ?? null;
      },
      deleteMany: async ({ where }: any) => {
        const gone = conversations.filter((row) => match(row, where));
        gone.forEach((row) => { conversations.splice(conversations.indexOf(row), 1); for (let i = messages.length - 1; i >= 0; i -= 1) if (messages[i].conversationId === row.id) messages.splice(i, 1); });
        return { count: gone.length };
      },
      create: async ({ data }: any) => {
        const row = { id: id('c'), museThreadId: null, summary: '', title: '', createdAt: now, updatedAt: now, ...data };
        conversations.push(row);
        return row;
      },
      update: async ({ where, data }: any) => Object.assign(conversations.find((row) => row.id === where.id)!, data),
      findMany: async ({ where }: any) => conversations.filter((row) => match(row, where)),
    },
    aiMessage: {
      create: async ({ data }: any) => {
        const row = { id: id('m'), status: 'DONE', createdAt: new Date(now.getTime() + seq), ...data };
        messages.push(row);
        return row;
      },
      update: async ({ where, data }: any) => Object.assign(messages.find((row) => row.id === where.id)!, data),
      findMany: async ({ where, take, orderBy }: any) => {
        const rows = messages.filter((row) => match(row, where)).sort((a, b) => (orderBy?.createdAt === 'desc' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));
        return take ? rows.slice(0, take) : rows;
      },
      count: async ({ where }: any) => messages.filter((row) => match(row, where)).length,
      deleteMany: async ({ where }: any) => {
        const ids: string[] = where.id?.in ?? [];
        const gone = messages.filter((row) => ids.includes(row.id));
        gone.forEach((row) => messages.splice(messages.indexOf(row), 1));
        return { count: gone.length };
      },
      findFirst: async ({ where }: any) => [...messages].reverse().find((row) => match(row, where)) ?? null,
    },
    aiImage: {
      create: async ({ data }: any) => {
        const row = { id: id('i'), status: 'PENDING', createdAt: now, ...data };
        images.push(row);
        return row;
      },
      update: async ({ where, data }: any) => Object.assign(images.find((row) => row.id === where.id)!, data),
      findMany: async ({ where }: any) => images.filter((row) => match(row, where)),
      findFirst: async ({ where }: any) => images.find((row) => match(row, where)) ?? null,
    },
  };
  const calls: AiProviderAsk[] = [];
  const replies = [...(options.replies ?? [])];
  const provider: AiProviderPort = {
    configured: true,
    ask: async (input) => {
      calls.push(input);
      const next = replies.shift() ?? { threadId: 't-1', text: 'Trả lời mẫu', images: [] };
      if (next instanceof AiProviderError) throw next;
      return next;
    },
  };
  const storage: any = {
    putUpload: async (input: Row) => {
      const row = { id: id('s'), ...input };
      stored.push(row);
      return row;
    },
    read: async () => ({ object: { mime: 'image/webp' }, body: Buffer.from('x') }),
  };
  const knowledge: any = options.facts ? { retrieve: async () => options.facts } : undefined;
  const service = new AiService(prisma, provider, storage, new RequestGate(options.gateLimit ?? 100, 60_000), () => now, knowledge);
  return { service, profiles, conversations, messages, images, stored, calls, projectQueries };
}

const userA = { sub: 'u-a', role: 'FACTORY' as const, organizationId: 'org-a', email: 'a@example.com' } as any;
const userB = { sub: 'u-b', role: 'FACTORY' as const, organizationId: 'org-b', email: 'b@example.com' } as any;

test('a new conversation replays the workshop prompt and stores both sides in the database', async () => {
  const { service, messages, conversations, calls } = fixture();
  const result = await service.chat(userA, { message: 'Cửa đi 4 cánh dùng hệ nào?' });
  assert.equal(result.reply, 'Trả lời mẫu');
  assert.equal(conversations.length, 1);
  assert.equal(conversations[0].museThreadId, 't-1');
  assert.deepEqual(messages.map((row) => row.role), ['USER', 'ASSISTANT']);
  assert.match(calls[0].prompt, /Xưởng An/);
  assert.equal(calls[0].threadId ?? null, null);
});

test('the next message reuses the thread and sends only the short reminder', async () => {
  const { service, calls } = fixture();
  const first = await service.chat(userA, { message: 'câu 1' });
  await service.chat(userA, { conversationId: first.conversationId, message: 'câu 2' });
  assert.equal(calls[1].threadId, 't-1');
  assert.equal(calls[1].prompt.includes('[QUY TẮC RIÊNG'), false);
  assert.match(calls[1].prompt, /câu 2/);
});

test('a lost thread (new Muse account) is rebuilt from the stored history', async () => {
  const { service, calls, conversations } = fixture({
    replies: [
      { threadId: 't-1', text: 'A1', images: [] },
      new AiProviderError('THREAD_LOST'),
      { threadId: 't-2', text: 'A2', images: [] },
    ],
  });
  const first = await service.chat(userA, { message: 'câu 1' });
  const second = await service.chat(userA, { conversationId: first.conversationId, message: 'câu 2' });
  assert.equal(second.reply, 'A2');
  assert.equal(conversations[0].museThreadId, 't-2');
  assert.equal(calls[2].threadId ?? null, null);
  assert.match(calls[2].prompt, /câu 1/);
  assert.match(calls[2].prompt, /A1/);
});

test('when the provider is down the user message is kept and a retry does not duplicate it', async () => {
  const { service, messages } = fixture({
    replies: [new AiProviderError('UNAVAILABLE'), { threadId: 't-1', text: 'ổn rồi', images: [] }],
  });
  await assert.rejects(() => service.chat(userA, { message: 'xin chào' }), /AI_UNAVAILABLE/);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].status, 'FAILED');
  const conversationId = messages[0].conversationId;
  const retried = await service.chat(userA, { conversationId, message: 'xin chào' });
  assert.equal(retried.reply, 'ổn rồi');
  assert.deepEqual(messages.map((row) => `${row.role}:${row.status}`), ['USER:DONE', 'ASSISTANT:DONE']);
});

test('another workshop cannot read or continue a conversation (tenant isolation)', async () => {
  const { service } = fixture();
  const first = await service.chat(userA, { message: 'bí mật của xưởng An' });
  await assert.rejects(() => service.chat(userB, { conversationId: first.conversationId, message: 'đọc trộm' }), /không tìm thấy/i);
  await assert.rejects(() => service.messages(userB, first.conversationId), /không tìm thấy/i);
});

test('disabled workspace and missing organization are refused', async () => {
  const { service, profiles } = fixture();
  await service.updateProfile(userA, { enabled: false });
  assert.equal(profiles[0].enabled, false);
  await assert.rejects(() => service.chat(userA, { message: 'hi' }), /đã tắt/i);
  await assert.rejects(() => service.chat({ sub: 'x', role: 'FACTORY' } as any, { message: 'hi' }), /tổ chức/i);
});

test('global gate stops requests when the shared Muse account is saturated', async () => {
  const { service } = fixture({ gateLimit: 1 });
  await service.chat(userA, { message: 'một' });
  await assert.rejects(() => service.chat(userA, { message: 'hai' }), /AI_BUSY/);
});

test('retrieved Eurohouse knowledge is injected into the prompt of every message', async () => {
  const { service, calls } = fixture({ facts: ['Hệ 70 Ecento: thanh 70mm, mở quay.'] });
  const first = await service.chat(userA, { message: 'Hệ 70 là gì?' });
  await service.chat(userA, { conversationId: first.conversationId, message: 'Còn màu thì sao?' });
  assert.match(calls[0].prompt, /KIẾN THỨC EUROHOUSE/);
  assert.match(calls[0].prompt, /thanh 70mm/);
  assert.match(calls[1].prompt, /thanh 70mm/);
});

test('knowledge lookup failure never blocks the answer', async () => {
  const { service } = fixture();
  (service as any).knowledge = { retrieve: async () => { throw new Error('boom'); } };
  const result = await service.chat(userA, { message: 'xin chào' });
  assert.equal(result.reply, 'Trả lời mẫu');
});

test('history reloads the previous session for the same user only', async () => {
  const { service } = fixture();
  assert.deepEqual(await service.history(userA), { conversationId: null, messages: [] });
  const first = await service.chat(userA, { message: 'Hôm qua hỏi về hệ 55' });
  const history = await service.history(userA);
  assert.equal(history.conversationId, first.conversationId);
  assert.deepEqual(history.messages.map((m: any) => m.role), ['USER', 'ASSISTANT']);
  assert.equal(history.messages[0].content, 'Hôm qua hỏi về hệ 55');
  assert.deepEqual(await service.history(userB), { conversationId: null, messages: [] });
});

test('a message without conversationId continues the latest conversation instead of starting over', async () => {
  const { service, conversations, calls } = fixture();
  const first = await service.chat(userA, { message: 'câu 1' });
  const second = await service.chat(userA, { message: 'câu 2 (mở lại app)' });
  assert.equal(second.conversationId, first.conversationId);
  assert.equal(conversations.length, 1);
  assert.equal(calls[1].threadId, 't-1');
  const fresh = await service.chat(userA, { message: 'chủ đề mới', newConversation: true });
  assert.notEqual(fresh.conversationId, first.conversationId);
});

test('clearing history deletes only the caller conversations and messages', async () => {
  const { service, conversations, messages } = fixture();
  await service.chat(userA, { message: 'của An' });
  await service.chat(userB, { message: 'của Bình' });
  assert.deepEqual(await service.clearHistory(userA), { deleted: 1 });
  assert.equal(conversations.length, 1);
  assert.equal(conversations[0].userId, 'u-b');
  assert.equal(messages.every((m) => m.userId === 'u-b'), true);
  assert.deepEqual(await service.history(userA), { conversationId: null, messages: [] });
});

test('long conversations fold the oldest turns into the summary and keep the recent ones', async () => {
  const { service, conversations, messages, calls } = fixture();
  const first = await service.chat(userA, { message: 'câu hỏi đầu tiên về cửa lùa' });
  for (let i = 0; i < 70; i += 1) {
    await service.chat(userA, { conversationId: first.conversationId, message: `câu ${i}` });
  }
  assert.ok(messages.length <= 62, `messages kept: ${messages.length}`);
  assert.ok(messages.length >= 30);
  assert.match(conversations[0].summary, /câu hỏi đầu tiên về cửa lùa/);
  assert.equal(messages.some((m) => m.content === 'câu hỏi đầu tiên về cửa lùa'), false);
  assert.equal(messages[messages.length - 1].role, 'ASSISTANT');
  assert.ok(calls.length >= 71);
});

test('Bé Eu gets the unfinished projects of the caller workshop as context', async () => {
  const { service, calls, projectQueries } = fixture({ projects: [{ name: 'Nhà anh Nam', status: 'IN_PROGRESS', address: 'Q7' }, { name: 'Quán Mây', status: 'OPEN', address: '' }] });
  await service.chat(userA, { message: 'hôm nay làm gì?' });
  assert.match(calls[0].prompt, /BỐI CẢNH XƯỞNG/);
  assert.match(calls[0].prompt, /Nhà anh Nam/);
  assert.match(calls[0].prompt, /Quán Mây/);
  assert.deepEqual(projectQueries[0].where.OR, [{ ownerId: 'u-a' }, { organizationId: 'org-a' }]);
  assert.deepEqual(projectQueries[0].where.status, { in: ['IN_PROGRESS', 'OPEN'] });
});
