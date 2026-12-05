import 'fake-indexeddb/auto';
import { expect, it } from 'vitest';
import { listPending, removePending, savePending } from '../client/message-outbox';

it('persists pending messages by user and chat until acknowledged',async()=>{
 await savePending('user-a','chat-a','id-1','待发消息');
 await savePending('user-b','chat-a','id-2','另一用户');
 await savePending('user-a','chat-b','id-3','另一个会话');
 expect((await listPending('user-a','chat-a')).map(m=>m.body)).toEqual(['待发消息']);
 await removePending('user-a','chat-a','id-1');
 expect(await listPending('user-a','chat-a')).toEqual([]);
 expect((await listPending('user-b','chat-a'))[0].body).toBe('另一用户');
});
