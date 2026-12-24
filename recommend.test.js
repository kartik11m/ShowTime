import test from 'node:test'
import assert from 'node:assert/strict'
import {recommend} from './src/lib/recommend.js'

const film=(_id,...genres)=>({_id,genres:genres.map(name=>({name})),vote_average:7})
const catalog=[film('saved','Drama'),film('booked','Action'),film('unrelated','Horror'),
  film('action','Action'),film('drama','Drama'),film('both','Action','Drama')]

test('rank shared genres and omit saved, booked and unrelated titles',()=>{
  const picks=recommend(catalog,[catalog[0]],[catalog[1],null])
  assert.deepEqual(picks.map(p=>p.movie._id),['both','drama','action'])
  assert.equal(picks[0].reason,'Drama')
})

test('no fake personalization for an empty profile',()=>{
  assert.deepEqual(recommend(catalog,[],[]),[])
})
