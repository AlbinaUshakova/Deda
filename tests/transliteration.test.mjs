import test from 'node:test';
import assert from 'node:assert/strict';
import { geLetterToHint, geTextToHint } from '../lib/transliteration.ts';

const alphabet=Array.from('აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ');

test('all 33 letter hints remain distinct in both scripts',()=>{
  for(const mode of ['ru','latin']) assert.equal(new Set(alphabet.map(letter=>geLetterToHint(letter,mode))).size,33);
});

test('aspirated and ejective Georgian pairs remain visibly different',()=>{
  for(const [a,b] of [['ფ','პ'],['თ','ტ'],['ქ','კ'],['ც','წ'],['ჩ','ჭ'],['ხ','ჰ']]) {
    for(const mode of ['ru','latin']) assert.notEqual(geLetterToHint(a,mode),geLetterToHint(b,mode));
  }
  assert.equal(geTextToHint('ფიროსმანი','ru'),'пиросмани');
  assert.equal(geTextToHint('პური','ru'),'п’ури');
  assert.equal(geLetterToHint('ყ','ru'),'къ’');
  assert.equal(geLetterToHint('ჰ','ru'),'h');
});

test('the Latin alphabet keeps its existing letters and uses the visible apostrophe',()=>{
  assert.deepEqual(alphabet.map(letter=>geLetterToHint(letter,'latin')),['a','b','g','d','e','v','z','t','i','k’','l','m','n','o','p’','zh','r','s','t’','u','p','k','gh','q’','sh','ch','ts','dz','ts’','ch’','kh','j','h']);
});

test("the light h uses the same hint on all screens",()=>{assert.equal(geLetterToHint("ჰ","ru"),geLetterToHint("ჰ","latin"));assert.equal(geTextToHint("ჰო","ru"),"hо");});
