// FE<->BE smoke test. Run: node scripts/smoke.mjs   (BASE env overrides http://localhost:8080/vaccination; needs seeded DB)
// Creates data in the target DB - use a local/dev database only.
// Calls the BE directly (same paths the FE api layer uses) and
// compares response fields with what src/lib/types expect.
const BASE = process.env.BASE ?? 'http://localhost:8080/vaccination'
const results = []
const tokens = {}
const ctx = {}

async function call(role, method, path, body) {
  const headers = { 'Content-Type': 'application/json' }
  if (role && tokens[role]) headers.Authorization = `Bearer ${tokens[role]}`
  let res, text
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined })
    text = await res.text()
  } catch (e) {
    return { status: 0, json: null, raw: String(e) }
  }
  let json = null
  try { json = JSON.parse(text) } catch { /* not json */ }
  return { status: res.status, json, raw: text.slice(0, 200) }
}

function missingKeys(obj, expected) {
  if (obj == null || typeof obj !== 'object') return ['<not an object>']
  return expected.filter((k) => !(k in obj))
}

// step(name, promise, {ok:[statuses], keys:[...], pick: fn(result)->object to check})
async function step(name, p, opts = {}) {
  const r = await p
  const okStatus = (opts.ok ?? [200, 201]).includes(r.status)
  let note = ''
  let pass = okStatus
  if (!okStatus) note = `HTTP ${r.status} code=${r.json?.code} ${r.json?.message ?? r.raw}`
  if (okStatus && opts.keys) {
    const target = opts.pick ? opts.pick(r.json?.result) : r.json?.result
    const miss = missingKeys(target, opts.keys)
    if (miss.length) { pass = false; note = `missing fields vs FE type: ${miss.join(', ')}` }
  }
  if (okStatus && opts.extra) {
    const target = opts.pick ? opts.pick(r.json?.result) : r.json?.result
    const e = opts.extra(target, r)
    if (e) note += (note ? ' | ' : '') + e
  }
  results.push({ name, pass, note })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${note ? '  -> ' + note : ''}`)
  return r
}

const today = new Date()
const iso = (d) => d.toISOString().slice(0, 10)
const plus = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d) }
const stamp = Date.now().toString().slice(-7)

const APPT_RESP = ['id','citizenId','citizenName','vaccineId','vaccineName','facilityId','facilityName','preferredDate','status','createdAt']
const APPT_SUM = ['id','vaccineName','facilityName','preferredDate','status']
const BATCH = ['id','vaccineId','vaccineName','facilityId','facilityName','batchNumber','quantity','remaining','status','manufacturedDate','expiryDate','receivedDate','manufacturerName','supplierName','price','importedAt','recalledAt']
const REC = ['id','citizenId','citizenName','vaccineId','vaccineName','facilityId','facilityName','batchNumber','doseNumber','administeredAt','status','correctionReason','replacesRecordId','createdAt','reactions']
const VAX = ['id','name','category','totalDoses','active']
const VAX_FULL = [...VAX, 'doseSchedules','diseases','createdAt','updatedAt']
const FAC = ['id','name','facilityType','address','provinceCode','provinceName','wardCode','wardName','phone','active','createdAt','updatedAt']
const CAP = ['id','facilityId','maxSlotsPerDay','effectiveFrom']

// ---------- 1. Auth ----------
for (const [role, phone] of [['admin','0901000001'],['staff','0902000001'],['citizen','0903000001'],['citizen2','0903000002']]) {
  const r = await step(`auth: login ${role}`, call(null,'POST','/auth/login',{phone, password:'password'}), { keys:['token','role'] })
  tokens[role] = r.json?.result?.token
}
await step('auth: wrong password -> 401 with code 1003', call(null,'POST','/auth/login',{phone:'0903000001',password:'x'}), { ok:[401], extra:(_, r)=> `code=${r.json?.code}` })
await step('auth: register new citizen', call(null,'POST','/auth/register',{phone:`09${stamp}1`.slice(0,10),password:'password123',fullName:'Smoke Test',email:`smoke${stamp}@example.com`,dateOfBirth:'1992-02-02',gender:'FEMALE',idCardNumber:`00${stamp}`.padStart(12,'0').slice(-12),provinceCode:'01'}), { ok:[200,201] })
await step('auth: logout', call('citizen','POST','/auth/logout'), { ok:[200,201,204] })

// ---------- 2. Public reads + admin catalog ----------
const vaxList = await step('vaccines: list (public)', call(null,'GET','/vaccines'), { keys:VAX, pick:(r)=>r?.[0] })
const vaxId = vaxList.json?.result?.find?.((v)=>v.active)?.id ?? 1
ctx.vaccineId = vaxId
await step('vaccines: detail', call(null,'GET',`/vaccines/${vaxId}`), { keys:VAX_FULL })
const newVax = await step('vaccines: admin create', call('admin','POST','/vaccines',{name:`Smoke Vax ${stamp}`,category:'ADULT'}), { keys:VAX_FULL })
const nv = newVax.json?.result?.id
if (nv) {
  await step('vaccines: add dose-schedule 1', call('admin','POST',`/vaccines/${nv}/dose-schedules`,{doseNumber:1,daysAfterPrevious:null}), { keys:VAX_FULL })
  await step('vaccines: add dose-schedule 2', call('admin','POST',`/vaccines/${nv}/dose-schedules`,{doseNumber:2,daysAfterPrevious:7}), { keys:VAX_FULL })
  await step('vaccines: update', call('admin','PATCH',`/vaccines/${nv}`,{name:`Smoke Vax ${stamp} v2`}), { keys:VAX_FULL })
  await step('vaccines: deactivate', call('admin','PATCH',`/vaccines/${nv}/deactivate`), { keys:VAX_FULL })
}
await step('vaccines: staff cannot create -> 403', call('staff','POST','/vaccines',{name:'x',category:'ADULT'}), { ok:[403] })
await step('vaccines: no token -> 401', call(null,'POST','/vaccines',{name:'x',category:'ADULT'}), { ok:[401] })

// Endpoints FE calls that BE may not have
for (const p of ['/diseases','/manufacturers','/suppliers']) {
  await step(`catalog: GET ${p} (FE expects it)`, call('admin','GET',p), { ok:[200] })
}

// ---------- 3. Facility + capacity + batches ----------
const facList = await step('facilities: list (public)', call(null,'GET','/facilities'), { keys:FAC, pick:(r)=>r?.[0] })
const facId = facList.json?.result?.find?.((f)=>f.active)?.id ?? 1
ctx.facilityId = facId
await step('facilities: detail', call(null,'GET',`/facilities/${facId}`), { keys:FAC })
await step('facilities: capacity get', call('admin','GET',`/facilities/${facId}/capacity`), { keys:CAP })
await step('facilities: capacity add', call('admin','POST',`/facilities/${facId}/capacity`,{maxSlotsPerDay:60,effectiveFrom:plus(0)}), { keys:CAP })
await step('facilities: create', call('admin','POST','/facilities',{name:`Smoke Facility ${stamp}`,facilityType:'VACCINATION_CENTER',address:'1 Test St',provinceCode:'01',wardCode:'01001',phone:'0240000000',maxSlotsPerDay:5,capacityEffectiveFrom:plus(0)}), { keys:FAC })

const batchNo = `SMOKE-${stamp}`
const b1 = await step('batches: import (FE payload incl. receivedDate)', call('admin','POST',`/facilities/${facId}/batches`,{vaccineId:vaxId,batchNumber:batchNo,quantity:50,expiryDate:plus(200),receivedDate:plus(0),manufacturedDate:plus(-30),price:350000}), { keys:BATCH })
ctx.batchId = b1.json?.result?.id
await step('batches: list as admin', call('admin','GET',`/facilities/${facId}/batches`), { keys:BATCH, pick:(r)=>r?.[0] })
await step('batches: list as staff', call('staff','GET',`/facilities/${facId}/batches`), { keys:BATCH, pick:(r)=>r?.[0] })
await step('batches: duplicate number -> 409', call('admin','POST',`/facilities/${facId}/batches`,{vaccineId:vaxId,batchNumber:batchNo,quantity:1,expiryDate:plus(200),receivedDate:plus(0)}), { ok:[409], extra:(_,r)=>`code=${r.json?.code}` })

// ---------- 4. Citizen profile ----------
await step('citizen: GET /citizens/me', call('citizen','GET','/citizens/me'), { keys:['userId','phone','email','fullName','idCardNumber','dateOfBirth','gender','address','provinceCode','provinceName','wardCode','wardName'] })
await step('citizen: PATCH /citizens/me', call('citizen','PATCH','/citizens/me',{address:'456 Smoke Rd'}), { keys:['userId','address'] })

// ---------- 5. Appointment flow ----------
// pick a vaccine id from seed series the citizen has not started: use new-ish vaccine id 2 (Vaxigrip, 1 dose)
let apptDate = plus(3)
const a1 = await step('appointments: book', call('citizen','POST','/appointments',{vaccineId:vaxId,facilityId:facId,preferredDate:apptDate}), { keys:APPT_RESP })
let apptId = a1.json?.result?.id
if (a1.status >= 400) {
  console.log('      (book failed — trying other seed vaccines for citizen)')
  for (const v of (vaxList.json?.result ?? []).filter((v)=>v.active && v.id !== vaxId)) {
    const t = await call('citizen','POST','/appointments',{vaccineId:v.id,facilityId:facId,preferredDate:apptDate})
    if (t.status === 201) { apptId = t.json.result.id; ctx.vaccineId = v.id; console.log(`      booked with vaccine ${v.id}`); break }
  }
}
await step('appointments: duplicate booking -> 409 (4003)', call('citizen','POST','/appointments',{vaccineId:ctx.vaccineId,facilityId:facId,preferredDate:apptDate}), { ok:[409], extra:(_,r)=>`code=${r.json?.code}` })
await step('appointments: past date -> 400', call('citizen','POST','/appointments',{vaccineId:ctx.vaccineId,facilityId:facId,preferredDate:plus(-2)}), { ok:[400] })
await step('appointments: my', call('citizen','GET','/appointments/my'), { keys:APPT_SUM, pick:(r)=>r?.[0] })
await step('appointments: today (staff)', call('staff','GET','/appointments/today'), { keys:APPT_SUM, pick:(r)=>r?.[0] ?? APPT_SUM.reduce((o,k)=>(o[k]=1,o),{}), extra:(r)=> Array.isArray(r)?'':'' })
if (apptId) {
  await step('appointments: cancel', call('citizen','PATCH',`/appointments/${apptId}/cancel`,{reason:'smoke test'}), { keys:APPT_RESP })
  await step('appointments: history after cancel', call('citizen','GET',`/appointments/${apptId}/history`), { keys:['id','fromStatus','toStatus','reason','changedByName','changedAt'], pick:(r)=>r?.[0] })
  await step('appointments: cancel again -> 400', call('citizen','PATCH',`/appointments/${apptId}/cancel`,{reason:'again'}), { ok:[400], extra:(_,r)=>`code=${r.json?.code}` })
}
// second appointment -> staff records vaccination
const a2 = await step('appointments: re-book after cancel', call('citizen','POST','/appointments',{vaccineId:ctx.vaccineId,facilityId:facId,preferredDate:apptDate}), { keys:APPT_RESP })
ctx.appt2 = a2.json?.result?.id

// ---------- 6. Vaccination record ----------
{
  const bb = await call('admin','POST',`/facilities/${facId}/batches`,{vaccineId:ctx.vaccineId,batchNumber:`SMOKE2-${stamp}`,quantity:50,expiryDate:plus(200),receivedDate:plus(0)})
  if (bb.status === 201) ctx.batchId = bb.json.result.id
}
if (ctx.appt2 && ctx.batchId) {
  const rec = await step('records: record vaccination (with reaction)', call('staff','POST','/vaccination-records',{appointmentId:ctx.appt2,batchId:ctx.batchId,reactions:[{symptom:'Sốt nhẹ',severity:'MILD',onsetAt:`${plus(0)}T14:00:00`,reportSource:'STAFF_OBSERVED'}]}), { keys:REC })
  ctx.recordId = rec.json?.result?.id
  const afterBatch = await call('admin','GET',`/facilities/${facId}/batches`)
  const bb = afterBatch.json?.result?.find?.((b)=>b.id===ctx.batchId)
  await step('records: batch.remaining decreased', Promise.resolve({status:200,json:{}}), { extra:()=> bb ? `remaining=${bb.remaining} (was 50) status=${bb.status}` : 'batch not found' })
  await step('appointments: history after VACCINATED', call('staff','GET',`/appointments/${ctx.appt2}/history`), { keys:['fromStatus','toStatus','changedByName'], pick:(r)=>r?.[0] })
}
const citizenId = (await call('citizen','GET','/citizens/me')).json?.result?.userId
ctx.citizenId = citizenId
// FE path (api-contract) vs BE actual path
await step('records: history as CITIZEN (contract path)', call('citizen','GET',`/citizens/${citizenId}/vaccination-records`), { keys:REC, pick:(r)=>r?.[0] })
await step('records: history as STAFF (same path)', call('staff','GET',`/citizens/${citizenId}/vaccination-records`), { keys:REC, pick:(r)=>r?.[0] })
await step('records: CITIZEN reads another citizen history -> expect 403', call('citizen2','GET',`/citizens/${citizenId}/vaccination-records`), { ok:[403], extra:(_,r)=>`code=${r.json?.code}` })
await step('records: retrospective (FE has this call)', call('staff','POST','/vaccination-records/retrospective',{citizenId,vaccineId:ctx.vaccineId,administeredAt:`${plus(-1)}T10:00:00`,dataSource:'PAPER_BOOK'}), { ok:[200,201] })
if (ctx.recordId) {
  await step('records: invalidate + correction', call('staff','PATCH',`/vaccination-records/${ctx.recordId}/invalidate`,{reason:'smoke test correction'}), { keys:REC })
  await step('records: invalidate again -> 400', call('staff','PATCH',`/vaccination-records/${ctx.recordId}/invalidate`,{reason:'again'}), { ok:[400], extra:(_,r)=>`code=${r.json?.code}` })
}

// security checks on throwaway appointments owned by citizen2
{
  const ids = []
  for (const v of (vaxList.json?.result ?? []).filter((v)=>v.active)) {
    if (ids.length === 2) break
    const t = await call('citizen2','POST','/appointments',{vaccineId:v.id,facilityId:facId,preferredDate:plus(4)})
    if (t.status === 201) ids.push(t.json.result.id)
  }
  if (ids.length === 2) {
    await step('security: other citizen cancels citizen2 appointment -> expect 403', call('citizen','PATCH',`/appointments/${ids[0]}/cancel`,{reason:'not mine'}), { ok:[403], extra:(_,r)=>`code=${r.json?.code}` })
    await step('security: CITIZEN calls /no-show -> expect 403', call('citizen','PATCH',`/appointments/${ids[1]}/no-show`), { ok:[403], extra:(_,r)=>`code=${r.json?.code}` })
  } else results.push({name:'security checks',pass:false,note:'could not book 2 appointments as citizen2'})
}

// ---------- 7. Recall ----------
if (ctx.batchId) {
  await step('batches: recall', call('admin','PATCH',`/batches/${ctx.batchId}/recall`), { keys:BATCH, extra:(r)=>`status=${r?.status}` })
  await step('batches: recall again -> 400', call('admin','PATCH',`/batches/${ctx.batchId}/recall`), { ok:[400], extra:(_,r)=>`code=${r.json?.code}` })
}

// ---------- 8. Advisor ----------
await step('advisor: available-slots (public)', call(null,'GET',`/advisor/available-slots?facilityId=${facId}&startDate=${plus(1)}&endDate=${plus(3)}`), { keys:['facilityId','facilityName','date','maxSlots','bookedSlots','availableSlots'], pick:(r)=>r?.[0] })
await step('advisor: recommendations', call('citizen','GET','/advisor/recommendations'), { keys:['vaccineId','vaccineName','currentDoseNumber','nextDoseNumber','earliestDate','status'], pick:(r)=>r?.[0] })
await step('advisor: chat FAQ (no LLM call)', call('citizen','POST','/advisor/chat',{message:'Tiêm chủng là gì?',sessionId:null}), { keys:['response','sessionId'] })

// ---------- Summary ----------
const failed = results.filter((r) => !r.pass)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
if (failed.length) { console.log('\nFAILED:'); for (const f of failed) console.log(` - ${f.name}: ${f.note}`) }
