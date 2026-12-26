import test from 'node:test'
import assert from 'node:assert/strict'
import {suggest,rankShows} from './src/lib/groupPlan.js'
import {seats} from './src/lib/seats.js'

test('recommend center seats without crossing an aisle and skip occupied seats',()=>{
 assert.deepEqual(suggest([],3).ids,['F4','F5','F6'])
 assert.ok(!suggest(['F5'],3).ids.includes('F5'))
 assert.equal(suggest(seats.map(s=>s.id),1),undefined)
 assert.equal(suggest([],4).gaps,1)
 assert.match(suggest([],1,'Aisle').ids[0],/F[46]/)
})
test('every budget and end time is respected before genre and price ranking',()=>{
 const time='2030-03-03T15:00Z'
 const movies=['Drama','Action'].map(name=>({_id:name,title:name,genres:[{name}],runtime:90}))
 const shows=movies.map(m=>({movieId:m.title,time,price:10}))
 const members=[{plan:{budget:10}},{plan:{genre:'Action',to:Date.parse(time)+5400000}}]
 assert.equal(rankShows(shows,movies,members)[0].title,'Action')
 members[1].plan.to--
 assert.equal(rankShows(shows,movies,members).length,0)
 members[1].plan.to=null
 members[0].plan.budget=9
 assert.equal(rankShows(shows,movies,members).length,0)
})
