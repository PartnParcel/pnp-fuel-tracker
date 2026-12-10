const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {parseCanadaPost}=require('../carrier-sources');
const {parsePurolator,purolatorCadence}=require('../published-pages');
const cp=fs.readFileSync(__dirname+'/fixtures/canada-post-2026-12-10.html','utf8');
test('actual December full-month page selects current not forthcoming week without requiring vanished prior',()=>{
 const x=parseCanadaPost(cp,'2026-12-10');assert.deepEqual(x.services.map(s=>s.current),[34.4,23.5,21.5]);assert.equal(x.services[0].listRate,40.5);assert.equal(x.services[0].previous,null);assert.equal(x.weekStart,'2026-12-07');assert.throws(()=>parseCanadaPost(cp,'2026-12-21'),/missing/);
});
test('January relief removal takes the published charge, with no additional discount',()=>{
 const x=cp.replaceAll('December 7, 2026','January 4, 2027').replaceAll('December 13, 2026','January 10, 2027').replaceAll('December 14, 2026','January 11, 2027').replaceAll('December 20, 2026','January 17, 2027');
 const cheerio=require('cheerio'),$=cheerio.load(x);$('table').each((_,t)=>{if($(t).find('caption').text().includes('January 4,'))$(t).find('tbody tr').first().find('td').eq(1).html('40.50%');});
 const s=parseCanadaPost($.html(),'2027-01-04').services[0];assert.equal(s.current,40.5);assert.equal(s.listRate,null);
});
const table=(end)=>`<table><tr><th>Effective Dates</th><th>Surcharge</th></tr><tr><td>December 7, 2026 - January 3, 2027</td><td>53.00%</td></tr><tr><td>January 4, 2027 - January ${end}, 2027</td><td>51.00%</td></tr></table>`;
test('Purolator changes cadence exactly January4 and enforces weekly source periods',()=>{
 assert.equal(purolatorCadence('2027-01-03'),'monthly');assert.equal(purolatorCadence('2027-01-04'),'weekly');assert.equal(parsePurolator(table(10),'2027-01-03').services[0].current,53);
 const p=parsePurolator(table(10),'2027-01-04');assert.equal(p.cadence,'weekly');assert.equal(p.services[0].previous,53);assert.throws(()=>parsePurolator(table(31),'2027-01-04'),/weekly/);assert.throws(()=>parsePurolator(table(10),'2027-01-11'),/missing/);
});
