import test from 'node:test';
import assert from 'node:assert/strict';
import {readGameRecord,saveGameRecord} from '../lib/gameRecord.ts';
const storage = entries => {const data=new Map(entries);return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),data};};
test('the record is the best historical game, not the sum of former lesson results',()=>{
 const store=storage([['deda_progress_v2','[{"episodeId":"ep1","best":7},{"episodeId":"all","best":12}]'],['deda_progress','{"ep3":18}']]);
 assert.equal(readGameRecord(store),18);
 assert.equal(saveGameRecord(4,store),18);
 assert.equal(saveGameRecord(23,store),23);
 assert.equal(readGameRecord(store),23);
 assert.equal(store.getItem('deda_progress_v2'),'[{"episodeId":"ep1","best":7},{"episodeId":"all","best":12}]');
});
test('a restart or reload cannot lower a saved record',()=>{
 const store=storage([]);
 assert.equal(saveGameRecord(9,store),9);
 assert.equal(saveGameRecord(0,store),9);
 assert.equal(readGameRecord(store),9);
});
test('malformed history or unavailable storage cannot create a bogus score',()=>{
 const store=storage([['deda_progress_v2','broken'],['deda_progress','{"version":1,"timestamp":1717}'],['deda_progress_v1','[{"best":-3},{"best":"999"},{"best":2.5}]']]);
 assert.equal(readGameRecord(store),0);
 assert.equal(saveGameRecord(NaN,store),0);
 assert.equal(readGameRecord(store),0);
 assert.equal(saveGameRecord(3,null),3);
});
