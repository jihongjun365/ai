// Pending text is stored on this device until the server confirms persistence.
// It is not end-to-end encrypted and must never contain session credentials.
export type OutboxMessage = { key:string; userId:string; matchId:string; clientId:string; body:string };
const databaseName='wenlu-message-outbox-v1';
const storeName='pending';
const keyFor=(userId:string,matchId:string,clientId:string)=>JSON.stringify([userId,matchId,clientId]);

function openDatabase():Promise<IDBDatabase> {
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(databaseName,1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(storeName))request.result.createObjectStore(storeName,{keyPath:'key'});};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error || new Error('Outbox unavailable'));
  request.onblocked=()=>reject(new Error('Outbox blocked'));
 });
}
async function transact<T>(mode:IDBTransactionMode, operation:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 const db=await openDatabase();
 return new Promise((resolve,reject)=>{
  let result:T;const tx=db.transaction(storeName,mode);const request=operation(tx.objectStore(storeName));
  request.onsuccess=()=>{result=request.result;};
  tx.oncomplete=()=>{db.close();resolve(result);};
  tx.onerror=()=>{db.close();reject(tx.error || new Error('Outbox transaction failed'));};
  tx.onabort=()=>{db.close();reject(tx.error || new Error('Outbox transaction aborted'));};
 });
}
export async function savePending(userId:string,matchId:string,clientId:string,body:string):Promise<void>{
 await transact('readwrite',store=>store.put({key:keyFor(userId,matchId,clientId),userId,matchId,clientId,body} satisfies OutboxMessage));
}
export async function removePending(userId:string,matchId:string,clientId:string):Promise<void>{
 await transact('readwrite',store=>store.delete(keyFor(userId,matchId,clientId)));
}
export async function listPending(userId:string,matchId:string):Promise<OutboxMessage[]>{
 const items=await transact<OutboxMessage[]>('readonly',store=>store.getAll());
 return items.filter(item=>item.userId===userId && item.matchId===matchId);
}
